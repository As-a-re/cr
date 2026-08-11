import { NextResponse } from 'next/server'
import { verifyHmacSignature } from '@/lib/webhook-verify'
import { ingestDeliveryOrder, logDeliveryWebhook, type NormalizedDeliveryOrder } from '@/lib/delivery-ingest'

/**
 * Webhook endpoint to register in the Bolt Food partner/developer portal:
 *   https://yourdomain.com/api/webhooks/bolt-food/{restaurantId}
 *
 * Requires BOLT_FOOD_CLIENT_ID, BOLT_FOOD_CLIENT_SECRET, and
 * BOLT_FOOD_WEBHOOK_SECRET in the environment. Until those are set this
 * route still logs whatever it receives (for visibility) but returns 501
 * rather than silently accepting orders no one configured it to accept.
 *
 * Caveat, more so than the Uber Eats/DoorDash routes: Bolt Food's API is
 * less publicly documented and access is granted per-partner through your
 * Bolt account manager, so the field names below are a best-effort based on
 * commonly reported integration shapes, not a verified spec. Treat the
 * mapping in this one function as the first thing to check against a real
 * payload during sandbox testing — the ingestion logic in
 * lib/delivery-ingest.ts doesn't need to change either way.
 */
export async function POST(request: Request, { params }: { params: Promise<{ restaurantId: string }> }) {
  const { restaurantId } = await params
  const rawBody = await request.text()

  if (!process.env.BOLT_FOOD_WEBHOOK_SECRET) {
    await logDeliveryWebhook({
      restaurantId,
      platform: 'bolt_food',
      status: 'error',
      errorMessage: 'BOLT_FOOD_WEBHOOK_SECRET not configured',
      rawPayload: safeParse(rawBody),
    })
    return NextResponse.json({ error: 'Bolt Food integration not configured' }, { status: 501 })
  }

  const signature = request.headers.get('x-bolt-signature')
  if (!verifyHmacSignature(rawBody, signature, process.env.BOLT_FOOD_WEBHOOK_SECRET)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
  }

  let payload: any
  try {
    payload = JSON.parse(rawBody)
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const eventType = payload.event || payload.event_type
  const order = payload.order || payload.data?.order || payload

  try {
    if (
      eventType &&
      !String(eventType).toLowerCase().includes('created') &&
      !String(eventType).toLowerCase().includes('accepted') &&
      !String(eventType).toLowerCase().includes('new')
    ) {
      await logDeliveryWebhook({
        restaurantId,
        platform: 'bolt_food',
        eventType,
        externalOrderId: order?.id || order?.orderId,
        status: 'received',
        rawPayload: payload,
      })
      return NextResponse.json({ ok: true, note: 'Non-order-creation event logged only' })
    }

    const normalized: NormalizedDeliveryOrder = {
      externalOrderId: order?.id || order?.orderId || order?.order_id,
      customerName: order?.customer?.name || order?.customerName,
      customerPhone: order?.customer?.phone || order?.customerPhone,
      deliveryAddress: order?.deliveryAddress?.address || order?.delivery_address,
      notes: order?.comment || order?.specialInstructions,
      items: (order?.items || order?.orderItems || []).map((i: any) => ({
        name: i.name || i.title,
        quantity: i.quantity || i.count || 1,
        price: (i.price ?? i.totalPrice ?? 0) / (i.priceInMinorUnits ? 100 : 1),
        menuItemId: i.externalId || i.posId,
      })),
      total: order?.total ?? (order?.totalPrice ? order.totalPrice / 100 : undefined),
    }

    if (!normalized.externalOrderId || !normalized.items.length) {
      throw new Error('Payload missing order id or items — field mapping in this route likely needs adjusting to match the real payload shape.')
    }

    const result = await ingestDeliveryOrder(restaurantId, 'bolt_food', normalized)

    await logDeliveryWebhook({
      restaurantId,
      platform: 'bolt_food',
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
      platform: 'bolt_food',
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
