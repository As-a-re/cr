import Link from 'next/link'
import { CheckCircle2, Utensils, Receipt, ArrowRight, Sparkles, ChefHat, Clock } from 'lucide-react'
import { getRestaurantBySlug, getMyAccount } from '@/app/actions/customer-portal'
import { CustomerPortalHeader } from '@/components/customer-portal/customer-portal-header'

export default async function OrderConfirmedPage({
  searchParams,
}: {
  searchParams: Promise<{ orderId?: string; total?: string; slug?: string }>
}) {
  const { orderId, total, slug } = await searchParams

  let restaurant = null
  let account = null

  if (slug) {
    try {
      restaurant = await getRestaurantBySlug(slug)
      if (restaurant) {
        account = await getMyAccount(restaurant.id).catch(() => null)
      }
    } catch (e) {
      console.error('Failed to load restaurant in order confirmed page:', e)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F3ED] text-[#292421] font-sans relative overflow-hidden">
      {slug && restaurant && (
        <CustomerPortalHeader
          slug={slug}
          restaurantName={restaurant.name}
          address={restaurant.address}
          phone={restaurant.phone}
          customerName={account?.firstName}
        />
      )}

      <div className="flex-1 flex flex-col items-center justify-center px-4 py-12 relative z-10">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 size-[600px] rounded-full bg-[#B85C3E]/10 blur-3xl pointer-events-none" />

        <div className="w-full max-w-lg rounded-2xl border border-[#E3DACD] bg-white p-8 text-center shadow-xl relative z-10 space-y-6">
          <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-800 text-white font-bold shadow-lg shadow-emerald-600/20">
            <CheckCircle2 className="size-10" />
          </div>

          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 uppercase tracking-widest bg-emerald-50 px-3.5 py-1 rounded-full border border-emerald-200">
              <Sparkles className="size-3.5 text-emerald-600" /> Kitchen Notification Dispatched
            </span>
            <h1 className="mt-3 font-serif text-3xl font-bold text-[#292421]">Order Confirmed!</h1>
            <p className="mt-2 text-xs text-[#776F68] leading-relaxed max-w-sm mx-auto">
              Your ticket has been sent directly to the kitchen display screen (KDS) and preparation has begun.
            </p>
          </div>

          <div className="p-4 bg-[#F7F3ED] border border-[#E3DACD] rounded-xl space-y-3 text-left">
            <div className="flex items-center justify-between border-b border-[#E3DACD] pb-2.5">
              <span className="text-xs text-[#776F68] font-mono uppercase flex items-center gap-1.5">
                <ChefHat className="size-4 text-[#B85C3E]" /> Kitchen Status
              </span>
              <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded border border-emerald-300 flex items-center gap-1">
                <Clock className="size-3 animate-spin text-emerald-600" /> Preparing
              </span>
            </div>

            {total && (
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#776F68] font-mono uppercase">Amount Paid</span>
                <span className="text-xl font-extrabold text-[#B85C3E] font-mono">
                  ${Number(total).toFixed(2)}
                </span>
              </div>
            )}

            {orderId && (
              <div className="flex items-center justify-between pt-1 text-xs font-mono">
                <span className="text-[#776F68] uppercase">Reference #</span>
                <span className="text-[#292421] font-bold bg-white px-2 py-0.5 rounded border border-[#E3DACD]">
                  {orderId.slice(0, 8)}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3 pt-2">
            {slug ? (
              <>
                <Link
                  href={`/account/${slug}`}
                  className="w-full rounded-xl bg-[#B85C3E] hover:bg-[#9E4A2E] py-3 text-sm font-bold text-white shadow-md transition-all flex items-center justify-center gap-2"
                >
                  Track Live Preparation Status <ArrowRight className="size-4" />
                </Link>

                <Link
                  href={`/order/${slug}`}
                  className="w-full rounded-xl border border-[#E3DACD] bg-white py-3 text-sm font-semibold text-[#292421] hover:bg-[#EFE9DF] transition-all flex items-center justify-center gap-2"
                >
                  <Utensils className="size-4 text-[#B85C3E]" /> Back to Full Menu
                </Link>
              </>
            ) : (
              <Link
                href="/admin"
                className="w-full rounded-xl bg-[#B85C3E] hover:bg-[#9E4A2E] py-3 text-sm font-bold text-white shadow-md transition-all flex items-center justify-center gap-2"
              >
                Go to Executive Dashboard <ArrowRight className="size-4" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

