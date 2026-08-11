'use server'

import { revalidatePath } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/server'
import { getOwnedRestaurantId } from '@/lib/action-helpers'

// ---------------------------------------------------------------------------
// This is a transparent, rule-based scoring model — not a black-box ML
// prediction. It looks at each customer's own visit cadence, recent
// feedback, and cancellation pattern, and explains its reasoning in plain
// language rather than just outputting a number. That's deliberate: a
// restaurant manager acting on "why" (bad last visit vs. simply overdue)
// needs different responses, and a bare score can't tell them that.
// ---------------------------------------------------------------------------

export type ChurnRisk = 'low' | 'medium' | 'high' | 'unknown'

export interface ChurnInsight {
  customerId: string
  risk: ChurnRisk
  score: number // 0-100, higher = more likely to have churned
  reasons: string[]
  daysSinceLastVisit: number | null
  expectedGapDays: number | null
}

function daysBetween(a: Date, b: Date) {
  return Math.round((a.getTime() - b.getTime()) / (1000 * 60 * 60 * 24))
}

/**
 * Computes churn risk for one customer from their own history — no
 * cross-customer averages, so it stays valid for restaurants with very
 * different visit rhythms (fine dining vs. quick service).
 */
function scoreCustomer(params: {
  createdAt: string
  lastVisit: string | null
  totalVisits: number
  visitDates: Date[] // all known order/reservation timestamps, sorted ascending
  recentRatings: number[] // feedback ratings, most recent first
  recentCancellations: number
  marketingOptIn: boolean
}): Omit<ChurnInsight, 'customerId'> {
  const now = new Date()
  const reasons: string[] = []

  if (!params.lastVisit || params.totalVisits === 0) {
    return {
      risk: 'unknown',
      score: 0,
      reasons: ['No visits on record yet.'],
      daysSinceLastVisit: null,
      expectedGapDays: null,
    }
  }

  const lastVisit = new Date(params.lastVisit)
  const daysSinceLastVisit = daysBetween(now, lastVisit)

  // Expected gap between visits, from this customer's own history. Needs at
  // least 2 visits to have a gap to measure; a single visitor is judged on
  // an absolute "haven't come back" threshold instead.
  let expectedGapDays: number | null = null
  if (params.visitDates.length >= 2) {
    const gaps: number[] = []
    for (let i = 1; i < params.visitDates.length; i++) {
      gaps.push(daysBetween(params.visitDates[i], params.visitDates[i - 1]))
    }
    expectedGapDays = Math.max(1, Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length))
  }

  let score = 0

  if (expectedGapDays) {
    const overdueRatio = daysSinceLastVisit / expectedGapDays
    score = Math.min(100, Math.round(overdueRatio * 40))
    if (overdueRatio >= 3) {
      reasons.push(
        `Usually returns about every ${expectedGapDays} day${expectedGapDays === 1 ? '' : 's'}, but it's been ${daysSinceLastVisit} days since their last visit — well past their normal rhythm.`
      )
    } else if (overdueRatio >= 1.5) {
      reasons.push(
        `Typically visits every ~${expectedGapDays} days; it's been ${daysSinceLastVisit} days, a bit longer than usual.`
      )
    }
  } else {
    // Single-visit customer: judge on an absolute window.
    score = Math.min(100, Math.round((daysSinceLastVisit / 60) * 50))
    if (daysSinceLastVisit >= 90) {
      reasons.push(`Came once, ${daysSinceLastVisit} days ago, and hasn't been back since.`)
    } else if (daysSinceLastVisit >= 45) {
      reasons.push(`Only visited once, ${daysSinceLastVisit} days ago — hasn't returned for a second visit yet.`)
    }
  }

  const badRecent = params.recentRatings.slice(0, 2).filter((r) => r <= 2)
  if (badRecent.length) {
    score += 20
    reasons.push(
      badRecent.length > 1
        ? 'Left low ratings (2 stars or below) on their last two visits.'
        : 'Left a low rating (2 stars or below) on their most recent visit.'
    )
  }

  if (params.recentCancellations >= 2) {
    score += 15
    reasons.push(`Cancelled ${params.recentCancellations} of their recent reservations instead of showing up.`)
  } else if (params.recentCancellations === 1) {
    score += 5
  }

  score = Math.max(0, Math.min(100, score))

  let risk: ChurnRisk = 'low'
  if (score >= 55) risk = 'high'
  else if (score >= 25) risk = 'medium'

  if (risk === 'low' && !reasons.length) {
    reasons.push(`Visiting on their usual rhythm — no signs of drop-off.`)
  }

  return { risk, score, reasons, daysSinceLastVisit, expectedGapDays }
}

/** Recomputes churn risk for every customer in a restaurant and saves it. Returns the results. */
export async function recomputeChurnRisk(restaurantId?: string): Promise<ChurnInsight[]> {
  const rid = restaurantId ?? (await getOwnedRestaurantId()).restaurantId
  const admin = createAdminClient()

  const [{ data: customers }, { data: orders }, { data: reservations }, { data: feedback }] = await Promise.all([
    admin.from('customers').select('*').eq('restaurant_id', rid),
    admin.from('orders').select('id, customer_id, created_at').eq('restaurant_id', rid),
    admin.from('reservations').select('id, customer_id, status, reservation_date').eq('restaurant_id', rid),
    admin
      .from('feedback_entries')
      .select('customer_id, rating, created_at')
      .eq('restaurant_id', rid)
      .order('created_at', { ascending: false }),
  ])

  if (!customers || !customers.length) return []

  const ordersByCustomer = new Map<string, Date[]>()
  for (const o of orders || []) {
    if (!o.customer_id) continue
    const arr = ordersByCustomer.get(o.customer_id) || []
    arr.push(new Date(o.created_at))
    ordersByCustomer.set(o.customer_id, arr)
  }

  const cancellationsByCustomer = new Map<string, number>()
  for (const r of reservations || []) {
    if (!r.customer_id) continue
    if (r.status === 'cancelled' || r.status === 'no_show') {
      cancellationsByCustomer.set(r.customer_id, (cancellationsByCustomer.get(r.customer_id) || 0) + 1)
    }
  }

  const ratingsByCustomer = new Map<string, number[]>()
  for (const f of feedback || []) {
    if (!f.customer_id) continue
    const arr = ratingsByCustomer.get(f.customer_id) || []
    arr.push(f.rating)
    ratingsByCustomer.set(f.customer_id, arr)
  }

  const results: ChurnInsight[] = []

  for (const c of customers) {
    const visitDates = (ordersByCustomer.get(c.id) || []).sort((a, b) => a.getTime() - b.getTime())
    const insight = scoreCustomer({
      createdAt: c.created_at,
      lastVisit: c.last_visit,
      totalVisits: c.total_visits ?? 0,
      visitDates,
      recentRatings: ratingsByCustomer.get(c.id) || [],
      recentCancellations: cancellationsByCustomer.get(c.id) || 0,
      marketingOptIn: !!c.marketing_opt_in,
    })

    results.push({ customerId: c.id, ...insight })

    await admin
      .from('customers')
      .update({
        churn_risk: insight.risk,
        churn_score: insight.score,
        churn_reason: insight.reasons.join(' '),
        churn_updated_at: new Date().toISOString(),
      })
      .eq('id', c.id)
  }

  revalidatePath('/customers')
  revalidatePath('/admin/segmentation')

  return results
}

/** Just the customers currently flagged medium/high risk, sorted worst-first — for an "at risk" view. */
export async function getAtRiskCustomers(restaurantId?: string) {
  const rid = restaurantId ?? (await getOwnedRestaurantId()).restaurantId
  const admin = createAdminClient()

  const { data } = await admin
    .from('customers')
    .select('*')
    .eq('restaurant_id', rid)
    .in('churn_risk', ['medium', 'high'])
    .order('churn_score', { ascending: false })

  return (data || []).map((c) => ({
    id: c.id,
    firstName: c.first_name,
    lastName: c.last_name,
    phone: c.phone,
    email: c.email,
    lastVisit: c.last_visit,
    totalVisits: c.total_visits ?? 0,
    lifetimeValue: c.lifetime_value?.toString() ?? '0',
    churnRisk: c.churn_risk as ChurnRisk,
    churnScore: c.churn_score ?? 0,
    churnReason: c.churn_reason as string | null,
  }))
}
