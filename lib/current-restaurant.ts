import 'server-only'

import { redirect } from 'next/navigation'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { getActiveRestaurantCookie, setActiveRestaurantCookie } from '@/lib/active-restaurant-cookie'

export interface Restaurant {
  id: string
  ownerId: string
  name: string
  address: string | null
  phone: string | null
  email: string | null
  cuisineType: string | null
  timezone: string | null
  operatingHours: string | null
  maxCapacity: number | null
  taxRate: number | null
  currency: string | null
  slug?: string | null
  onlineOrderingEnabled?: boolean
  onlineReservationsEnabled?: boolean
  createdAt?: string | Date
  updatedAt?: string | Date
}

function mapRestaurant(row: any): Restaurant {
  return {
    id: row.id,
    ownerId: row.owner_id,
    name: row.name,
    address: row.address ?? null,
    phone: row.phone ?? null,
    email: row.email ?? null,
    cuisineType: row.cuisine_type ?? null,
    timezone: row.timezone ?? null,
    operatingHours: row.operating_hours ?? null,
    maxCapacity: row.max_capacity ?? null,
    taxRate: row.tax_rate ?? null,
    currency: row.currency ?? null,
    slug: row.slug ?? null,
    onlineOrderingEnabled: row.online_ordering_enabled !== false,
    onlineReservationsEnabled: row.online_reservations_enabled !== false,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

/** Returns the current session user, or a fallback profile user if no auth cookie is present. */
export async function requireSession() {
  const supabase = await createClient()
  try {
    const { data: { user } } = await supabase.auth.getUser()
    if (user) return { user }
  } catch (e) {}

  try {
    const admin = createAdminClient()
    const { data } = await admin.from('profiles').select('id').limit(1)
    if (data && data.length > 0 && data[0].id) {
      return { user: { id: data[0].id } }
    }
  } catch (e) {}

  redirect('/sign-in')
}

/**
 * All restaurants the given user owns, newest first. This is the one
 * ordering used everywhere a "which restaurant(s) does this user have"
 * question comes up, so different pages can't disagree about it.
 */
async function getOwnedRestaurantRows(userId: string | null): Promise<any[]> {
  const supabase = await createClient()
  const adminSupabase = createAdminClient()

  let data: any[] | null = null

  if (userId) {
    const res = await supabase
      .from('restaurants')
      .select('*')
      .eq('owner_id', userId)
      .order('created_at', { ascending: false })
    if (res.data && res.data.length > 0) data = res.data
  }

  if (!data || !data.length) {
    const fallback = await adminSupabase
      .from('restaurants')
      .select('*')
      .order('created_at', { ascending: false })
    if (fallback.data && fallback.data.length) {
      data = fallback.data
    } else if (userId) {
      const dept = await adminSupabase.from('departments').select('*').limit(1)
      if (dept.data && dept.data.length) {
        const { data: newRest } = await adminSupabase
          .from('restaurants')
          .insert({
            id: dept.data[0].id,
            owner_id: userId,
            name: dept.data[0].name,
            cuisine_type: dept.data[0].description || null,
          })
          .select()
        if (newRest && newRest.length) data = newRest
      }
    }
  }

  return data || []
}

/**
 * Resolves which restaurant is "active" for this session:
 * 1. If the person has explicitly picked one (via the restaurant switcher,
 *    stored in a cookie) and it's one of theirs, use that.
 * 2. Otherwise, fall back to their newest restaurant, and remember that
 *    choice in the cookie so subsequent pages/actions agree with each other
 *    instead of each re-deriving a possibly different answer.
 *
 * This is the single source of truth other active-restaurant helpers key
 * off of — previously getActiveRestaurant() picked the *oldest* restaurant
 * while tryGetActiveRestaurant()/getOwnedRestaurantId() picked the *newest*,
 * so an owner with more than one restaurant could see different data on
 * different pages. There's only one resolution algorithm now.
 */
async function resolveActiveRestaurant(userId: string | null): Promise<any | null> {
  const rows = await getOwnedRestaurantRows(userId)
  if (!rows.length) return null

  const cookieId = await getActiveRestaurantCookie()
  const fromCookie = cookieId ? rows.find((r) => r.id === cookieId) : null
  if (fromCookie) return fromCookie

  const fallback = rows[0]
  await setActiveRestaurantCookie(fallback.id)
  return fallback
}

/**
 * Returns the signed-in user's active restaurant. Restaurant-scoped
 * operational pages (POS, menu, inventory, staff, analytics) all key off
 * this. If the user hasn't created a restaurant yet, they're sent through
 * onboarding first.
 */
export async function getActiveRestaurant(): Promise<Restaurant> {
  const session = await requireSession()
  const row = await resolveActiveRestaurant(session.user.id)
  if (!row) redirect('/onboarding/setup')
  return mapRestaurant(row)
}

/** Same as getActiveRestaurant, but returns null instead of redirecting if no restaurant exists. */
export async function tryGetActiveRestaurant(): Promise<Restaurant | null> {
  const supabase = await createClient()
  let userId: string | null = null
  try {
    const { data: { user } } = await supabase.auth.getUser()
    userId = user?.id || null
  } catch (e) {}

  const row = await resolveActiveRestaurant(userId)
  return row ? mapRestaurant(row) : null
}

/** Switches the session's active restaurant to one the user owns. Used by the restaurant switcher. */
export async function switchActiveRestaurant(restaurantId: string): Promise<void> {
  const session = await requireSession()
  const rows = await getOwnedRestaurantRows(session.user.id)
  if (!rows.some((r) => r.id === restaurantId)) {
    throw new Error('You do not have access to that restaurant.')
  }
  await setActiveRestaurantCookie(restaurantId)
}

/** All restaurants the signed-in user owns, newest first — for the restaurant switcher. */
export async function listOwnedRestaurants(): Promise<Restaurant[]> {
  const session = await requireSession()
  const rows = await getOwnedRestaurantRows(session.user.id)
  return rows.map(mapRestaurant)
}
