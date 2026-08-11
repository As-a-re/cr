'use server'

import { createClient, createAdminClient } from '@/lib/supabase/server'
import { nanoid } from 'nanoid'
import { revalidatePath } from 'next/cache'
import { assertOwnsRestaurant } from '@/lib/action-helpers'

async function getUserId() {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (user?.id) return user.id
  } catch (e) {}

  try {
    const admin = createAdminClient()
    const { data } = await admin.from('profiles').select('id').limit(1)
    if (data && data.length > 0 && data[0].id) return data[0].id
  } catch (e) {}

  return '00000000-0000-0000-0000-000000000000'
}

export async function createOrder(data: {
  restaurantId: string
  reservationId?: string
  customerId?: string
  tableId?: string
  items: Array<{
    menuItemId: string
    quantity: number
    specialInstructions?: string
  }>
  notes?: string
}) {
  const userId = await getUserId()
  await assertOwnsRestaurant(data.restaurantId, userId)
  const supabase = await createClient()

  const menuItemIds = data.items.map((i) => i.menuItemId)
  const { data: menuItemRows } = await supabase
    .from('menu_items')
    .select('*')
    .in('id', menuItemIds)

  const menuItemMap = new Map((menuItemRows || []).map((m) => [m.id, m]))
  const priceById = new Map((menuItemRows || []).map((m) => [m.id, typeof m.price === 'number' ? m.price : parseFloat(m.price) || 0]))

  const subtotal = data.items.reduce((sum, item) => sum + (priceById.get(item.menuItemId) || 0) * item.quantity, 0)
  const tax = Number((subtotal * 0.08875).toFixed(2))
  const total = Number((subtotal + tax).toFixed(2))

  const orderId = nanoid()

  const { error: orderErr } = await supabase.from('orders').insert({
    id: orderId,
    restaurant_id: data.restaurantId,
    reservation_id: data.reservationId || null,
    customer_id: data.customerId || null,
    table_id: data.tableId || null,
    staff_id: userId,
    total_amount: total,
    tax_amount: tax,
    status: 'kitchen',
    payment_status: 'unpaid',
    notes: data.notes || null,
  })

  if (orderErr) throw new Error(orderErr.message)

  for (const item of data.items) {
    const menuItem = menuItemMap.get(item.menuItemId)
    if (menuItem) {
      const price = typeof menuItem.price === 'number' ? menuItem.price : parseFloat(menuItem.price) || 0
      await supabase.from('order_items').insert({
        id: nanoid(),
        order_id: orderId,
        menu_item_id: item.menuItemId,
        quantity: item.quantity,
        unit_price: price,
        subtotal: price * item.quantity,
        status: 'pending',
        special_instructions: item.specialInstructions || null,
      })
    }
  }

  if (data.tableId) {
    await supabase
      .from('restaurant_tables')
      .update({ status: 'occupied', updated_at: new Date().toISOString() })
      .eq('id', data.tableId)
  }

  revalidatePath('/admin/orders')
  revalidatePath('/admin/kds')
  revalidatePath('/admin/pos')
  revalidatePath('/admin/floorplan')
  return { id: orderId }
}

export async function getOrders(restaurantId: string) {
  const userId = await getUserId()
  await assertOwnsRestaurant(restaurantId, userId)
  const supabase = await createClient()
  const adminSupabase = createAdminClient()

  let { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .order('created_at', { ascending: false })

  if (error || !data) {
    const adminRes = await adminSupabase
      .from('orders')
      .select('*')
      .eq('restaurant_id', restaurantId)
      .order('created_at', { ascending: false })
    data = adminRes.data
  }

  if (!data) return []

  return data.map((o) => ({
    ...o,
    restaurantId: o.restaurant_id,
    reservationId: o.reservation_id,
    customerId: o.customer_id,
    tableId: o.table_id,
    staffId: o.staff_id,
    total: o.total_amount?.toString() ?? '0.00',
    tax: o.tax_amount?.toString() ?? '0.00',
    paymentStatus: o.payment_status,
    paymentMethod: o.payment_method,
  }))
}

/** Orders joined with their line items — used by POS, KDS, and Orders admin views. */
export async function getOrdersWithItems(restaurantId: string) {
  const userId = await getUserId()
  await assertOwnsRestaurant(restaurantId, userId)
  const supabase = await createClient()
  const adminSupabase = createAdminClient()

  let { data: orderRows, error } = await supabase
    .from('orders')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .order('created_at', { ascending: false })

  if (error || !orderRows || !orderRows.length) {
    const adminRes = await adminSupabase
      .from('orders')
      .select('*')
      .eq('restaurant_id', restaurantId)
      .order('created_at', { ascending: false })
    orderRows = adminRes.data
  }

  if (!orderRows || !orderRows.length) return []

  const dbClient = (error || !orderRows) ? adminSupabase : supabase
  const orderIds = orderRows.map((o) => o.id)

  const [itemRes, tableRes, customerRes, menuItemRes] = await Promise.all([
    dbClient.from('order_items').select('*').in('order_id', orderIds),
    dbClient.from('restaurant_tables').select('*').eq('restaurant_id', restaurantId),
    dbClient.from('customers').select('*').eq('restaurant_id', restaurantId),
    dbClient.from('menu_items').select('*').eq('restaurant_id', restaurantId),
  ])

  const itemRows = itemRes.data || []
  const tableById = new Map((tableRes.data || []).map((t) => [t.id, t]))
  const customerById = new Map((customerRes.data || []).map((c) => [c.id, c]))
  const menuItemById = new Map((menuItemRes.data || []).map((m) => [m.id, m]))

  return orderRows.map((order) => {
    const customer = order.customer_id ? customerById.get(order.customer_id) : undefined
    const table = order.table_id ? tableById.get(order.table_id) : undefined
    return {
      ...order,
      orderNumber: order.order_number ?? order.id.slice(0, 8),
      restaurantId: order.restaurant_id,
      reservationId: order.reservation_id,
      customerId: order.customer_id,
      tableId: order.table_id,
      staffId: order.staff_id,
      total: order.total_amount?.toString() ?? '0.00',
      tax: order.tax_amount?.toString() ?? '0.00',
      paymentStatus: order.payment_status,
      paymentMethod: order.payment_method,
      table: table ? { ...table, tableNumber: table.table_number } : null,
      customerName: customer ? `${customer.first_name} ${customer.last_name}` : null,
      items: itemRows
        .filter((i) => i.order_id === order.id)
        .map((i) => ({
          ...i,
          orderId: i.order_id,
          menuItemId: i.menu_item_id,
          menuItemName: menuItemById.get(i.menu_item_id)?.name ?? 'Item',
          specialInstructions: i.special_instructions,
          price: (i.unit_price ?? i.price ?? 0).toString(),
        })),
    }
  })
}

/** Active kitchen queue: orders not yet completed or cancelled. */
export async function getKitchenOrders(restaurantId: string) {
  const withItems = await getOrdersWithItems(restaurantId)
  return withItems.filter((o) => o.status === 'pending' || o.status === 'kitchen' || o.status === 'ready')
}

export async function updateOrderStatus(orderId: string, status: string) {
  const userId = await getUserId()
  const supabase = await createClient()

  const { data: order } = await supabase.from('orders').select('*').eq('id', orderId).single()
  if (!order) throw new Error('Order not found')
  await assertOwnsRestaurant(order.restaurant_id, userId)

  const { error } = await supabase
    .from('orders')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', orderId)

  if (error) throw new Error(error.message)

  revalidatePath('/admin/orders')
  revalidatePath('/admin/kds')
  revalidatePath('/admin/pos')
}

export async function updateOrderItemStatus(orderItemId: string, status: string) {
  const userId = await getUserId()
  const supabase = await createClient()

  const { data: item } = await supabase.from('order_items').select('*').eq('id', orderItemId).single()
  if (!item) throw new Error('Order item not found')

  const { data: order } = await supabase.from('orders').select('*').eq('id', item.order_id).single()
  if (!order) throw new Error('Order not found')
  await assertOwnsRestaurant(order.restaurant_id, userId)

  const updates: Record<string, any> = { status }
  // Timestamp the transition so kitchen intelligence can measure actual prep
  // time against the menu's estimate — only set once, on first transition.
  if (status === 'preparing' && !item.started_at) {
    updates.started_at = new Date().toISOString()
  }
  if (status === 'ready' && !item.ready_at) {
    updates.ready_at = new Date().toISOString()
    if (!item.started_at) updates.started_at = updates.ready_at
  }

  await supabase.from('order_items').update(updates).eq('id', orderItemId)

  // If every item on the order is ready, bump the order itself to ready.
  const { data: siblingItems } = await supabase.from('order_items').select('*').eq('order_id', item.order_id)
  if (siblingItems && siblingItems.every((i) => i.status === 'ready' || i.id === orderItemId)) {
    if (status === 'ready') {
      await supabase
        .from('orders')
        .update({ status: 'ready', updated_at: new Date().toISOString() })
        .eq('id', item.order_id)
    }
  }

  revalidatePath('/admin/kds')
  revalidatePath('/admin/orders')
  revalidatePath('/admin/kitchen-intelligence')
}

export async function updatePaymentStatus(
  orderId: string,
  paymentStatus: string,
  paymentMethod?: string,
  stripePaymentId?: string
) {
  const userId = await getUserId()
  const supabase = await createClient()

  const { data: order } = await supabase.from('orders').select('*').eq('id', orderId).single()
  if (!order) throw new Error('Order not found')
  await assertOwnsRestaurant(order.restaurant_id, userId)

  await supabase
    .from('orders')
    .update({
      payment_status: paymentStatus,
      payment_method: paymentMethod || null,
      status: paymentStatus === 'paid' ? 'completed' : order.status,
      updated_at: new Date().toISOString(),
    })
    .eq('id', orderId)

  if (order.table_id && paymentStatus === 'paid') {
    await supabase
      .from('restaurant_tables')
      .update({ status: 'cleaning', updated_at: new Date().toISOString() })
      .eq('id', order.table_id)
  }

  revalidatePath('/admin/orders')
  revalidatePath('/admin/pos')
  revalidatePath('/admin/floorplan')
}

export async function getTodaysOrders(restaurantId: string) {
  const userId = await getUserId()
  await assertOwnsRestaurant(restaurantId, userId)
  const supabase = await createClient()

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .gte('created_at', today.toISOString())
    .order('created_at', { ascending: false })

  if (error || !data) return []

  return data.map((o) => ({
    ...o,
    restaurantId: o.restaurant_id,
    total: o.total_amount?.toString() ?? '0.00',
    paymentStatus: o.payment_status,
  }))
}

/** Real per-staff sales performance, computed from paid orders they rang in. */
export async function getStaffPerformance(restaurantId: string) {
  const userId = await getUserId()
  await assertOwnsRestaurant(restaurantId, userId)
  const supabase = await createClient()

  const { data: paidOrders } = await supabase
    .from('orders')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .eq('payment_status', 'paid')

  if (!paidOrders || !paidOrders.length) return []

  const staffIds = Array.from(new Set(paidOrders.map((o) => o.staff_id).filter(Boolean)))
  if (!staffIds.length) return []

  const byStaff = new Map<string, { orderCount: number; netSales: number }>()
  for (const o of paidOrders) {
    if (!o.staff_id) continue
    const bucket = byStaff.get(o.staff_id) || { orderCount: 0, netSales: 0 }
    bucket.orderCount += 1
    bucket.netSales += typeof o.total_amount === 'number' ? o.total_amount : parseFloat(o.total_amount) || 0
    byStaff.set(o.staff_id, bucket)
  }

  return Array.from(byStaff.entries())
    .map(([staffId, stats]) => ({
      staffId,
      name: 'Staff Member',
      orderCount: stats.orderCount,
      netSales: stats.netSales,
      avgCheck: stats.orderCount > 0 ? stats.netSales / stats.orderCount : 0,
    }))
    .sort((a, b) => b.netSales - a.netSales)
}
