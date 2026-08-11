import 'server-only'

import { cookies } from 'next/headers'

const COOKIE_NAME = 'active_restaurant_id'

export async function getActiveRestaurantCookie(): Promise<string | null> {
  const cookieStore = await cookies()
  return cookieStore.get(COOKIE_NAME)?.value || null
}

export async function setActiveRestaurantCookie(restaurantId: string) {
  const cookieStore = await cookies()
  cookieStore.set(COOKIE_NAME, restaurantId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
  })
}
