'use client'

import React, { useEffect, useState } from 'react'
import { Award, Users, Star, Loader2, Gift, Plus, Trash2, X, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getCustomers } from '@/app/actions/customers'
import {
  getRewards,
  createReward,
  toggleRewardActive,
  deleteReward,
  getRedemptions,
  updateRedemptionStatus,
} from '@/app/actions/loyalty'

type Customer = Awaited<ReturnType<typeof getCustomers>>[number]
type Reward = Awaited<ReturnType<typeof getRewards>>[number]
type Redemption = Awaited<ReturnType<typeof getRedemptions>>[number]

const TIERS = [
  { name: 'Silver', minSpend: 0, maxSpend: 499, perks: 'Standard booking priority' },
  { name: 'Gold', minSpend: 500, maxSpend: 1999, perks: 'Priority waitlist placement' },
  { name: 'Platinum VIP', minSpend: 2000, maxSpend: Infinity, perks: 'Guaranteed booking, concierge line' },
]

function tierFor(lifetimeValue: number) {
  return TIERS.find((t) => lifetimeValue >= t.minSpend && lifetimeValue <= t.maxSpend) || TIERS[0]
}

export default function LoyaltyProgramPage() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(true)
  const [rewards, setRewards] = useState<Reward[]>([])
  const [redemptions, setRedemptions] = useState<Redemption[]>([])
  const [showNewReward, setShowNewReward] = useState(false)
  const [rewardName, setRewardName] = useState('')
  const [rewardDescription, setRewardDescription] = useState('')
  const [rewardPoints, setRewardPoints] = useState('100')
  const [saving, setSaving] = useState(false)

  const loadRewardsAndRedemptions = () => {
    getRewards().then(setRewards)
    getRedemptions().then(setRedemptions)
  }

  useEffect(() => {
    getCustomers()
      .then(setCustomers)
      .finally(() => setLoading(false))
    loadRewardsAndRedemptions()
  }, [])

  const handleCreateReward = async () => {
    if (!rewardName.trim() || !rewardPoints) return
    setSaving(true)
    try {
      await createReward({
        name: rewardName.trim(),
        description: rewardDescription.trim() || undefined,
        pointsCost: Number(rewardPoints),
      })
      setRewardName('')
      setRewardDescription('')
      setRewardPoints('100')
      setShowNewReward(false)
      loadRewardsAndRedemptions()
    } finally {
      setSaving(false)
    }
  }

  const tierCounts = TIERS.map((tier) => ({
    ...tier,
    count: customers.filter((c) => tierFor(parseFloat(c.lifetimeValue || '0')).name === tier.name).length,
  }))

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div>
        <h1 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
          <Award className="w-6 h-6 text-amber-400" /> VIP Tiers & Loyalty
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Tier assignment computed live from each customer's real lifetime spend.
        </p>
      </div>

      <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-xl flex items-start gap-3 text-xs text-blue-200">
        <Award className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
        <p>
          Tiers below are computed live from lifetime spend. Points are earned automatically on every online order
          ($1 spent ≈ 1 point) and spent on the rewards catalog below.
        </p>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-serif font-bold text-white flex items-center gap-2">
            <Gift className="w-4 h-4 text-amber-400" /> Rewards Catalog
          </h2>
          <Button size="sm" onClick={() => setShowNewReward((s) => !s)} className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs gap-1.5">
            {showNewReward ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            {showNewReward ? 'Cancel' : 'New Reward'}
          </Button>
        </div>

        {showNewReward && (
          <Card className="p-4 bg-slate-900/90 border-slate-800 rounded-xl space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <Label htmlFor="rewardName">Reward name</Label>
                <Input id="rewardName" value={rewardName} onChange={(e) => setRewardName(e.target.value)} placeholder="Free dessert" />
              </div>
              <div>
                <Label htmlFor="rewardPoints">Points cost</Label>
                <Input id="rewardPoints" type="number" min={1} value={rewardPoints} onChange={(e) => setRewardPoints(e.target.value)} />
              </div>
            </div>
            <div>
              <Label htmlFor="rewardDescription">Description (optional)</Label>
              <Input id="rewardDescription" value={rewardDescription} onChange={(e) => setRewardDescription(e.target.value)} />
            </div>
            <Button onClick={handleCreateReward} disabled={saving} size="sm" className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs">
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Save reward'}
            </Button>
          </Card>
        )}

        {rewards.length === 0 ? (
          <p className="text-sm text-slate-500">No rewards yet — add one so customers have something to redeem points for.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {rewards.map((r) => (
              <Card key={r.id} className="p-4 bg-slate-900/90 border-slate-800 rounded-xl space-y-2">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-semibold text-sm text-white">{r.name}</p>
                    {r.description && <p className="text-xs text-slate-400 mt-0.5">{r.description}</p>}
                  </div>
                  <button
                    onClick={async () => {
                      await deleteReward(r.id)
                      loadRewardsAndRedemptions()
                    }}
                    className="text-slate-500 hover:text-red-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-amber-400">{r.pointsCost} pts</span>
                  <button
                    onClick={async () => {
                      await toggleRewardActive(r.id, !r.isActive)
                      loadRewardsAndRedemptions()
                    }}
                    className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      r.isActive ? 'bg-emerald-500/15 text-emerald-400' : 'bg-slate-800 text-slate-500'
                    }`}
                  >
                    {r.isActive ? 'Active' : 'Hidden'}
                  </button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {redemptions.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-base font-serif font-bold text-white flex items-center gap-2">
            <Star className="w-4 h-4 text-amber-400" /> Recent Redemptions
          </h2>
          <Card className="p-4 bg-slate-900/80 border-slate-800 rounded-2xl divide-y divide-slate-800">
            {redemptions.map((r) => (
              <div key={r.id} className="flex items-center justify-between py-2.5 text-xs first:pt-0 last:pb-0">
                <div>
                  <p className="text-slate-200 font-medium">
                    {r.customerName} — {r.rewardName}
                  </p>
                  <p className="text-slate-500 mt-0.5">
                    {r.pointsSpent} pts · {new Date(r.createdAt).toLocaleString()}
                  </p>
                </div>
                {r.status === 'redeemed' ? (
                  <div className="flex gap-1.5">
                    <button
                      onClick={async () => {
                        await updateRedemptionStatus(r.id, 'fulfilled')
                        loadRewardsAndRedemptions()
                      }}
                      className="p-1.5 rounded-md bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25"
                      title="Mark fulfilled"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={async () => {
                        await updateRedemptionStatus(r.id, 'cancelled')
                        loadRewardsAndRedemptions()
                      }}
                      className="p-1.5 rounded-md bg-red-500/15 text-red-400 hover:bg-red-500/25"
                      title="Cancel & refund points"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      r.status === 'fulfilled' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-slate-800 text-slate-500'
                    }`}
                  >
                    {r.status}
                  </span>
                )}
              </div>
            ))}
          </Card>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-400 gap-2 text-sm">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading customers…
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="p-5 bg-slate-900/80 border-slate-800 rounded-2xl">
              <p className="text-xs text-slate-400 font-medium flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-amber-400" /> Total Members
              </p>
              <h3 className="text-2xl font-bold font-mono text-white mt-1">{customers.length}</h3>
            </Card>
            {tierCounts
              .filter((t) => t.name !== 'Silver')
              .map((t) => (
                <Card key={t.name} className="p-5 bg-slate-900/80 border-slate-800 rounded-2xl">
                  <p className="text-xs text-slate-400 font-medium">{t.name} Members</p>
                  <h3 className="text-2xl font-bold font-mono text-amber-400 mt-1">{t.count}</h3>
                </Card>
              ))}
          </div>

          <div className="space-y-3">
            <h2 className="text-base font-serif font-bold text-white flex items-center gap-2">
              <Star className="w-4 h-4 text-amber-400" /> Membership Tiers
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {tierCounts.map((t) => (
                <Card key={t.name} className="p-5 bg-slate-900/90 border-slate-800/90 rounded-2xl space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="font-serif font-bold text-lg text-white">{t.name}</span>
                    <span className="text-xs font-mono font-bold bg-amber-500/10 text-amber-300 border border-amber-500/20 px-2.5 py-1 rounded-full">
                      {t.count} Members
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 font-mono">
                    Lifetime spend: ${t.minSpend.toLocaleString()}
                    {t.maxSpend === Infinity ? '+' : ` – $${t.maxSpend.toLocaleString()}`}
                  </p>
                  <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-xs space-y-1">
                    <p className="text-xs uppercase text-slate-400 font-semibold">Tier Benefit</p>
                    <p className="text-slate-200 font-medium">{t.perks}</p>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
