'use server'

import { nanoid } from 'nanoid'
import { revalidatePath } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/server'
import {
  hashPassword,
  verifyPassword,
  createCustomerSession,
  clearCustomerSession,
  getCurrentCustomer,
} from '@/lib/customer-auth'
import { checkGiftCardBalance, redeemGiftCard } from '@/app/actions/gift-cards'
import { validatePromotion, recordPromotionUsage } from '@/app/actions/promotions'

// NOTE ON COLUMN NAMES: this file writes to `orders`/`order_items` using the
// column names defined in supabase/migrations/001_create_crm_schema.sql
// (total, tax, price). app/actions/orders.ts (the staff-side POS action)
// currently writes different column names (total_amount, tax_amount,
// unit_price, subtotal), which do not exist in that migration. That's a
// pre-existing mismatch in the staff-side code, not something introduced
// here — flagging it because it means POS-created and portal-created orders
// may not line up until it's reconciled (tracked as a Phase 1 fix).

// ---------------------------------------------------------------------------
// Public restaurant + menu lookup (no auth required)
// ---------------------------------------------------------------------------

export async function getRestaurantBySlug(slug: string) {
  const admin = createAdminClient()
  const { data, error } = await admin
    .from('restaurants')
    .select('*')
    .eq('slug', slug)
    .single()

  if (error || !data) return null

  return {
    id: data.id,
    name: data.name,
    address: data.address,
    phone: data.phone,
    cuisineType: data.cuisine_type,
    description: data.description,
    currency: data.currency || 'USD',
    taxRate: Number(data.tax_rate) || 0,
    onlineOrderingEnabled: data.online_ordering_enabled !== false,
    onlineReservationsEnabled: data.online_reservations_enabled !== false,
  }
}

export async function getPublicMenu(restaurantId: string) {
  const admin = createAdminClient()
  const { data, error } = await admin
    .from('menu_items')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .eq('is_available', true)
    .order('category', { ascending: true })

  if (error || !data) return []

  return data.map((m) => ({
    id: m.id,
    name: m.name,
    description: m.description,
    category: m.category,
    price: typeof m.price === 'number' ? m.price : parseFloat(m.price) || 0,
    prepTime: m.prep_time,
  }))
}

// ---------------------------------------------------------------------------
// Customer account: sign up / sign in / sign out / current session
// ---------------------------------------------------------------------------

export async function signUpCustomer(data: {
  restaurantId: string
  firstName: string
  lastName: string
  phone: string
  email?: string
  password: string
}) {
  const admin = createAdminClient()

  const { data: existing } = await admin
    .from('customers')
    .select('id, password_hash')
    .eq('restaurant_id', data.restaurantId)
    .eq('phone', data.phone)
    .maybeSingle()

  if (existing?.password_hash) {
    throw new Error('An account with this phone number already exists. Try signing in instead.')
  }

  const passwordHash = hashPassword(data.password)
  let customerId = existing?.id

  if (customerId) {
    // A staff member already logged this phone number as a walk-in guest —
    // upgrade that record into a portal account rather than duplicating it.
    const { error } = await admin
      .from('customers')
      .update({
        password_hash: passwordHash,
        email: data.email || null,
        first_name: data.firstName,
        last_name: data.lastName,
        updated_at: new Date().toISOString(),
      })
      .eq('id', customerId)
    if (error) throw new Error(error.message)
  } else {
    customerId = nanoid()
    const { error } = await admin.from('customers').insert({
      id: customerId,
      restaurant_id: data.restaurantId,
      first_name: data.firstName,
      last_name: data.lastName,
      email: data.email || null,
      phone: data.phone,
      status: 'active',
      password_hash: passwordHash,
    })
    if (error) throw new Error(error.message)
  }

  await createCustomerSession(customerId, data.restaurantId)
  revalidatePath('/account')
  return { id: customerId }
}

export async function signInCustomer(data: {
  restaurantId: string
  phone: string
  password: string
}) {
  const admin = createAdminClient()
  const { data: customer } = await admin
    .from('customers')
    .select('*')
    .eq('restaurant_id', data.restaurantId)
    .eq('phone', data.phone)
    .maybeSingle()

  if (!customer || !verifyPassword(data.password, customer.password_hash)) {
    throw new Error('Incorrect phone number or password.')
  }

  await createCustomerSession(customer.id, data.restaurantId)
  revalidatePath('/account')
  return { id: customer.id }
}

export async function signOutCustomer() {
  await clearCustomerSession()
  revalidatePath('/account')
}

export async function getMyAccount(restaurantId: string) {
  const customer = await getCurrentCustomer(restaurantId)
  if (!customer) return null

  return {
    id: customer.id,
    firstName: customer.first_name,
    lastName: customer.last_name,
    email: customer.email,
    phone: customer.phone,
    loyaltyPoints: customer.loyalty_points ?? 0,
    totalVisits: customer.total_visits ?? 0,
    lifetimeValue: customer.lifetime_value?.toString() ?? '0',
    lastVisit: customer.last_visit,
    marketingOptIn: !!customer.marketing_opt_in,
  }
}

export async function updateMarketingOptIn(restaurantId: string, optIn: boolean) {
  const customer = await getCurrentCustomer(restaurantId)
  if (!customer) throw new Error('Not signed in')
  const admin = createAdminClient()
  await admin.from('customers').update({ marketing_opt_in: optIn }).eq('id', customer.id)
  revalidatePath('/account')
}

// ---------------------------------------------------------------------------
// Self-service ordering (QR / online). Requires a signed-in customer.
// ---------------------------------------------------------------------------

export async function placeCustomerOrder(data: {
  restaurantId: string
  tableNumber?: string
  orderType: 'dine_in' | 'pickup' | 'delivery'
  items: Array<{ menuItemId: string; quantity: number; specialInstructions?: string }>
  notes?: string
  giftCardCode?: string
  promoCode?: string
}) {
  const customer = await getCurrentCustomer(data.restaurantId)
  if (!customer) throw new Error('Please sign in to place an order.')
  if (!data.items.length) throw new Error('Your cart is empty.')

  const admin = createAdminClient()

  const { data: restaurant } = await admin
    .from('restaurants')
    .select('tax_rate, online_ordering_enabled')
    .eq('id', data.restaurantId)
    .single()

  if (!restaurant || restaurant.online_ordering_enabled === false) {
    throw new Error('Online ordering is not available for this restaurant.')
  }

  const menuItemIds = data.items.map((i) => i.menuItemId)
  const { data: menuItemRows } = await admin
    .from('menu_items')
    .select('*')
    .in('id', menuItemIds)
    .eq('restaurant_id', data.restaurantId)

  const priceById = new Map(
    (menuItemRows || []).map((m) => [m.id, typeof m.price === 'number' ? m.price : parseFloat(m.price) || 0])
  )

  const subtotal = data.items.reduce(
    (sum, item) => sum + (priceById.get(item.menuItemId) || 0) * item.quantity,
    0
  )

  let promoId: string | null = null
  let promoDiscount = 0
  let discountedSubtotal = subtotal
  if (data.promoCode) {
    const promo = await validatePromotion(data.restaurantId, data.promoCode, subtotal)
    promoId = promo.id
    promoDiscount = promo.discount
    discountedSubtotal = Number((subtotal - promoDiscount).toFixed(2))
  }

  const taxRate = Number(restaurant.tax_rate) || 0
  const tax = Number((discountedSubtotal * taxRate).toFixed(2))
  let total = Number((discountedSubtotal + tax).toFixed(2))

  let giftCardId: string | null = null
  let giftCardAmountApplied = 0
  if (data.giftCardCode) {
    const card = await checkGiftCardBalance(data.restaurantId, data.giftCardCode)
    if (!card) throw new Error('That gift card code was not found.')
    giftCardId = card.id
    giftCardAmountApplied = Math.min(card.balance, total)
    total = Number((total - giftCardAmountApplied).toFixed(2))
  }

  let tableId: string | null = null
  if (data.tableNumber) {
    const { data: table } = await admin
      .from('restaurant_tables')
      .select('id')
      .eq('restaurant_id', data.restaurantId)
      .eq('table_number', Number(data.tableNumber))
      .maybeSingle()
    tableId = table?.id || null
  }

  const orderId = nanoid()
  const { error: orderErr } = await admin.from('orders').insert({
    id: orderId,
    restaurant_id: data.restaurantId,
    customer_id: customer.id,
    table_id: tableId,
    total,
    tax,
    status: 'pending',
    payment_status: giftCardAmountApplied >= discountedSubtotal + tax ? 'paid' : 'unpaid',
    order_type: data.orderType,
    placed_via: 'portal',
    notes: data.notes || null,
    gift_card_amount_applied: giftCardAmountApplied,
    promo_code: promoId ? data.promoCode!.trim().toUpperCase() : null,
    promo_discount_amount: promoDiscount,
  })
  if (orderErr) throw new Error(orderErr.message)

  if (promoId) {
    await recordPromotionUsage(promoId)
  }

  if (giftCardId && giftCardAmountApplied > 0 && data.giftCardCode) {
    await redeemGiftCard(data.restaurantId, data.giftCardCode, giftCardAmountApplied, orderId)
  }

  for (const item of data.items) {
    const price = priceById.get(item.menuItemId)
    if (price === undefined) continue
    await admin.from('order_items').insert({
      id: nanoid(),
      order_id: orderId,
      menu_item_id: item.menuItemId,
      quantity: item.quantity,
      price,
      status: 'pending',
      special_instructions: item.specialInstructions || null,
    })
  }

  await admin
    .from('customers')
    .update({
      total_visits: (customer.total_visits ?? 0) + 1,
      last_visit: new Date().toISOString(),
      lifetime_value: (parseFloat(customer.lifetime_value ?? '0') + total).toFixed(2),
      loyalty_points: (customer.loyalty_points ?? 0) + Math.floor(total),
    })
    .eq('id', customer.id)

  revalidatePath('/admin/orders')
  revalidatePath('/admin/kds')
  revalidatePath('/account')

  return { id: orderId, total, tax, giftCardAmountApplied, promoDiscount }
}

export async function getCustomerOrders(restaurantId: string) {
  const customer = await getCurrentCustomer(restaurantId)
  if (!customer) return []

  const admin = createAdminClient()
  const { data: ordersData } = await admin
    .from('orders')
    .select('*, order_items(*, menu_items(name))')
    .eq('customer_id', customer.id)
    .order('created_at', { ascending: false })
    .limit(25)

  return (ordersData || []).map((o: any) => ({
    id: o.id,
    orderNumber: o.order_number,
    status: o.status,
    total: o.total,
    orderType: o.order_type,
    createdAt: o.created_at,
    items: (o.order_items || []).map((i: any) => ({
      name: i.menu_items?.name || 'Item',
      quantity: i.quantity,
    })),
  }))
}

// ---------------------------------------------------------------------------
// Self-service reservations
// ---------------------------------------------------------------------------

export async function getRestaurantTableSummary(restaurantId: string) {
  const admin = createAdminClient()
  const { data: tables } = await admin
    .from('restaurant_tables')
    .select('id, table_number, capacity, status')
    .eq('restaurant_id', restaurantId)

  const total = tables?.length || 0
  const available = tables?.filter((t) => t.status === 'available').length || 0
  const occupied = tables?.filter((t) => t.status === 'occupied').length || 0
  const reserved = tables?.filter((t) => t.status === 'reserved').length || 0

  return { total, available, occupied, reserved }
}

export async function createCustomerReservation(data: {
  restaurantId: string
  firstName: string
  lastName: string
  phone: string
  email?: string
  reservationDate: string // ISO datetime
  partySize: number
  notes?: string
}) {
  const admin = createAdminClient()

  const { data: restaurant } = await admin
    .from('restaurants')
    .select('online_reservations_enabled, name')
    .eq('id', data.restaurantId)
    .single()

  if (!restaurant || restaurant.online_reservations_enabled === false) {
    throw new Error('Online reservations are not available for this restaurant.')
  }

  // Verify restaurant tables
  const { data: tables } = await admin
    .from('restaurant_tables')
    .select('*')
    .eq('restaurant_id', data.restaurantId)

  if (!tables || tables.length === 0) {
    throw new Error(`There are currently no tables set up at ${restaurant.name || 'this location'}. Please contact the restaurant directly.`)
  }

  const availableTables = tables.filter((t) => t.status === 'available')
  if (availableTables.length === 0) {
    throw new Error('All tables at this restaurant are currently full or reserved. Please try a different time or call us.')
  }

  const suitableTable = availableTables
    .filter((t) => t.capacity >= data.partySize)
    .sort((a, b) => a.capacity - b.capacity)[0]

  if (!suitableTable) {
    throw new Error(`All tables suitable for a party of ${data.partySize} are currently full or reserved. Please try a smaller party size or call us.`)
  }

  let customer = await getCurrentCustomer(data.restaurantId)

  if (!customer) {
    const { data: existing } = await admin
      .from('customers')
      .select('*')
      .eq('restaurant_id', data.restaurantId)
      .eq('phone', data.phone)
      .maybeSingle()

    if (existing) {
      customer = existing
    } else {
      const customerId = nanoid()
      const { error } = await admin.from('customers').insert({
        id: customerId,
        restaurant_id: data.restaurantId,
        first_name: data.firstName,
        last_name: data.lastName,
        email: data.email || null,
        phone: data.phone,
        status: 'active',
      })
      if (error) throw new Error(error.message)
      const { data: created } = await admin.from('customers').select('*').eq('id', customerId).single()
      customer = created
    }
  }

  const reservationId = nanoid()
  const { error } = await admin.from('reservations').insert({
    id: reservationId,
    restaurant_id: data.restaurantId,
    customer_id: customer!.id,
    table_id: suitableTable.id,
    reservation_date: data.reservationDate,
    party_size: data.partySize,
    status: 'confirmed',
    notes: data.notes || null,
  })
  if (error) throw new Error(error.message)

  // Mark assigned table as reserved in restaurant system
  await admin
    .from('restaurant_tables')
    .update({ status: 'reserved', updated_at: new Date().toISOString() })
    .eq('id', suitableTable.id)

  revalidatePath('/admin/reservations')
  revalidatePath('/admin/floorplan')
  revalidatePath('/admin')
  revalidatePath('/account')
  return { id: reservationId, tableNumber: suitableTable.table_number }
}

export async function getCustomerReservations(restaurantId: string) {
  const customer = await getCurrentCustomer(restaurantId)
  if (!customer) return []

  const admin = createAdminClient()
  const { data } = await admin
    .from('reservations')
    .select('*')
    .eq('customer_id', customer.id)
    .order('reservation_date', { ascending: false })
    .limit(25)

  return (data || []).map((r) => ({
    id: r.id,
    reservationDate: r.reservation_date,
    partySize: r.party_size,
    status: r.status,
  }))
}

// ---------------------------------------------------------------------------
// Favorites / reorder
// ---------------------------------------------------------------------------

export async function toggleFavorite(restaurantId: string, menuItemId: string) {
  const customer = await getCurrentCustomer(restaurantId)
  if (!customer) throw new Error('Please sign in to save favorites.')

  const admin = createAdminClient()
  const { data: existing } = await admin
    .from('customer_favorites')
    .select('id')
    .eq('customer_id', customer.id)
    .eq('menu_item_id', menuItemId)
    .maybeSingle()

  if (existing) {
    await admin.from('customer_favorites').delete().eq('id', existing.id)
    revalidatePath('/order')
    return { favorited: false }
  }

  await admin.from('customer_favorites').insert({
    id: nanoid(),
    restaurant_id: restaurantId,
    customer_id: customer.id,
    menu_item_id: menuItemId,
  })
  revalidatePath('/order')
  return { favorited: true }
}

export async function getFavoriteIds(restaurantId: string) {
  const customer = await getCurrentCustomer(restaurantId)
  if (!customer) return []
  const admin = createAdminClient()
  const { data } = await admin
    .from('customer_favorites')
    .select('menu_item_id')
    .eq('customer_id', customer.id)
  return (data || []).map((f) => f.menu_item_id)
}

// ---------------------------------------------------------------------------
// Feedback & Reviews
// ---------------------------------------------------------------------------

export async function submitCustomerFeedback(data: {
  restaurantId: string
  rating: number
  comment?: string
  guestName?: string
}) {
  const customer = await getCurrentCustomer(data.restaurantId)
  const admin = createAdminClient()
  const id = nanoid()

  const ratingClean = Math.max(1, Math.min(5, Math.round(data.rating)))

  const { error } = await admin.from('feedback_entries').insert({
    id,
    restaurant_id: data.restaurantId,
    customer_id: customer?.id || null,
    guest_name: customer ? `${customer.first_name} ${customer.last_name}` : data.guestName || 'Valued Guest',
    rating: ratingClean,
    comment: data.comment || null,
    status: ratingClean <= 3 ? 'needs_response' : 'new',
  })

  if (error) throw new Error(error.message)

  revalidatePath('/admin/feedback')
  revalidatePath('/account')
  return { id }
}

export async function getCustomerFeedback(restaurantId: string) {
  const customer = await getCurrentCustomer(restaurantId)
  if (!customer) return []

  const admin = createAdminClient()
  const { data } = await admin
    .from('feedback_entries')
    .select('*')
    .eq('customer_id', customer.id)
    .order('created_at', { ascending: false })

  return (data || []).map((f) => ({
    id: f.id,
    rating: f.rating,
    comment: f.comment,
    status: f.status,
    createdAt: f.created_at,
  }))
}
