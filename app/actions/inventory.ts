'use server'

import { createClient } from '@/lib/supabase/server'
import { nanoid } from 'nanoid'
import { revalidatePath } from 'next/cache'
import { getOwnedRestaurantId, assertOwnsRestaurant } from '@/lib/action-helpers'

export async function addInventoryItem(data: {
  restaurantId: string
  itemName: string
  category?: string
  supplier?: string
  quantity: string
  unit: string
  costPerUnit?: string
  reorderLevel?: string
}) {
  await assertOwnsRestaurant(data.restaurantId)
  const supabase = await createClient()
  const id = nanoid()

  const { error } = await supabase.from('inventory').insert({
    id,
    restaurant_id: data.restaurantId,
    item_name: data.itemName,
    category: data.category || null,
    supplier: data.supplier || null,
    quantity: parseFloat(data.quantity) || 0,
    unit: data.unit,
    cost_per_unit: data.costPerUnit ? parseFloat(data.costPerUnit) : null,
    reorder_level: data.reorderLevel ? parseFloat(data.reorderLevel) : null,
    last_restocked: new Date().toISOString(),
  })

  if (error) throw new Error(error.message)

  revalidatePath('/admin/inventory')
  return { id }
}

/** Adjusts stock by a relative amount (e.g. -1 for a quick decrement button). Floors at 0. */
export async function adjustInventoryQuantity(id: string, delta: number) {
  const supabase = await createClient()
  const { data: item, error } = await supabase.from('inventory').select('*').eq('id', id).single()
  if (error || !item) throw new Error('Item not found')
  await assertOwnsRestaurant(item.restaurant_id)

  const newQuantity = Math.max(0, (parseFloat(item.quantity) || 0) + delta)

  const { error: updateErr } = await supabase
    .from('inventory')
    .update({ quantity: newQuantity, updated_at: new Date().toISOString() })
    .eq('id', id)

  if (updateErr) throw new Error(updateErr.message)

  revalidatePath('/admin/inventory')
}

export async function getInventoryByRestaurant(restaurantId: string) {
  await assertOwnsRestaurant(restaurantId)
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('inventory')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .order('updated_at', { ascending: false })

  if (error) throw new Error(error.message)
  return (data || []).map((i) => ({
    ...i,
    restaurantId: i.restaurant_id,
    itemName: i.item_name,
    costPerUnit: i.cost_per_unit,
    reorderLevel: i.reorder_level,
    lastRestocked: i.last_restocked,
  }))
}

export async function updateInventoryQuantity(id: string, quantity: string) {
  const supabase = await createClient()
  const { data: item, error } = await supabase.from('inventory').select('*').eq('id', id).single()
  if (error || !item) throw new Error('Item not found')
  await assertOwnsRestaurant(item.restaurant_id)

  const { error: updateErr } = await supabase
    .from('inventory')
    .update({
      quantity: parseFloat(quantity) || 0,
      last_restocked: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)

  if (updateErr) throw new Error(updateErr.message)

  revalidatePath('/admin/inventory')
}

export async function deleteInventoryItem(id: string) {
  const supabase = await createClient()
  const { data: item, error } = await supabase.from('inventory').select('*').eq('id', id).single()
  if (error || !item) throw new Error('Item not found')
  await assertOwnsRestaurant(item.restaurant_id)

  const { error: delErr } = await supabase.from('inventory').delete().eq('id', id)
  if (delErr) throw new Error(delErr.message)

  revalidatePath('/admin/inventory')
}

// ---------------------------------------------------------------------------
// Suppliers
// ---------------------------------------------------------------------------
export async function getSuppliers() {
  const { restaurantId } = await getOwnedRestaurantId()
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('suppliers')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .order('created_at', { ascending: false })

  if (error) throw new Error(error.message)
  return (data || []).map((s) => ({
    ...s,
    restaurantId: s.restaurant_id,
    contactName: s.contact_name,
  }))
}

export async function addSupplier(data: {
  name: string
  category?: string
  contactName?: string
  phone?: string
  email?: string
  notes?: string
}) {
  const { restaurantId } = await getOwnedRestaurantId()
  const supabase = await createClient()
  const id = nanoid()

  const { error } = await supabase.from('suppliers').insert({
    id,
    restaurant_id: restaurantId,
    name: data.name,
    category: data.category || null,
    contact_name: data.contactName || null,
    phone: data.phone || null,
    email: data.email || null,
    notes: data.notes || null,
  })

  if (error) throw new Error(error.message)

  revalidatePath('/admin/inventory/suppliers')
  return id
}

export async function updateSupplier(
  id: string,
  data: Partial<{ name: string; category: string; contactName: string; phone: string; email: string; notes: string }>
) {
  const { restaurantId } = await getOwnedRestaurantId()
  const supabase = await createClient()

  const { error } = await supabase
    .from('suppliers')
    .update({
      ...(data.name !== undefined && { name: data.name }),
      ...(data.category !== undefined && { category: data.category }),
      ...(data.contactName !== undefined && { contact_name: data.contactName }),
      ...(data.phone !== undefined && { phone: data.phone }),
      ...(data.email !== undefined && { email: data.email }),
      ...(data.notes !== undefined && { notes: data.notes }),
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .eq('restaurant_id', restaurantId)

  if (error) throw new Error(error.message)

  revalidatePath('/admin/inventory/suppliers')
}

export async function deleteSupplier(id: string) {
  const { restaurantId } = await getOwnedRestaurantId()
  const supabase = await createClient()

  const { error } = await supabase
    .from('suppliers')
    .delete()
    .eq('id', id)
    .eq('restaurant_id', restaurantId)

  if (error) throw new Error(error.message)

  revalidatePath('/admin/inventory/suppliers')
}

// ---------------------------------------------------------------------------
// Waste tracking
// ---------------------------------------------------------------------------
export async function getWasteLogs() {
  const { restaurantId } = await getOwnedRestaurantId()
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('waste_logs')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .order('created_at', { ascending: false })

  if (error) throw new Error(error.message)
  return (data || []).map((w) => ({
    ...w,
    restaurantId: w.restaurant_id,
    inventoryItemId: w.inventory_item_id,
    itemName: w.item_name,
    loggedByUserId: w.logged_by_user_id,
  }))
}

export async function logWaste(data: {
  itemName: string
  quantity: string
  unit?: string
  reason: string
  cost?: string
  inventoryItemId?: string
}) {
  const { restaurantId, userId } = await getOwnedRestaurantId()
  const supabase = await createClient()
  const id = nanoid()

  const { error } = await supabase.from('waste_logs').insert({
    id,
    restaurant_id: restaurantId,
    inventory_item_id: data.inventoryItemId || null,
    item_name: data.itemName,
    quantity: parseFloat(data.quantity) || 0,
    unit: data.unit || null,
    reason: data.reason,
    cost: parseFloat(data.cost || '0') || 0,
    logged_by_user_id: userId,
  })

  if (error) throw new Error(error.message)

  // If tied to a real inventory item, deduct wasted quantity
  if (data.inventoryItemId) {
    const { data: item } = await supabase.from('inventory').select('quantity').eq('id', data.inventoryItemId).single()
    if (item) {
      const currentQty = parseFloat(item.quantity) || 0
      const wasteQty = parseFloat(data.quantity) || 0
      const newQty = Math.max(0, currentQty - wasteQty)
      await supabase
        .from('inventory')
        .update({ quantity: newQty, updated_at: new Date().toISOString() })
        .eq('id', data.inventoryItemId)
    }
  }

  revalidatePath('/admin/inventory/waste')
  revalidatePath('/admin/inventory')
  return id
}
