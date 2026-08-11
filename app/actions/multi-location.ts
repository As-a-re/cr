'use server'

import { createAdminClient } from '@/lib/supabase/server'
import { listOwnedRestaurants } from '@/lib/current-restaurant'

/**
 * Real cross-location revenue and order metrics, one row per restaurant the
 * signed-in owner has — for owners running more than one location who need
 * a single consolidated view instead of switching between them one at a time.
 */
export async function getConsolidatedOverview(days: number = 30) {
  const restaurants = await listOwnedRestaurants()
  if (!restaurants.length) return { restaurants: [], totalRevenue: 0, totalOrders: 0 }

  const admin = createAdminClient()
  const since = new Date(Date.now() - days * 86400000)

  const results = await Promise.all(
    restaurants.map(async (r) => {
      const { data: orders } = await admin
        .from('orders')
        .select('total, payment_status, created_at')
        .eq('restaurant_id', r.id)
        .gte('created_at', since.toISOString())

      const { count: customerCount } = await admin
        .from('customers')
        .select('id', { count: 'exact', head: true })
        .eq('restaurant_id', r.id)

      const paid = (orders || []).filter((o) => o.payment_status === 'paid')
      const revenue = paid.reduce((s, o) => s + (Number(o.total) || 0), 0)

      return {
        id: r.id,
        name: r.name,
        revenue: Number(revenue.toFixed(2)),
        orderCount: paid.length,
        avgOrderValue: paid.length ? Number((revenue / paid.length).toFixed(2)) : 0,
        customerCount: customerCount || 0,
      }
    })
  )

  results.sort((a, b) => b.revenue - a.revenue)

  return {
    restaurants: results,
    totalRevenue: Number(results.reduce((s, r) => s + r.revenue, 0).toFixed(2)),
    totalOrders: results.reduce((s, r) => s + r.orderCount, 0),
  }
}
