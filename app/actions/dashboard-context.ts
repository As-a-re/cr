'use server'

import { tryGetActiveRestaurant } from '@/lib/current-restaurant'
import { getCustomers } from './customers'
import { getMenuItems } from './menu'
import { getReservationsWithCustomer, getTables, getWaitlistWithCustomer } from './reservations'
import { getInventoryByRestaurant } from './inventory'
import { getOrdersWithItems } from './orders'
import { getStaffByRestaurant } from './admin'
import type { Restaurant } from '@/lib/current-restaurant'

export interface DashboardContext {
  restaurant: Restaurant | null
  customers: Awaited<ReturnType<typeof getCustomers>>
  menu: Awaited<ReturnType<typeof getMenuItems>>
  reservations: Awaited<ReturnType<typeof getReservationsWithCustomer>>
  inventory: Awaited<ReturnType<typeof getInventoryByRestaurant>>
  tables: Awaited<ReturnType<typeof getTables>>
  orders: Awaited<ReturnType<typeof getOrdersWithItems>>
  waitlist: Awaited<ReturnType<typeof getWaitlistWithCustomer>>
  staff: Awaited<ReturnType<typeof getStaffByRestaurant>>
  /** Real, server-checked: is a Paystack secret key configured? */
  hasPaystack: boolean
  /** Real, server-checked: is a Gemini API key configured? */
  hasGemini: boolean
  /** Real, server-checked: is a Resend API key configured (marketing email sending)? */
  hasResend: boolean
  /** Real, server-checked: is Uber Eats webhook/API access configured? */
  hasUberEats: boolean
  /** Real, server-checked: is DoorDash webhook/API access configured? */
  hasDoorDash: boolean
  /** Real, server-checked: is Bolt Food webhook/API access configured? */
  hasBoltFood: boolean
  /** Real, server-checked: is a Google Places API key configured (review sync)? */
  hasGooglePlaces: boolean
  /** Real, server-checked: is a TripAdvisor Content API key configured (review sync)? */
  hasTripAdvisor: boolean
}

/**
 * One-stop live snapshot of the signed-in user's restaurant data. Used by the
 * home dashboard, admin overview, and the AI assistant so they all read the
 * same real data instead of maintaining separate mock copies.
 */
export async function getDashboardContext(): Promise<DashboardContext> {
  const restaurant = await tryGetActiveRestaurant()
  const hasPaystack = Boolean(process.env.PAYSTACK_SECRET_KEY)
  const hasGemini = Boolean(process.env.GEMINI_API_KEY)
  const hasResend = Boolean(process.env.RESEND_API_KEY)
  const hasUberEats = Boolean(process.env.UBER_EATS_CLIENT_ID && process.env.UBER_EATS_CLIENT_SECRET)
  const hasDoorDash = Boolean(process.env.DOORDASH_DEVELOPER_ID && process.env.DOORDASH_SIGNING_SECRET)
  const hasBoltFood = Boolean(process.env.BOLT_FOOD_CLIENT_ID && process.env.BOLT_FOOD_CLIENT_SECRET)
  const hasGooglePlaces = Boolean(process.env.GOOGLE_PLACES_API_KEY)
  const hasTripAdvisor = Boolean(process.env.TRIPADVISOR_API_KEY)

  if (!restaurant) {
    return {
      restaurant: null,
      customers: [],
      menu: [],
      reservations: [],
      inventory: [],
      tables: [],
      orders: [],
      waitlist: [],
      staff: [],
      hasPaystack,
      hasGemini,
      hasResend,
      hasUberEats,
      hasDoorDash,
      hasBoltFood,
      hasGooglePlaces,
      hasTripAdvisor,
    }
  }

  const [customersList, menu, reservationsList, inventory, tables, orders, waitlistList, staff] = await Promise.all([
    getCustomers(),
    getMenuItems(restaurant.id),
    getReservationsWithCustomer(),
    getInventoryByRestaurant(restaurant.id),
    getTables(),
    getOrdersWithItems(restaurant.id),
    getWaitlistWithCustomer(),
    getStaffByRestaurant(restaurant.id),
  ])

  return {
    restaurant,
    customers: customersList,
    menu,
    reservations: reservationsList,
    inventory,
    tables,
    orders,
    waitlist: waitlistList,
    staff,
    hasPaystack,
    hasGemini,
    hasResend,
    hasUberEats,
    hasDoorDash,
    hasBoltFood,
    hasGooglePlaces,
    hasTripAdvisor,
  }
}
