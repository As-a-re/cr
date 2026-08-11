'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Loader2,
  User,
  Star,
  Receipt,
  CalendarCheck,
  LogOut,
  Gift,
  Check,
  Utensils,
  ChevronRight,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Lock,
  Phone,
  Mail,
  ArrowRight
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CustomerPortalHeader } from './customer-portal-header'
import {
  signInCustomer,
  signUpCustomer,
  signOutCustomer,
  updateMarketingOptIn,
  submitCustomerFeedback,
} from '@/app/actions/customer-portal'
import { redeemReward } from '@/app/actions/loyalty'

type Account = {
  id: string
  firstName: string
  lastName: string
  email: string | null
  phone: string
  loyaltyPoints: number
  totalVisits: number
  lifetimeValue: string
  lastVisit: string | null
  marketingOptIn: boolean
}

type OrderSummary = {
  id: string
  orderNumber: number
  status: string
  total: string
  orderType: string
  createdAt: string
  items: { name: string; quantity: number }[]
}

type ReservationSummary = {
  id: string
  reservationDate: string
  partySize: number
  status: string
}

type Reward = {
  id: string
  name: string
  description: string | null
  pointsCost: number
}

type Redemption = {
  id: string
  rewardName: string
  pointsSpent: number
  status: string
  createdAt: string
}

type FeedbackItem = {
  id: string
  rating: number
  comment: string | null
  status: string
  createdAt: string
}

export function AccountClient({
  slug,
  restaurantId,
  restaurantName,
  account,
  orders,
  reservations,
  rewards,
  redemptions,
  feedbackList = [],
}: {
  slug: string
  restaurantId: string
  restaurantName: string
  account: Account | null
  orders: OrderSummary[]
  reservations: ReservationSummary[]
  rewards: Reward[]
  redemptions: Redemption[]
  feedbackList?: FeedbackItem[]
}) {
  const router = useRouter()
  const [redeemingId, setRedeemingId] = useState<string | null>(null)
  const [redeemError, setRedeemError] = useState<string | null>(null)
  const [points, setPoints] = useState(account?.loyaltyPoints ?? 0)
  const [myRedemptions, setMyRedemptions] = useState(redemptions)
  const [optIn, setOptIn] = useState(account?.marketingOptIn ?? false)

  // Feedback state
  const [myFeedback, setMyFeedback] = useState<FeedbackItem[]>(feedbackList)
  const [rating, setRating] = useState<number>(5)
  const [comment, setComment] = useState<string>('')
  const [submittingFeedback, setSubmittingFeedback] = useState(false)
  const [feedbackSuccess, setFeedbackSuccess] = useState<string | null>(null)
  const [feedbackError, setFeedbackError] = useState<string | null>(null)

  if (!account) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
        <CustomerPortalHeader slug={slug} restaurantName={restaurantName} />
        <div className="flex-1 flex items-center justify-center p-4 sm:p-6">
          <AuthPanel slug={slug} restaurantId={restaurantId} restaurantName={restaurantName} />
        </div>
      </div>
    )
  }

  const handleRedeem = async (reward: Reward) => {
    setRedeemingId(reward.id)
    setRedeemError(null)
    try {
      const result = await redeemReward(restaurantId, reward.id)
      setPoints(result.remainingPoints)
      setMyRedemptions((prev) => [
        {
          id: result.id,
          rewardName: reward.name,
          pointsSpent: reward.pointsCost,
          status: 'redeemed',
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ])
    } catch (e: any) {
      setRedeemError(e.message || 'Could not redeem this reward')
    } finally {
      setRedeemingId(null)
    }
  }

  const getTierName = (pts: number) => {
    if (pts >= 500) return { name: 'Gold VIP Member', color: 'from-amber-400 to-amber-600 text-amber-300 border-amber-500/40' }
    if (pts >= 200) return { name: 'Silver VIP Member', color: 'from-slate-300 to-slate-500 text-slate-200 border-slate-400/40' }
    return { name: 'Bronze Member', color: 'from-amber-700 to-amber-900 text-amber-200 border-amber-800/40' }
  }

  const tier = getTierName(points)

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans pb-20">
      <CustomerPortalHeader
        slug={slug}
        restaurantName={restaurantName}
        customerName={account.firstName}
        loyaltyPoints={points}
      />

      <main className="mx-auto max-w-4xl px-4 pt-6 sm:px-6">
        {/* VIP Profile Welcome Banner */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 p-6 sm:p-8 shadow-2xl mb-8">
          <div className="absolute -top-24 -right-24 size-72 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 relative z-10">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <span className={`inline-flex items-center gap-1.5 rounded-full border bg-gradient-to-r ${tier.color} px-3 py-1 text-xs font-semibold uppercase tracking-wider`}>
                  <Sparkles className="size-3.5" />
                  {tier.name}
                </span>
                <span className="text-xs text-slate-400">Customer Portal</span>
              </div>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Welcome back, {account.firstName} {account.lastName}
              </h1>
              <p className="mt-1 text-sm text-slate-400">
                Manage your orders, reservations, and exclusive rewards at <span className="text-amber-400 font-medium">{restaurantName}</span>
              </p>
            </div>

            <Button
              variant="outline"
              size="sm"
              className="self-start sm:self-auto border-slate-700 bg-slate-900/80 text-slate-300 hover:bg-slate-800 hover:text-white"
              onClick={async () => {
                await signOutCustomer()
                router.refresh()
              }}
            >
              <LogOut className="size-4 mr-2 text-rose-400" /> Sign out
            </Button>
          </div>

          {/* Stats Bar */}
          <div className="mt-6 grid grid-cols-3 gap-3 sm:gap-4 border-t border-slate-800/80 pt-6">
            <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-center">
              <div className="flex items-center justify-center gap-1.5 text-amber-400 mb-1">
                <Star className="size-4 fill-amber-400" />
                <span className="text-xs font-semibold uppercase tracking-wider">Loyalty Points</span>
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold text-white font-mono">{points}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Available to redeem</p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-center">
              <div className="flex items-center justify-center gap-1.5 text-emerald-400 mb-1">
                <Receipt className="size-4" />
                <span className="text-xs font-semibold uppercase tracking-wider">Total Visits</span>
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold text-white font-mono">{account.totalVisits}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Completed orders</p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-center">
              <div className="flex items-center justify-center gap-1.5 text-cyan-400 mb-1">
                <User className="size-4" />
                <span className="text-xs font-semibold uppercase tracking-wider">Total Spend</span>
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold text-white font-mono">
                ${Number(account.lifetimeValue || 0).toFixed(0)}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">Lifetime dining</p>
            </div>
          </div>
        </div>

        {/* Quick CTAs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-10">
          <Link
            href={`/order/${slug}`}
            className="group flex items-center justify-between rounded-xl border border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-slate-900 to-slate-900 p-5 shadow-lg transition-all hover:border-amber-500/60 hover:shadow-amber-500/10"
          >
            <div className="flex items-center gap-4">
              <div className="flex size-12 items-center justify-center rounded-xl bg-amber-500 text-slate-950 font-bold shadow-md">
                <Utensils className="size-6" />
              </div>
              <div>
                <h3 className="font-serif text-lg font-bold text-white group-hover:text-amber-400 transition-colors">
                  Order Food Online
                </h3>
                <p className="text-xs text-slate-400">Browse live menu, customize & order instantly</p>
              </div>
            </div>
            <ArrowRight className="size-5 text-amber-400 transition-transform group-hover:translate-x-1" />
          </Link>

          <Link
            href={`/reserve/${slug}`}
            className="group flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900 p-5 shadow-lg transition-all hover:border-slate-700 hover:bg-slate-800/80"
          >
            <div className="flex items-center gap-4">
              <div className="flex size-12 items-center justify-center rounded-xl bg-slate-800 text-amber-400 border border-slate-700">
                <CalendarCheck className="size-6" />
              </div>
              <div>
                <h3 className="font-serif text-lg font-bold text-white group-hover:text-amber-400 transition-colors">
                  Book a Table
                </h3>
                <p className="text-xs text-slate-400">Reserve seating for special occasions or dining</p>
              </div>
            </div>
            <ArrowRight className="size-5 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-white" />
          </Link>
        </div>

        {/* Recent Orders Section */}
        <section className="mb-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif text-xl font-bold text-white flex items-center gap-2">
              <ShoppingBag className="size-5 text-amber-400" />
              Recent Orders
            </h2>
            <Link
              href={`/order/${slug}`}
              className="text-xs font-semibold text-amber-400 hover:text-amber-300 hover:underline flex items-center gap-1"
            >
              Order New Item <ChevronRight className="size-3" />
            </Link>
          </div>

          {orders.length === 0 ? (
            <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-8 text-center">
              <ShoppingBag className="mx-auto size-10 text-slate-600 mb-2" />
              <p className="text-sm font-medium text-slate-300">No orders placed yet</p>
              <p className="text-xs text-slate-500 mt-1">
                Your future dining orders will appear here for easy tracking and re-ordering.
              </p>
              <Link href={`/order/${slug}`} className="mt-4 inline-block">
                <Button className="bg-amber-500 text-slate-950 font-semibold hover:bg-amber-400">
                  Explore Menu
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map((o) => (
                <div
                  key={o.id}
                  className="rounded-xl border border-slate-800 bg-slate-900 p-4 sm:p-5 shadow-sm transition-all hover:border-slate-700"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
                    <div>
                      <span className="font-mono text-sm font-bold text-amber-400">
                        Order #{o.orderNumber}
                      </span>
                      <span className="mx-2 text-slate-600">·</span>
                      <span className="text-xs text-slate-400 capitalize">{o.orderType.replace('_', ' ')}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize border ${
                        o.status === 'completed'
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                          : o.status === 'cancelled'
                          ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                          : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                      }`}>
                        {o.status}
                      </span>
                      <span className="font-mono font-bold text-white text-base">
                        ${Number(o.total).toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <div className="pt-3">
                    <p className="text-sm font-medium text-slate-200">
                      {o.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      {new Date(o.createdAt).toLocaleDateString(undefined, {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Loyalty Rewards Section */}
        <section className="mb-10">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-serif text-xl font-bold text-white flex items-center gap-2">
                <Gift className="size-5 text-amber-400" />
                Loyalty Rewards Catalog
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Redeem your earned loyalty points for free dishes and discounts
              </p>
            </div>
            <div className="rounded-lg bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-300 border border-amber-500/20 font-mono">
              {points} Points Available
            </div>
          </div>

          {rewards.length === 0 ? (
            <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-6 text-center text-slate-400 text-sm">
              No active reward offers available at this time. Check back soon!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {rewards.map((r) => {
                const canAfford = points >= r.pointsCost
                return (
                  <div
                    key={r.id}
                    className={`flex flex-col justify-between rounded-xl border p-4 sm:p-5 transition-all ${
                      canAfford
                        ? 'border-amber-500/30 bg-slate-900 shadow-md hover:border-amber-500/60'
                        : 'border-slate-800/80 bg-slate-900/40 opacity-75'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-semibold text-white text-base flex items-center gap-2">
                          <Gift className="size-4 text-amber-400" />
                          {r.name}
                        </h3>
                        <span className="font-mono text-xs font-bold text-amber-400 bg-amber-500/10 px-2 py-1 rounded border border-amber-500/20 shrink-0">
                          {r.pointsCost} pts
                        </span>
                      </div>
                      {r.description && (
                        <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                          {r.description}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between">
                      <span className="text-[11px] text-slate-400">
                        {canAfford ? 'Eligible for redemption' : `Need ${r.pointsCost - points} more pts`}
                      </span>
                      <Button
                        size="sm"
                        disabled={!canAfford || redeemingId === r.id}
                        onClick={() => handleRedeem(r)}
                        className={
                          canAfford
                            ? 'bg-amber-500 text-slate-950 font-semibold hover:bg-amber-400'
                            : 'bg-slate-800 text-slate-400 border border-slate-700'
                        }
                      >
                        {redeemingId === r.id ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : canAfford ? (
                          'Redeem Reward'
                        ) : (
                          'Locked'
                        )}
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {redeemError && (
            <p className="mt-3 text-sm text-rose-400 bg-rose-500/10 border border-rose-500/20 p-3 rounded-lg">
              {redeemError}
            </p>
          )}

          {/* Redemption History */}
          {myRedemptions.length > 0 && (
            <div className="mt-6 rounded-xl border border-slate-800 bg-slate-900/60 p-4">
              <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
                Redeemed History
              </h4>
              <div className="space-y-2">
                {myRedemptions.map((r) => (
                  <div key={r.id} className="flex items-center justify-between text-xs text-slate-300 pb-2 border-b border-slate-800/60 last:border-0 last:pb-0">
                    <span className="inline-flex items-center gap-2 font-medium text-white">
                      <Check className="size-3.5 text-emerald-400" />
                      {r.rewardName}
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-amber-400">-{r.pointsSpent} pts</span>
                      <span className="capitalize text-slate-400 bg-slate-800 px-2 py-0.5 rounded text-[10px]">
                        {r.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Reservations Section */}
        <section className="mb-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif text-xl font-bold text-white flex items-center gap-2">
              <CalendarCheck className="size-5 text-amber-400" />
              Table Reservations
            </h2>
            <Link
              href={`/reserve/${slug}`}
              className="text-xs font-semibold text-amber-400 hover:text-amber-300 hover:underline flex items-center gap-1"
            >
              Book New Table <ChevronRight className="size-3" />
            </Link>
          </div>

          {reservations.length === 0 ? (
            <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-6 text-center text-slate-400 text-sm">
              No upcoming table bookings.
            </div>
          ) : (
            <div className="space-y-3">
              {reservations.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900 p-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex size-10 items-center justify-center rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
                      <CalendarCheck className="size-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">
                        {new Date(r.reservationDate).toLocaleString(undefined, {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric',
                          hour: 'numeric',
                          minute: '2-digit',
                        })}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Party of <span className="text-white font-medium">{r.partySize} guests</span>
                      </p>
                    </div>
                  </div>

                  <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold capitalize border ${
                    r.status === 'confirmed'
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                      : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                  }`}>
                    {r.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Customer Feedback & Reviews */}
        <section className="mb-10">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-serif text-xl font-bold text-white flex items-center gap-2">
                <Star className="size-5 text-amber-400 fill-amber-400" />
                Customer Feedback & Reviews
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Rate your recent dining experience and leave feedback for our restaurant team
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-6 shadow-xl mb-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault()
                setSubmittingFeedback(true)
                setFeedbackError(null)
                setFeedbackSuccess(null)
                try {
                  const res = await submitCustomerFeedback({
                    restaurantId,
                    rating,
                    comment,
                  })
                  setFeedbackSuccess('Thank you! Your feedback has been sent directly to our restaurant system.')
                  setMyFeedback((prev) => [
                    {
                      id: res.id,
                      rating,
                      comment,
                      status: rating <= 3 ? 'needs_response' : 'new',
                      createdAt: new Date().toISOString(),
                    },
                    ...prev,
                  ])
                  setComment('')
                } catch (err: any) {
                  setFeedbackError(err.message || 'Failed to submit feedback')
                } finally {
                  setSubmittingFeedback(false)
                }
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-300 mb-2">
                  Your Rating
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="p-1.5 transition-transform hover:scale-110 focus:outline-none"
                    >
                      <Star
                        className={`size-7 ${
                          star <= rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-700 hover:text-amber-400/50'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-sm font-bold text-amber-400 font-mono">
                    {rating} / 5 Stars
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-300 mb-1">
                  Comments or Review
                </label>
                <textarea
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share details about the food, service, ambience, or any suggestions..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none"
                />
              </div>

              {feedbackError && (
                <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 p-2.5 rounded-lg">
                  {feedbackError}
                </p>
              )}

              {feedbackSuccess && (
                <p className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 p-2.5 rounded-lg flex items-center gap-1.5">
                  <Check className="size-4" /> {feedbackSuccess}
                </p>
              )}

              <Button
                type="submit"
                disabled={submittingFeedback}
                className="bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 py-2.5 text-xs px-6"
              >
                {submittingFeedback ? <Loader2 className="size-4 animate-spin mr-2" /> : null}
                Submit Review & Feedback
              </Button>
            </form>

            {myFeedback.length > 0 && (
              <div className="mt-8 pt-6 border-t border-slate-800">
                <h4 className="text-xs font-bold uppercase text-slate-400 tracking-wider mb-3">
                  Your Past Submitted Reviews
                </h4>
                <div className="space-y-3">
                  {myFeedback.map((f) => (
                    <div
                      key={f.id}
                      className="p-3.5 rounded-xl border border-slate-800 bg-slate-950/80 space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`size-3.5 ${
                                s <= f.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-700'
                              }`}
                            />
                          ))}
                          <span className="ml-1 text-xs font-bold text-white font-mono">{f.rating}/5</span>
                        </div>
                        <span className="text-[11px] text-slate-500">
                          {new Date(f.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      {f.comment && (
                        <p className="text-xs text-slate-300 leading-relaxed italic">
                          &ldquo;{f.comment}&rdquo;
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Marketing Preferences */}
        <section className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
          <label className="flex items-center gap-3 text-sm text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={optIn}
              onChange={(e) => {
                setOptIn(e.target.checked)
                updateMarketingOptIn(restaurantId, e.target.checked)
              }}
              className="size-4 rounded border-slate-700 bg-slate-900 text-amber-500 focus:ring-amber-500 focus:ring-offset-slate-950"
            />
            <span>Receive exclusive promotional offers, seasonal menus, and VIP discounts</span>
          </label>
        </section>
      </main>
    </div>
  )
}

function AuthPanel({
  slug,
  restaurantId,
  restaurantName,
}: {
  slug: string
  restaurantId: string
  restaurantName: string
}) {
  const router = useRouter()
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-in')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      if (mode === 'sign-up') {
        await signUpCustomer({ restaurantId, firstName, lastName, phone, email, password })
      } else {
        await signInCustomer({ restaurantId, phone, password })
      }
      router.refresh()
    } catch (e: any) {
      setError(e.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="w-full max-w-md">
      <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 p-6 sm:p-8 shadow-2xl">
        <div className="absolute -top-16 -right-16 size-48 rounded-full bg-amber-500/10 blur-2xl pointer-events-none" />

        <div className="text-center mb-6">
          <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500 to-amber-700 shadow-lg shadow-amber-500/20 text-slate-950 font-bold">
            <Utensils className="size-6" />
          </div>
          <span className="text-xs font-semibold text-amber-400 uppercase tracking-widest">
            {restaurantName}
          </span>
          <h1 className="font-serif text-2xl font-bold text-white mt-1">
            {mode === 'sign-in' ? 'Sign In to Customer Portal' : 'Create Customer VIP Account'}
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Earn loyalty points on every order & track reservations easily
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'sign-up' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-200 mb-1">
                  First name
                </label>
                <input
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  required
                  placeholder="John"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-200 mb-1">
                  Last name
                </label>
                <input
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  required
                  placeholder="Doe"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-200 mb-1 flex items-center gap-1">
              <Phone className="size-3 text-amber-400" /> Phone number
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              placeholder="+1234567890"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
          </div>

          {mode === 'sign-up' && (
            <div>
              <label className="block text-xs font-medium text-slate-200 mb-1 flex items-center gap-1">
                <Mail className="size-3 text-amber-400" /> Email (optional)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="john@example.com"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-200 mb-1 flex items-center gap-1">
              <Lock className="size-3 text-amber-400" /> Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              placeholder="••••••••"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
          </div>

          {error && (
            <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 p-2.5 rounded-lg">
              {error}
            </p>
          )}

          <Button
            type="submit"
            className="w-full bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 py-2.5 text-sm"
            disabled={loading}
          >
            {loading ? <Loader2 className="size-4 animate-spin mr-2" /> : null}
            {mode === 'sign-in' ? 'Sign In' : 'Create Account & Start Earning'}
          </Button>
        </form>

        <div className="mt-6 pt-4 border-t border-slate-800 text-center space-y-2">
          <button
            onClick={() => {
              setMode(mode === 'sign-in' ? 'sign-up' : 'sign-in')
              setError(null)
            }}
            className="text-xs font-semibold text-amber-400 hover:text-amber-300 hover:underline"
          >
            {mode === 'sign-in'
              ? "Don't have an account? Sign up here"
              : 'Already have an account? Sign in here'}
          </button>

          <div>
            <Link
              href={`/order/${slug}`}
              className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white transition-colors"
            >
              Continue browsing menu without signing in &rarr;
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
