import { NextResponse } from 'next/server'
import { verifyHmacSignature } from '@/lib/webhook-verify'
import { ingestDeliveryOrder, logDeliveryWebhook, type NormalizedDeliveryOrder } from '@/lib/delivery-ingest'

/**
 * Webhook endpoint to register in the DoorDash developer portal:
 *   https://yourdomain.com/api/webhooks/doordash/{restaurantId}
 *
 * Requires DOORDASH_DEVELOPER_ID, DOORDASH_SIGNING_SECRET, and
 * DOORDASH_WEBHOOK_SECRET in the environment. Until those are set this
 * route still logs whatever it receives (for visibility) but returns 501
 * rather than silently accepting orders no one configured it to accept.
 *
 * The field extraction below follows DoorDash's commonly documented order
 * webhook shape as of this writing. Confirm against a real sandbox payload
 * before going live — the safest fix if fields don't line up is adjusting
 * the mapping in this one function, not the ingestion logic in
 * lib/delivery-ingest.ts.
 */
export async function POST(request: Request, { params }: { params: Promise<{ restaurantId: string }> }) {
  const { restaurantId } = await params
  const rawBody = await request.text()

  if (!process.env.DOORDASH_WEBHOOK_SECRET) {
    await logDeliveryWebhook({
      restaurantId,
      platform: 'doordash',
      status: 'error',
      errorMessage: 'DOORDASH_WEBHOOK_SECRET not configured',
      rawPayload: safeParse(rawBody),
    })
    return NextResponse.json({ error: 'DoorDash integration not configured' }, { status: 501 })
  }

  const signature = request.headers.get('x-doordash-signature')
  if (!verifyHmacSignature(rawBody, signature, process.env.DOORDASH_WEBHOOK_SECRET)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
  }

  let payload: any
  try {
    payload = JSON.parse(rawBody)
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const eventType = payload.event_name || payload.event_type
  const order = payload.order || payload.data || payload

  try {
    if (eventType && !String(eventType).toLowerCase().includes('created') && !String(eventType).toLowerCase().includes('confirmed')) {
      await logDeliveryWebhook({
        restaurantId,
        platform: 'doordash',
        eventType,
        externalOrderId: order?.id || order?.external_delivery_id,
        status: 'received',
        rawPayload: payload,
      })
      return NextResponse.json({ ok: true, note: 'Non-order-creation event logged only' })
    }

    const normalized: NormalizedDeliveryOrder = {
      externalOrderId: order?.id || order?.external_delivery_id || order?.order_id,
      customerName: order?.consumer?.name || order?.dropoff_contact_given_name,
      customerPhone: order?.consumer?.phone_number || order?.dropoff_phone_number,
      deliveryAddress: order?.dropoff_address || order?.delivery_address,
      notes: order?.order_special_instructions,
      items: (order?.items || order?.order_items || []).map((i: any) => ({
        name: i.name,
        quantity: i.quantity || 1,
        price: (i.unit_price ?? i.price ?? 0) / (i.unit_price ? 100 : 1),
        menuItemId: i.merchant_supplied_id,
      })),
      total: order?.subtotal ? order.subtotal / 100 : undefined,
    }

    if (!normalized.externalOrderId || !normalized.items.length) {
      throw new Error('Payload missing order id or items — field mapping in this route likely needs adjusting to match the real payload shape.')
    }

    const result = await ingestDeliveryOrder(restaurantId, 'doordash', normalized)

    await logDeliveryWebhook({
      restaurantId,
      platform: 'doordash',
      eventType,
      externalOrderId: normalized.externalOrderId,
      orderId: result.orderId,
      status: 'processed',
      rawPayload: payload,
    })

    return NextResponse.json({ ok: true, orderId: result.orderId, wasNew: result.wasNew })
  } catch (err: any) {
    await logDeliveryWebhook({
      restaurantId,
      platform: 'doordash',
      eventType,
      status: 'error',
      errorMessage: err.message,
      rawPayload: payload,
    })
    return NextResponse.json({ ok: false, error: err.message }, { status: 200 })
  }
}

function safeParse(raw: string) {
  try {
    return JSON.parse(raw)
  } catch {
    return { raw }
  }
}
