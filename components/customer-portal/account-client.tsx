'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Loader2, User, Star, Receipt, CalendarCheck, LogOut, Gift, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  signInCustomer,
  signUpCustomer,
  signOutCustomer,
  updateMarketingOptIn,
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

export function AccountClient({
  slug,
  restaurantId,
  restaurantName,
  account,
  orders,
  reservations,
  rewards,
  redemptions,
}: {
  slug: string
  restaurantId: string
  restaurantName: string
  account: Account | null
  orders: OrderSummary[]
  reservations: ReservationSummary[]
  rewards: Reward[]
  redemptions: Redemption[]
}) {
  const router = useRouter()
  const [redeemingId, setRedeemingId] = useState<string | null>(null)
  const [redeemError, setRedeemError] = useState<string | null>(null)
  const [points, setPoints] = useState(account?.loyaltyPoints ?? 0)
  const [myRedemptions, setMyRedemptions] = useState(redemptions)

  if (!account) {
    return <AuthPanel slug={slug} restaurantId={restaurantId} restaurantName={restaurantName} />
  }

  const handleRedeem = async (reward: Reward) => {
    setRedeemingId(reward.id)
    setRedeemError(null)
    try {
      const result = await redeemReward(restaurantId, reward.id)
      setPoints(result.remainingPoints)
      setMyRedemptions((prev) => [
        { id: result.id, rewardName: reward.name, pointsSpent: reward.pointsCost, status: 'redeemed', createdAt: new Date().toISOString() },
        ...prev,
      ])
    } catch (e: any) {
      setRedeemError(e.message || 'Could not redeem this reward')
    } finally {
      setRedeemingId(null)
    }
  }

  return (
    <div className="min-h-screen bg-background px-4 py-8">
      <div className="mx-auto max-w-xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{restaurantName}</p>
            <h1 className="text-xl font-semibold text-foreground">
              Hi, {account.firstName}
            </h1>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              await signOutCustomer()
              router.refresh()
            }}
          >
            <LogOut className="size-4" /> Sign out
          </Button>
        </div>

        <div className="mb-6 grid grid-cols-3 gap-3">
          <Card className="p-3 text-center">
            <Star className="mx-auto size-4 text-primary" />
            <p className="mt-1 text-lg font-semibold text-foreground">{points}</p>
            <p className="text-xs text-muted-foreground">Points</p>
          </Card>
          <Card className="p-3 text-center">
            <Receipt className="mx-auto size-4 text-primary" />
            <p className="mt-1 text-lg font-semibold text-foreground">{account.totalVisits}</p>
            <p className="text-xs text-muted-foreground">Visits</p>
          </Card>
          <Card className="p-3 text-center">
            <User className="mx-auto size-4 text-primary" />
            <p className="mt-1 text-lg font-semibold text-foreground">${Number(account.lifetimeValue).toFixed(0)}</p>
            <p className="text-xs text-muted-foreground">Lifetime spend</p>
          </Card>
        </div>

        <div className="mb-6 flex gap-2">
          <Link href={`/order/${slug}`} className="flex-1">
            <Button className="w-full" variant="outline">Order again</Button>
          </Link>
          <Link href={`/reserve/${slug}`} className="flex-1">
            <Button className="w-full" variant="outline">Book a table</Button>
          </Link>
        </div>

        <section className="mb-6">
          <h2 className="mb-2 text-sm font-semibold text-foreground">Recent orders</h2>
          {orders.length === 0 ? (
            <p className="text-sm text-muted-foreground">No orders yet.</p>
          ) : (
            <div className="space-y-2">
              {orders.map((o) => (
                <Card key={o.id} className="p-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-foreground">Order #{o.orderNumber}</span>
                    <span className="capitalize text-muted-foreground">{o.status}</span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {o.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {new Date(o.createdAt).toLocaleString()} · ${Number(o.total).toFixed(2)}
                  </p>
                </Card>
              ))}
            </div>
          )}
        </section>

        <section className="mb-6">
          <h2 className="mb-2 text-sm font-semibold text-foreground">Rewards</h2>
          {rewards.length === 0 ? (
            <p className="text-sm text-muted-foreground">No rewards available right now.</p>
          ) : (
            <div className="space-y-2">
              {rewards.map((r) => (
                <Card key={r.id} className="flex items-center justify-between gap-3 p-3">
                  <div className="min-w-0">
                    <p className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground">
                      <Gift className="size-3.5 text-primary" /> {r.name}
                    </p>
                    {r.description && <p className="mt-0.5 text-xs text-muted-foreground">{r.description}</p>}
                    <p className="mt-0.5 text-xs text-muted-foreground">{r.pointsCost} points</p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={points < r.pointsCost || redeemingId === r.id}
                    onClick={() => handleRedeem(r)}
                  >
                    {redeemingId === r.id ? <Loader2 className="size-4 animate-spin" /> : 'Redeem'}
                  </Button>
                </Card>
              ))}
              {redeemError && <p className="text-sm text-destructive">{redeemError}</p>}
            </div>
          )}
          {myRedemptions.length > 0 && (
            <div className="mt-3 space-y-1.5">
              {myRedemptions.map((r) => (
                <div key={r.id} className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="size-3 text-primary" /> {r.rewardName}
                  </span>
                  <span className="capitalize">{r.status}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="mb-6">
          <h2 className="mb-2 text-sm font-semibold text-foreground">Reservations</h2>
          {reservations.length === 0 ? (
            <p className="text-sm text-muted-foreground">No reservations yet.</p>
          ) : (
            <div className="space-y-2">
              {reservations.map((r) => (
                <Card key={r.id} className="flex items-center justify-between p-3">
                  <span className="inline-flex items-center gap-2 text-sm text-foreground">
                    <CalendarCheck className="size-4 text-primary" />
                    {new Date(r.reservationDate).toLocaleString()} · party of {r.partySize}
                  </span>
                  <span className="text-xs capitalize text-muted-foreground">{r.status}</span>
                </Card>
              ))}
            </div>
          )}
        </section>

        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            defaultChecked={account.marketingOptIn}
            onChange={(e) => updateMarketingOptIn(restaurantId, e.target.checked)}
          />
          Send me offers and promotions
        </label>
      </div>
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
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <Card className="w-full max-w-sm p-6">
        <p className="text-sm text-muted-foreground">{restaurantName}</p>
        <h1 className="mb-4 text-lg font-semibold text-foreground">
          {mode === 'sign-in' ? 'Sign in to your account' : 'Create your account'}
        </h1>
        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'sign-up' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="firstName">First name</Label>
                <Input id="firstName" value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
              </div>
              <div>
                <Label htmlFor="lastName">Last name</Label>
                <Input id="lastName" value={lastName} onChange={(e) => setLastName(e.target.value)} required />
              </div>
            </div>
          )}
          <div>
            <Label htmlFor="phone">Phone</Label>
            <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} required />
          </div>
          {mode === 'sign-up' && (
            <div>
              <Label htmlFor="email">Email (optional)</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
          )}
          <div>
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? <Loader2 className="size-4 animate-spin" /> : null}
            {mode === 'sign-in' ? 'Sign in' : 'Create account'}
          </Button>
        </form>

        <button
          onClick={() => setMode(mode === 'sign-in' ? 'sign-up' : 'sign-in')}
          className="mt-4 w-full text-center text-sm text-primary underline"
        >
          {mode === 'sign-in' ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
        </button>

        <Link href={`/order/${slug}`} className="mt-3 block text-center text-xs text-muted-foreground underline">
          Continue browsing the menu
        </Link>
      </Card>
    </div>
  )
}
