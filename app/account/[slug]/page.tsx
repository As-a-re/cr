import { notFound } from 'next/navigation'
import {
  getRestaurantBySlug,
  getMyAccount,
  getCustomerOrders,
  getCustomerReservations,
  getCustomerFeedback,
} from '@/app/actions/customer-portal'
import { getAvailableRewards, getMyRedemptions } from '@/app/actions/loyalty'
import { AccountClient } from '@/components/customer-portal/account-client'

export default async function PublicAccountPage({
  params,
}: {
  params: Promise<{ slug: string }> | { slug: string }
}) {
  const resolvedParams = await Promise.resolve(params)
  const slug = resolvedParams?.slug

  if (!slug) {
    notFound()
  }

  let restaurant = null
  try {
    restaurant = await getRestaurantBySlug(slug)
  } catch (e) {
    console.error('Failed to load restaurant by slug:', e)
  }

  if (!restaurant) {
    notFound()
  }

  let account = null
  let orders: any[] = []
  let reservations: any[] = []
  let rewards: any[] = []
  let redemptions: any[] = []
  let feedbackList: any[] = []

  try {
    account = await getMyAccount(restaurant.id).catch(() => null)

    if (account) {
      const results = await Promise.allSettled([
        getCustomerOrders(restaurant.id),
        getCustomerReservations(restaurant.id),
        getAvailableRewards(restaurant.id),
        getMyRedemptions(restaurant.id),
        getCustomerFeedback(restaurant.id),
      ])

      orders = results[0].status === 'fulfilled' ? results[0].value || [] : []
      reservations = results[1].status === 'fulfilled' ? results[1].value || [] : []
      rewards = results[2].status === 'fulfilled' ? results[2].value || [] : []
      redemptions = results[3].status === 'fulfilled' ? results[3].value || [] : []
      feedbackList = results[4].status === 'fulfilled' ? results[4].value || [] : []
    }
  } catch (err) {
    console.error('Error loading account data:', err)
  }

  return (
    <AccountClient
      slug={slug}
      restaurantId={restaurant.id}
      restaurantName={restaurant.name}
      account={account}
      orders={orders}
      reservations={reservations}
      rewards={rewards}
      redemptions={redemptions}
      feedbackList={feedbackList}
    />
  )
}

