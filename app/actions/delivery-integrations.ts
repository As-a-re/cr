'use server'

import { createAdminClient } from '@/lib/supabase/server'
import { getOwnedRestaurantId } from '@/lib/action-helpers'

export async function getDeliveryWebhookLogs(limit: number = 30) {
  const { restaurantId } = await getOwnedRestaurantId()
  const admin = createAdminClient()

  const { data } = await admin
    .from('delivery_webhook_logs')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .order('created_at', { ascending: false })
    .limit(limit)

  return (data || []).map((l) => ({
    id: l.id,
    platform: l.platform as 'uber_eats' | 'doordash' | 'bolt_food',
    eventType: l.event_type,
    externalOrderId: l.external_order_id,
    orderId: l.order_id,
    status: l.status as 'received' | 'processed' | 'error',
    errorMessage: l.error_message,
    createdAt: l.created_at,
  }))
}

export async function getDeliveryOrderStats(days: number = 30) {
  const { restaurantId } = await getOwnedRestaurantId()
  const admin = createAdminClient()
  const since = new Date(Date.now() - days * 86400000)

  const { data } = await admin
    .from('orders')
    .select('external_platform, total, payment_status')
    .eq('restaurant_id', restaurantId)
    .not('external_platform', 'is', null)
    .gte('created_at', since.toISOString())

  const byPlatform = new Map<string, { count: number; revenue: number }>()
  for (const o of data || []) {
    const key = o.external_platform as string
    const entry = byPlatform.get(key) || { count: 0, revenue: 0 }
    entry.count += 1
    if (o.payment_status === 'paid') entry.revenue += Number(o.total) || 0
    byPlatform.set(key, entry)
  }

  return Array.from(byPlatform.entries()).map(([platform, v]) => ({
    platform,
    orderCount: v.count,
    revenue: Number(v.revenue.toFixed(2)),
  }))
}
