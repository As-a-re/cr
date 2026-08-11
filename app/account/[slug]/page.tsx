import { notFound } from 'next/navigation'
import {
  getRestaurantBySlug,
  getMyAccount,
  getCustomerOrders,
  getCustomerReservations,
} from '@/app/actions/customer-portal'
import { getAvailableRewards, getMyRedemptions } from '@/app/actions/loyalty'
import { AccountClient } from '@/components/customer-portal/account-client'

export default async function PublicAccountPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const restaurant = await getRestaurantBySlug(slug)
  if (!restaurant) notFound()

  const account = await getMyAccount(restaurant.id)
  const [orders, reservations, rewards, redemptions] = account
    ? await Promise.all([
        getCustomerOrders(restaurant.id),
        getCustomerReservations(restaurant.id),
        getAvailableRewards(restaurant.id),
        getMyRedemptions(restaurant.id),
      ])
    : [[], [], [], []]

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
    />
  )
}
