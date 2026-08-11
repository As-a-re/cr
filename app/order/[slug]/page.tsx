import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getRestaurantBySlug, getPublicMenu, getFavoriteIds, getMyAccount } from '@/app/actions/customer-portal'
import { OrderMenuClient } from '@/components/customer-portal/order-menu-client'

export default async function PublicOrderPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const restaurant = await getRestaurantBySlug(slug)

  if (!restaurant) notFound()

  if (!restaurant.onlineOrderingEnabled) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background px-4 text-center">
        <h1 className="text-xl font-semibold text-foreground">{restaurant.name}</h1>
        <p className="text-muted-foreground">Online ordering isn&apos;t available here right now.</p>
        {restaurant.onlineReservationsEnabled && (
          <Link href={`/reserve/${slug}`} className="text-sm text-primary underline">
            Book a table instead
          </Link>
        )}
      </div>
    )
  }

  const [menu, account, favorites] = await Promise.all([
    getPublicMenu(restaurant.id),
    getMyAccount(restaurant.id),
    getFavoriteIds(restaurant.id),
  ])

  return (
    <OrderMenuClient
      restaurant={restaurant}
      slug={slug}
      menu={menu}
      isSignedIn={!!account}
      initialFavorites={favorites}
    />
  )
}
