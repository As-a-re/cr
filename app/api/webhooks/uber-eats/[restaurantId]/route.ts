import { NextResponse } from 'next/server'
import { verifyHmacSignature } from '@/lib/webhook-verify'
import { ingestDeliveryOrder, logDeliveryWebhook, type NormalizedDeliveryOrder } from '@/lib/delivery-ingest'

/**
 * Webhook endpoint to register in the Uber Eats developer dashboard:
 *   https://yourdomain.com/api/webhooks/uber-eats/{restaurantId}
 *
 * Requires UBER_EATS_CLIENT_ID, UBER_EATS_CLIENT_SECRET, and
 * UBER_EATS_WEBHOOK_SECRET in the environment. Until those are set this
 * route still logs whatever it receives (for visibility) but returns 501
 * rather than silently accepting orders no one configured it to accept.
 *
 * The field extraction below (`payload.order.*`) follows Uber Eats'
 * commonly documented "orders.notification" webhook shape as of this
 * writing. Confirm against a real sandbox payload before going live —
 * partner APIs like this do get versioned, and the safest fix if fields
 * don't line up is adjusting the mapping in this one function, not the
 * ingestion logic in lib/delivery-ingest.ts.
 */
export async function POST(request: Request, { params }: { params: Promise<{ restaurantId: string }> }) {
  const { restaurantId } = await params
  const rawBody = await request.text()

  if (!process.env.UBER_EATS_WEBHOOK_SECRET) {
    await logDeliveryWebhook({
      restaurantId,
      platform: 'uber_eats',
      status: 'error',
      errorMessage: 'UBER_EATS_WEBHOOK_SECRET not configured',
      rawPayload: safeParse(rawBody),
    })
    return NextResponse.json({ error: 'Uber Eats integration not configured' }, { status: 501 })
  }

  const signature = request.headers.get('x-uber-signature')
  if (!verifyHmacSignature(rawBody, signature, process.env.UBER_EATS_WEBHOOK_SECRET)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
  }

  let payload: any
  try {
    payload = JSON.parse(rawBody)
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const eventType = payload.event_type || payload.type
  const order = payload.order || payload.data?.order || payload

  try {
    // Only ingest on order-creation-type events; status-update events for an
    // order we don't have yet would create a phantom order.
    if (eventType && !String(eventType).toLowerCase().includes('created') && !String(eventType).toLowerCase().includes('notification')) {
      await logDeliveryWebhook({
        restaurantId,
        platform: 'uber_eats',
        eventType,
        externalOrderId: order?.id,
        status: 'received',
        rawPayload: payload,
      })
      return NextResponse.json({ ok: true, note: 'Non-order-creation event logged only' })
    }

    const normalized: NormalizedDeliveryOrder = {
      externalOrderId: order?.id || order?.order_id,
      customerName: order?.eater?.first_name ? `${order.eater.first_name} ${order.eater.last_name || ''}`.trim() : undefined,
      customerPhone: order?.eater?.phone,
      deliveryAddress: order?.delivery?.location?.address,
      notes: order?.special_instructions,
      items: (order?.cart?.items || order?.items || []).map((i: any) => ({
        name: i.title || i.name,
        quantity: i.quantity || 1,
        price: (i.price?.unit_price?.amount ?? i.price ?? 0) / (i.price?.unit_price ? 100 : 1),
        menuItemId: i.external_data,
      })),
      total: order?.payment?.charges?.total?.amount ? order.payment.charges.total.amount / 100 : undefined,
    }

    if (!normalized.externalOrderId || !normalized.items.length) {
      throw new Error('Payload missing order id or items — field mapping in this route likely needs adjusting to match the real payload shape.')
    }

    const result = await ingestDeliveryOrder(restaurantId, 'uber_eats', normalized)

    await logDeliveryWebhook({
      restaurantId,
      platform: 'uber_eats',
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
      platform: 'uber_eats',
      eventType,
      status: 'error',
      errorMessage: err.message,
      rawPayload: payload,
    })
    // Still 200: platforms retry aggressively on non-2xx, which would just
    // repeat the same failure. The error is captured in the log for review.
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
