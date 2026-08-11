import 'server-only'

import { randomBytes, scryptSync, timingSafeEqual } from 'crypto'
import { cookies } from 'next/headers'
import { createAdminClient } from '@/lib/supabase/server'

// ---------------------------------------------------------------------------
// Password hashing (scrypt, built into Node — no extra dependency needed).
// ---------------------------------------------------------------------------

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex')
  const derived = scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${derived}`
}

export function verifyPassword(password: string, stored: string | null): boolean {
  if (!stored || !stored.includes(':')) return false
  const [salt, hash] = stored.split(':')
  const derived = scryptSync(password, salt, 64)
  const expected = Buffer.from(hash, 'hex')
  if (derived.length !== expected.length) return false
  return timingSafeEqual(derived, expected)
}

// ---------------------------------------------------------------------------
// Session tokens. Stored in `customer_sessions`, referenced by an httpOnly
// cookie. Deliberately separate from Supabase auth (`auth.users`), which is
// reserved for restaurant staff — customers are lightweight, per-restaurant
// accounts and shouldn't require Supabase auth signup.
// ---------------------------------------------------------------------------

const COOKIE_NAME = 'customer_session_token'
const SESSION_DAYS = 30

export async function createCustomerSession(customerId: string, restaurantId: string) {
  const admin = createAdminClient()
  const token = randomBytes(32).toString('hex')
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000)

  const { error } = await admin.from('customer_sessions').insert({
    customer_id: customerId,
    restaurant_id: restaurantId,
    token,
    expires_at: expiresAt.toISOString(),
  })
  if (error) throw new Error(`Failed to create session: ${error.message}`)

  const cookieStore = await cookies()
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: expiresAt,
  })

  return token
}

export async function clearCustomerSession() {
  const cookieStore = await cookies()
  const token = cookieStore.get(COOKIE_NAME)?.value
  if (token) {
    const admin = createAdminClient()
    await admin.from('customer_sessions').delete().eq('token', token)
  }
  cookieStore.delete(COOKIE_NAME)
}

/** Returns the logged-in customer's row (scoped to one restaurant), or null. */
export async function getCurrentCustomer(restaurantId?: string) {
  const cookieStore = await cookies()
  const token = cookieStore.get(COOKIE_NAME)?.value
  if (!token) return null

  const admin = createAdminClient()
  const { data: sessionRow } = await admin
    .from('customer_sessions')
    .select('*')
    .eq('token', token)
    .single()

  if (!sessionRow) return null
  if (new Date(sessionRow.expires_at) < new Date()) {
    await admin.from('customer_sessions').delete().eq('token', token)
    return null
  }
  if (restaurantId && sessionRow.restaurant_id !== restaurantId) return null

  const { data: customer } = await admin
    .from('customers')
    .select('*')
    .eq('id', sessionRow.customer_id)
    .single()

  return customer || null
}
