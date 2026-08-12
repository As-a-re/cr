import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getRestaurantBySlug, getMyAccount, getRestaurantTableSummary } from '@/app/actions/customer-portal'
import { ReservationFormClient } from '@/components/customer-portal/reservation-form-client'
import { CustomerPortalHeader } from '@/components/customer-portal/customer-portal-header'

export default async function PublicReservePage({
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
  let tableSummary = { total: 0, available: 0, occupied: 0, reserved: 0 }

  try {
    const [acc, summary] = await Promise.all([
      getMyAccount(restaurant.id).catch(() => null),
      getRestaurantTableSummary(restaurant.id).catch(() => ({
        total: 0,
        available: 0,
        occupied: 0,
        reserved: 0,
      })),
    ])
    account = acc
    if (summary) tableSummary = summary
  } catch (e) {
    console.error('Error fetching reserve data:', e)
  }

  if (!restaurant.onlineReservationsEnabled) {
    return (
      <div className="min-h-screen bg-[#F7F3ED] text-[#292421] flex flex-col font-sans">
        <CustomerPortalHeader
          slug={slug}
          restaurantName={restaurant.name}
          address={restaurant.address}
          phone={restaurant.phone}
          customerName={account?.firstName}
        />
        <div className="flex-1 flex flex-col items-center justify-center gap-3 px-4 text-center">
          <h1 className="font-serif text-2xl font-bold text-[#292421]">{restaurant.name}</h1>
          <p className="text-[#776F68] max-w-sm">
            Online reservations aren&apos;t currently enabled for this location — please call us to book your table.
          </p>
          {restaurant.phone && (
            <p className="text-sm font-mono font-bold text-[#B85C3E] bg-[#B85C3E]/10 px-4 py-2 rounded-xl border border-[#B85C3E]/20">
              {restaurant.phone}
            </p>
          )}
          <Link href={`/order/${slug}`} className="mt-2 text-sm text-[#B85C3E] hover:underline font-semibold">
            Browse Menu & Order Online &rarr;
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F7F3ED] text-[#292421] font-sans">
      <CustomerPortalHeader
        slug={slug}
        restaurantName={restaurant.name}
        address={restaurant.address}
        phone={restaurant.phone}
        customerName={account?.firstName}
      />
      <div className="px-4 py-6 sm:px-6">
        <ReservationFormClient
          restaurantId={restaurant.id}
          restaurantName={restaurant.name}
          slug={slug}
          tableSummary={tableSummary}
          prefill={
            account
              ? {
                  firstName: account.firstName,
                  lastName: account.lastName,
                  phone: account.phone,
                  email: account.email,
                }
              : undefined
          }
        />
      </div>
    </div>
  )
}
