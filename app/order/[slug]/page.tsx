import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getRestaurantBySlug, getPublicMenu, getFavoriteIds, getMyAccount } from '@/app/actions/customer-portal'
import { OrderMenuClient } from '@/components/customer-portal/order-menu-client'

export default async function PublicOrderPage({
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

  let menu: any[] = []
  let account: any = null
  let favorites: string[] = []

  try {
    const results = await Promise.allSettled([
      getPublicMenu(restaurant.id),
      getMyAccount(restaurant.id),
      getFavoriteIds(restaurant.id),
    ])
    menu = results[0].status === 'fulfilled' ? results[0].value || [] : []
    account = results[1].status === 'fulfilled' ? results[1].value : null
    favorites = results[2].status === 'fulfilled' ? results[2].value || [] : []
  } catch (err) {
    console.error('Error fetching order menu details:', err)
  }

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
