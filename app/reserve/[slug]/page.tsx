import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getRestaurantBySlug, getMyAccount } from '@/app/actions/customer-portal'
import { ReservationFormClient } from '@/components/customer-portal/reservation-form-client'

export default async function PublicReservePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const restaurant = await getRestaurantBySlug(slug)
  if (!restaurant) notFound()

  if (!restaurant.onlineReservationsEnabled) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background px-4 text-center">
        <h1 className="text-xl font-semibold text-foreground">{restaurant.name}</h1>
        <p className="text-muted-foreground">Online reservations aren&apos;t available here — please call to book.</p>
        {restaurant.phone && <p className="text-sm text-foreground">{restaurant.phone}</p>}
      </div>
    )
  }

  const account = await getMyAccount(restaurant.id)

  return (
    <div className="min-h-screen bg-background px-4 py-10">
      <div className="mx-auto mb-6 max-w-md text-center">
        <Link href={`/order/${slug}`} className="text-sm text-primary underline">
          &larr; Back to menu
        </Link>
      </div>
      <ReservationFormClient
        restaurantId={restaurant.id}
        restaurantName={restaurant.name}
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
  )
}
