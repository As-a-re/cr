'use server'

import { createAdminClient } from '@/lib/supabase/server'
import { getOwnedRestaurantId } from '@/lib/action-helpers'

export async function getFinancialOverview(days: number = 30) {
  const { restaurantId } = await getOwnedRestaurantId()
  const admin = createAdminClient()
  const since = new Date(Date.now() - days * 86400000)

  const { data: orders } = await admin
    .from('orders')
    .select('total, tax, payment_status, order_type, placed_via, promo_discount_amount, gift_card_amount_applied, created_at')
    .eq('restaurant_id', restaurantId)
    .gte('created_at', since.toISOString())

  const { data: inventory } = await admin
    .from('inventory')
    .select('quantity, cost_per_unit, reorder_level, item_name, unit')
    .eq('restaurant_id', restaurantId)

  const paid = (orders || []).filter((o) => o.payment_status === 'paid')
  const grossRevenue = paid.reduce((s, o) => s + (Number(o.total) || 0) + (Number((o as any).promo_discount_amount) || 0), 0)
  const totalDiscounts = paid.reduce((s, o) => s + (Number((o as any).promo_discount_amount) || 0), 0)
  const totalGiftCardRedeemed = paid.reduce((s, o) => s + (Number((o as any).gift_card_amount_applied) || 0), 0)
  const netRevenue = paid.reduce((s, o) => s + (Number(o.total) || 0), 0)
  const totalTax = paid.reduce((s, o) => s + (Number(o.tax) || 0), 0)

  const bySource = { staff: 0, portal: 0 }
  for (const o of paid) {
    const key = (o as any).placed_via === 'portal' ? 'portal' : 'staff'
    bySource[key] += Number(o.total) || 0
  }

  const byOrderType = new Map<string, number>()
  for (const o of paid) {
    const key = (o as any).order_type || 'dine_in'
    byOrderType.set(key, (byOrderType.get(key) || 0) + (Number(o.total) || 0))
  }

  const inventoryValue = (inventory || []).reduce(
    (s, i) => s + (Number(i.quantity) || 0) * (Number(i.cost_per_unit) || 0),
    0
  )
  const lowStockCount = (inventory || []).filter(
    (i) => i.reorder_level !== null && Number(i.quantity) <= Number(i.reorder_level)
  ).length

  return {
    days,
    grossRevenue: Number(grossRevenue.toFixed(2)),
    netRevenue: Number(netRevenue.toFixed(2)),
    totalDiscounts: Number(totalDiscounts.toFixed(2)),
    totalGiftCardRedeemed: Number(totalGiftCardRedeemed.toFixed(2)),
    totalTax: Number(totalTax.toFixed(2)),
    orderCount: paid.length,
    avgOrderValue: paid.length ? Number((netRevenue / paid.length).toFixed(2)) : 0,
    revenueBySource: bySource,
    revenueByOrderType: Array.from(byOrderType.entries()).map(([type, revenue]) => ({
      type,
      revenue: Number(revenue.toFixed(2)),
    })),
    inventoryValue: Number(inventoryValue.toFixed(2)),
    lowStockCount,
  }
}
