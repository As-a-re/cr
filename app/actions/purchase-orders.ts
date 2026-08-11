'use server'

import { nanoid } from 'nanoid'
import { revalidatePath } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/server'
import { getOwnedRestaurantId } from '@/lib/action-helpers'

export async function createPurchaseOrder(data: {
  supplierId?: string
  supplierName: string
  items: Array<{ inventoryItemId?: string; itemName: string; quantity: number; unit?: string; costPerUnit?: number }>
  notes?: string
}) {
  if (!data.items.length) throw new Error('Add at least one item to the order.')
  const { restaurantId } = await getOwnedRestaurantId()
  const admin = createAdminClient()

  const totalCost = data.items.reduce((s, i) => s + (i.costPerUnit || 0) * i.quantity, 0)

  const id = nanoid()
  const { error } = await admin.from('purchase_orders').insert({
    id,
    restaurant_id: restaurantId,
    supplier_id: data.supplierId || null,
    supplier_name: data.supplierName,
    status: 'draft',
    total_cost: Number(totalCost.toFixed(2)),
    notes: data.notes || null,
  })
  if (error) throw new Error(error.message)

  for (const item of data.items) {
    await admin.from('purchase_order_items').insert({
      id: nanoid(),
      purchase_order_id: id,
      inventory_item_id: item.inventoryItemId || null,
      item_name: item.itemName,
      quantity: item.quantity,
      unit: item.unit || null,
      cost_per_unit: item.costPerUnit || 0,
    })
  }

  revalidatePath('/admin/inventory/purchase-orders')
  return { id }
}

export async function getPurchaseOrders(restaurantId?: string) {
  const rid = restaurantId ?? (await getOwnedRestaurantId()).restaurantId
  const admin = createAdminClient()

  const { data: orders } = await admin
    .from('purchase_orders')
    .select('*')
    .eq('restaurant_id', rid)
    .order('created_at', { ascending: false })

  if (!orders || !orders.length) return []

  const { data: items } = await admin
    .from('purchase_order_items')
    .select('*')
    .in('purchase_order_id', orders.map((o) => o.id))

  const itemsByOrder = new Map<string, typeof items>()
  for (const i of items || []) {
    const arr = itemsByOrder.get(i.purchase_order_id) || []
    arr.push(i)
    itemsByOrder.set(i.purchase_order_id, arr)
  }

  return orders.map((o) => ({
    id: o.id,
    supplierName: o.supplier_name,
    status: o.status as 'draft' | 'sent' | 'received' | 'cancelled',
    totalCost: Number(o.total_cost) || 0,
    notes: o.notes,
    createdAt: o.created_at,
    receivedAt: o.received_at,
    items: (itemsByOrder.get(o.id) || []).map((i: any) => ({
      id: i.id,
      inventoryItemId: i.inventory_item_id,
      itemName: i.item_name,
      quantity: Number(i.quantity),
      unit: i.unit,
      costPerUnit: Number(i.cost_per_unit) || 0,
    })),
  }))
}

export async function updatePurchaseOrderStatus(orderId: string, status: 'draft' | 'sent' | 'received' | 'cancelled') {
  const { restaurantId } = await getOwnedRestaurantId()
  const admin = createAdminClient()

  const { data: order } = await admin
    .from('purchase_orders')
    .select('*, purchase_order_items(*)')
    .eq('id', orderId)
    .eq('restaurant_id', restaurantId)
    .single()

  if (!order) throw new Error('Purchase order not found.')

  const updates: Record<string, any> = { status }
  if (status === 'sent') updates.sent_at = new Date().toISOString()
  if (status === 'received') updates.received_at = new Date().toISOString()

  await admin.from('purchase_orders').update(updates).eq('id', orderId)

  // Receiving a PO bumps matching inventory items' stock automatically —
  // this is the "auto-reorder" loop closing: suggestion -> PO -> received -> restocked.
  if (status === 'received') {
    for (const item of (order as any).purchase_order_items || []) {
      if (!item.inventory_item_id) continue
      const { data: inv } = await admin
        .from('inventory')
        .select('quantity')
        .eq('id', item.inventory_item_id)
        .single()
      if (inv) {
        await admin
          .from('inventory')
          .update({
            quantity: Number(inv.quantity) + Number(item.quantity),
            last_restocked: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq('id', item.inventory_item_id)
      }
    }
  }

  revalidatePath('/admin/inventory/purchase-orders')
  revalidatePath('/admin/inventory')
}
