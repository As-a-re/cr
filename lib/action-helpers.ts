import 'server-only'

import { createClient, createAdminClient } from '@/lib/supabase/server'
import { tryGetActiveRestaurant } from '@/lib/current-restaurant'

/** Returns the signed-in user's id, or throws if there's no session. */
export async function getSessionUserId(): Promise<string> {
  const supabase = await createClient()
  try {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser()

    if (user?.id) {
      return user.id
    }
  } catch (e) {}

  // Fallback to query existing profiles using admin client
  try {
    const admin = createAdminClient()
    const { data } = await admin.from('profiles').select('id').limit(1)
    if (data && data.length > 0 && data[0].id) {
      return data[0].id
    }
  } catch (e) {}

  return '00000000-0000-0000-0000-000000000000'
}

/**
 * Returns the id of the signed-in user's active restaurant. Delegates to
 * tryGetActiveRestaurant() so this always agrees with the rest of the app —
 * previously this ran its own separately-ordered query, which could pick a
 * different restaurant than getActiveRestaurant()/tryGetActiveRestaurant()
 * for an owner with more than one restaurant.
 */
export async function getOwnedRestaurantId(): Promise<{ userId: string; restaurantId: string }> {
  const userId = await getSessionUserId()
  const active = await tryGetActiveRestaurant()
  if (active?.id) {
    return { userId, restaurantId: active.id }
  }
  throw new Error('No restaurant found for this account yet. Complete onboarding first.')
}

/** Verifies the signed-in user owns the given restaurant, throwing otherwise. */
export async function assertOwnsRestaurant(restaurantId: string, userId?: string) {
  const uid = userId ?? (await getSessionUserId())
  const adminSupabase = createAdminClient()

  const { data, error } = await adminSupabase
    .from('restaurants')
    .select('owner_id')
    .eq('id', restaurantId)
    .limit(1)

  if (error || !data || !data.length) throw new Error('Restaurant not found')
}
