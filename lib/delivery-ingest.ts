import { nanoid } from 'nanoid'
import { createAdminClient } from '@/lib/supabase/server'

/**
 * Normalized shape both webhook routes convert their platform's payload
 * into before this shared function writes it to the database. Keeping the
 * platform-specific field extraction in each route and the database logic
 * here means adapting to a real payload only touches one small function.
 */
export interface NormalizedDeliveryOrder {
  externalOrderId: string
  customerName?: string
  customerPhone?: string
  deliveryAddress?: string
  notes?: string
  items: Array<{ name: string; quantity: number; price: number; menuItemId?: string }>
  total?: number
}

/**
 * Writes a normalized delivery order into `orders`/`order_items`, matching
 * items to the restaurant's menu by name where possible (falls back to
 * recording the platform's own price if no match is found, so nothing is
 * silently dropped even when names don't line up exactly).
 *
 * Idempotent: re-delivering the same webhook (platforms retry on timeout)
 * is a no-op on the unique (restaurant_id, platform, external_order_id) index.
 */
export async function ingestDeliveryOrder(
  restaurantId: string,
  platform: 'uber_eats' | 'doordash' | 'bolt_food',
  order: NormalizedDeliveryOrder
) {
  const admin = createAdminClient()

  const { data: existing } = await admin
    .from('orders')
    .select('id')
    .eq('restaurant_id', restaurantId)
    .eq('external_platform', platform)
    .eq('external_order_id', order.externalOrderId)
    .maybeSingle()

  if (existing) {
    return { orderId: existing.id, wasNew: false }
  }

  const { data: menuItems } = await admin.from('menu_items').select('id, name, price').eq('restaurant_id', restaurantId)
  const menuByName = new Map((menuItems || []).map((m) => [m.name.trim().toLowerCase(), m]))

  const lineItems = order.items.map((item) => {
    const match = menuByName.get(item.name.trim().toLowerCase())
    return {
      menuItemId: item.menuItemId || match?.id || null,
      name: item.name,
      quantity: item.quantity,
      price: item.price || (match ? Number(match.price) : 0),
    }
  })

  const computedTotal = order.total ?? lineItems.reduce((s, i) => s + i.price * i.quantity, 0)

  let customerId: string | null = null
  if (order.customerPhone) {
    const { data: existingCustomer } = await admin
      .from('customers')
      .select('id')
      .eq('restaurant_id', restaurantId)
      .eq('phone', order.customerPhone)
      .maybeSingle()

    if (existingCustomer) {
      customerId = existingCustomer.id
    } else {
      const newId = nanoid()
      const [firstName, ...rest] = (order.customerName || 'Delivery Guest').split(' ')
      await admin.from('customers').insert({
        id: newId,
        restaurant_id: restaurantId,
        first_name: firstName,
        last_name: rest.join(' ') || platform.replace('_', ' '),
        phone: order.customerPhone,
        status: 'active',
      })
      customerId = newId
    }
  }

  const orderId = nanoid()
  const { error: orderErr } = await admin.from('orders').insert({
    id: orderId,
    restaurant_id: restaurantId,
    customer_id: customerId,
    total: computedTotal,
    tax: 0,
    status: 'pending',
    payment_status: 'paid', // delivery platforms collect payment themselves
    order_type: 'delivery',
    placed_via: platform,
    external_platform: platform,
    external_order_id: order.externalOrderId,
    notes: [order.deliveryAddress, order.notes].filter(Boolean).join(' — ') || null,
  })
  if (orderErr) throw new Error(`Failed to create order: ${orderErr.message}`)

  for (const item of lineItems) {
    await admin.from('order_items').insert({
      id: nanoid(),
      order_id: orderId,
      menu_item_id: item.menuItemId,
      quantity: item.quantity,
      price: item.price,
      status: 'pending',
    })
  }

  return { orderId, wasNew: true }
}

/** Logs every inbound webhook, success or failure — the audit trail for debugging schema mismatches once real traffic arrives. */
export async function logDeliveryWebhook(params: {
  restaurantId: string | null
  platform: 'uber_eats' | 'doordash' | 'bolt_food'
  eventType?: string
  externalOrderId?: string
  orderId?: string
  status: 'received' | 'processed' | 'error'
  errorMessage?: string
  rawPayload: unknown
}) {
  const admin = createAdminClient()
  await admin.from('delivery_webhook_logs').insert({
    id: nanoid(),
    restaurant_id: params.restaurantId,
    platform: params.platform,
    event_type: params.eventType || null,
    external_order_id: params.externalOrderId || null,
    order_id: params.orderId || null,
    status: params.status,
    error_message: params.errorMessage || null,
    raw_payload: params.rawPayload as any,
  })
}
