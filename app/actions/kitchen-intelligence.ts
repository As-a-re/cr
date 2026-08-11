'use server'

import { createAdminClient } from '@/lib/supabase/server'
import { getOwnedRestaurantId } from '@/lib/action-helpers'

export interface DishPrepStats {
  menuItemId: string
  name: string
  category: string
  estimatedPrepMinutes: number | null
  avgActualPrepMinutes: number
  sampleSize: number
  overUnderPercent: number | null // positive = running slower than menu estimate
}

/**
 * Real prep-time analysis: compares each dish's actual (started_at -> ready_at)
 * duration against its menu estimate, using only items that have been through
 * a full prepare-to-ready cycle since the timestamps were added. No estimate
 * is shown until there's real data for a dish.
 */
export async function getKitchenPrepStats(days: number = 14) {
  const { restaurantId } = await getOwnedRestaurantId()
  const admin = createAdminClient()
  const since = new Date(Date.now() - days * 86400000)

  const { data: orders } = await admin
    .from('orders')
    .select('id')
    .eq('restaurant_id', restaurantId)
    .gte('created_at', since.toISOString())

  const orderIds = (orders || []).map((o) => o.id)
  if (!orderIds.length) return { dishes: [] as DishPrepStats[], avgTicketMinutes: 0, slowestOrders: [] }

  const { data: items } = await admin
    .from('order_items')
    .select('menu_item_id, started_at, ready_at, order_id, menu_items(name, category, prep_time)')
    .in('order_id', orderIds)
    .not('started_at', 'is', null)
    .not('ready_at', 'is', null)

  const byDish = new Map<string, { name: string; category: string; estimate: number | null; durations: number[] }>()

  for (const i of items || []) {
    const menuItem = Array.isArray((i as any).menu_items) ? (i as any).menu_items[0] : (i as any).menu_items
    if (!menuItem) continue
    const minutes = (new Date(i.ready_at as string).getTime() - new Date(i.started_at as string).getTime()) / 60000
    if (minutes < 0 || minutes > 240) continue // guard against bad/garbage data

    const key = i.menu_item_id as string
    const entry = byDish.get(key) || {
      name: menuItem.name as string,
      category: menuItem.category as string,
      estimate: (menuItem.prep_time ?? null) as number | null,
      durations: [] as number[],
    }
    entry.durations.push(minutes)
    byDish.set(key, entry)
  }

  const dishes: DishPrepStats[] = Array.from(byDish.entries()).map(([menuItemId, d]) => {
    const avg = d.durations.reduce((a, b) => a + b, 0) / d.durations.length
    return {
      menuItemId,
      name: d.name,
      category: d.category,
      estimatedPrepMinutes: d.estimate,
      avgActualPrepMinutes: Number(avg.toFixed(1)),
      sampleSize: d.durations.length,
      overUnderPercent: d.estimate ? Number((((avg - d.estimate) / d.estimate) * 100).toFixed(0)) : null,
    }
  })

  dishes.sort((a, b) => (b.overUnderPercent ?? -999) - (a.overUnderPercent ?? -999))

  const allDurations = dishes.flatMap((d) => new Array<number>(d.sampleSize).fill(d.avgActualPrepMinutes))
  const avgTicketMinutes = allDurations.length
    ? Number((allDurations.reduce((a, b) => a + b, 0) / allDurations.length).toFixed(1))
    : 0

  return { dishes, avgTicketMinutes }
}

/** Items currently in prep longer than their menu estimate — for a live "running behind" alert. */
export async function getActiveKitchenDelays() {
  const { restaurantId } = await getOwnedRestaurantId()
  const admin = createAdminClient()

  const { data: orders } = await admin
    .from('orders')
    .select('id, order_number')
    .eq('restaurant_id', restaurantId)
    .in('status', ['pending', 'kitchen'])

  const orderMap = new Map((orders || []).map((o) => [o.id, o.order_number]))
  const orderIds = Array.from(orderMap.keys())
  if (!orderIds.length) return []

  const { data: items } = await admin
    .from('order_items')
    .select('id, order_id, status, started_at, menu_items(name, prep_time)')
    .in('order_id', orderIds)
    .eq('status', 'preparing')
    .not('started_at', 'is', null)

  const now = Date.now()
  const delays = (items || [])
    .map((i: any) => {
      const menuItem = Array.isArray(i.menu_items) ? i.menu_items[0] : i.menu_items
      const elapsedMinutes = (now - new Date(i.started_at).getTime()) / 60000
      const estimate = menuItem?.prep_time ?? null
      return {
        orderItemId: i.id,
        orderNumber: orderMap.get(i.order_id),
        dishName: menuItem?.name || 'Item',
        elapsedMinutes: Number(elapsedMinutes.toFixed(1)),
        estimatedMinutes: estimate,
        isOverdue: estimate !== null && elapsedMinutes > estimate * 1.3,
      }
    })
    .filter((d) => d.isOverdue)
    .sort((a, b) => b.elapsedMinutes - a.elapsedMinutes)

  return delays
}
