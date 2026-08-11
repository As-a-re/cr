'use server'

import { nanoid } from 'nanoid'
import { revalidatePath } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/server'
import { getOwnedRestaurantId } from '@/lib/action-helpers'

// ---------------------------------------------------------------------------
// Google Places: well-documented, stable API. Place Details with
// fields=reviews returns up to 5 of the most relevant reviews plus the
// overall rating and count — Google doesn't offer a way to page through
// every review via this API, which is a real limitation worth knowing about
// rather than working around with something less reliable.
// https://developers.google.com/maps/documentation/places/web-service/details
// ---------------------------------------------------------------------------

export async function syncGoogleReviews(restaurantId?: string) {
  const rid = restaurantId ?? (await getOwnedRestaurantId()).restaurantId
  const apiKey = process.env.GOOGLE_PLACES_API_KEY
  if (!apiKey) throw new Error('GOOGLE_PLACES_API_KEY is not configured.')

  const admin = createAdminClient()
  const { data: restaurant } = await admin.from('restaurants').select('google_place_id').eq('id', rid).single()
  if (!restaurant?.google_place_id) {
    throw new Error('No Google Place ID set for this restaurant yet — add one on the Reviews page.')
  }

  const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${encodeURIComponent(
    restaurant.google_place_id
  )}&fields=name,rating,user_ratings_total,reviews&key=${apiKey}`

  const res = await fetch(url)
  if (!res.ok) throw new Error(`Google Places API request failed (${res.status})`)
  const data = await res.json()

  if (data.status !== 'OK') {
    throw new Error(`Google Places API error: ${data.status}${data.error_message ? ` — ${data.error_message}` : ''}`)
  }

  const reviews = data.result?.reviews || []
  let synced = 0
  for (const r of reviews) {
    const externalId = `${r.author_name}-${r.time}` // Google doesn't expose a stable review id via this endpoint
    const { error } = await admin.from('external_reviews').upsert(
      {
        id: nanoid(),
        restaurant_id: rid,
        platform: 'google',
        external_review_id: externalId,
        author_name: r.author_name,
        rating: r.rating,
        review_text: r.text,
        review_time: new Date(r.time * 1000).toISOString(),
        fetched_at: new Date().toISOString(),
      },
      { onConflict: 'restaurant_id,platform,external_review_id', ignoreDuplicates: false }
    )
    if (!error) synced++
  }

  revalidatePath('/admin/reviews')
  return {
    synced,
    overallRating: data.result?.rating ?? null,
    totalRatings: data.result?.user_ratings_total ?? null,
  }
}

// ---------------------------------------------------------------------------
// TripAdvisor Content API: access is granted per-partner and the exact
// response shape can vary by plan tier. This follows the publicly
// documented Location Reviews endpoint shape as of this writing — confirm
// against your actual API response once TRIPADVISOR_API_KEY is added, since
// this is the integration most likely to need a field-mapping tweak.
// ---------------------------------------------------------------------------

export async function syncTripAdvisorReviews(restaurantId?: string) {
  const rid = restaurantId ?? (await getOwnedRestaurantId()).restaurantId
  const apiKey = process.env.TRIPADVISOR_API_KEY
  if (!apiKey) throw new Error('TRIPADVISOR_API_KEY is not configured.')

  const admin = createAdminClient()
  const { data: restaurant } = await admin.from('restaurants').select('tripadvisor_location_id').eq('id', rid).single()
  if (!restaurant?.tripadvisor_location_id) {
    throw new Error('No TripAdvisor Location ID set for this restaurant yet — add one on the Reviews page.')
  }

  const url = `https://api.content.tripadvisor.com/api/v1/location/${encodeURIComponent(
    restaurant.tripadvisor_location_id
  )}/reviews?key=${apiKey}&language=en`

  const res = await fetch(url, { headers: { Accept: 'application/json' } })
  if (!res.ok) {
    throw new Error(
      `TripAdvisor API request failed (${res.status}). If this persists, double-check the Location ID and that this key has Content API access.`
    )
  }
  const data = await res.json()

  const reviews = data.data || []
  let synced = 0
  for (const r of reviews) {
    const { error } = await admin.from('external_reviews').upsert(
      {
        id: nanoid(),
        restaurant_id: rid,
        platform: 'tripadvisor',
        external_review_id: String(r.id),
        author_name: r.user?.username || 'TripAdvisor User',
        rating: r.rating,
        review_text: r.text,
        review_time: r.published_date ? new Date(r.published_date).toISOString() : null,
        fetched_at: new Date().toISOString(),
      },
      { onConflict: 'restaurant_id,platform,external_review_id', ignoreDuplicates: false }
    )
    if (!error) synced++
  }

  revalidatePath('/admin/reviews')
  return { synced }
}

export async function setReviewListingIds(data: { googlePlaceId?: string; tripadvisorLocationId?: string }) {
  const { restaurantId } = await getOwnedRestaurantId()
  const admin = createAdminClient()
  await admin
    .from('restaurants')
    .update({
      google_place_id: data.googlePlaceId || null,
      tripadvisor_location_id: data.tripadvisorLocationId || null,
    })
    .eq('id', restaurantId)
  revalidatePath('/admin/reviews')
}

// ---------------------------------------------------------------------------
// Combined view: external reviews + your own internal feedback, one feed.
// ---------------------------------------------------------------------------

export async function getAggregatedReviews(restaurantId?: string) {
  const rid = restaurantId ?? (await getOwnedRestaurantId()).restaurantId
  const admin = createAdminClient()

  const [{ data: external }, { data: internal }, { data: restaurant }] = await Promise.all([
    admin.from('external_reviews').select('*').eq('restaurant_id', rid).order('review_time', { ascending: false }),
    admin
      .from('feedback_entries')
      .select('*, customers(first_name, last_name)')
      .eq('restaurant_id', rid)
      .order('created_at', { ascending: false }),
    admin.from('restaurants').select('google_place_id, tripadvisor_location_id').eq('id', rid).single(),
  ])

  const reviews = [
    ...(external || []).map((r) => ({
      id: r.id,
      platform: r.platform as 'google' | 'tripadvisor',
      authorName: r.author_name,
      rating: Number(r.rating),
      text: r.review_text,
      time: r.review_time,
    })),
    ...(internal || []).map((f: any) => ({
      id: f.id,
      platform: 'internal' as const,
      authorName: f.customers ? `${f.customers.first_name} ${f.customers.last_name}` : f.guest_name || 'Guest',
      rating: Number(f.rating),
      text: f.comment,
      time: f.created_at,
    })),
  ].sort((a, b) => new Date(b.time || 0).getTime() - new Date(a.time || 0).getTime())

  const byPlatform = (platform: string) => reviews.filter((r) => r.platform === platform)
  const avgOf = (arr: typeof reviews) => (arr.length ? Number((arr.reduce((s, r) => s + r.rating, 0) / arr.length).toFixed(2)) : null)

  return {
    reviews,
    googlePlaceId: restaurant?.google_place_id || null,
    tripadvisorLocationId: restaurant?.tripadvisor_location_id || null,
    summary: {
      overall: avgOf(reviews),
      google: avgOf(byPlatform('google')),
      tripadvisor: avgOf(byPlatform('tripadvisor')),
      internal: avgOf(byPlatform('internal')),
      total: reviews.length,
    },
  }
}
