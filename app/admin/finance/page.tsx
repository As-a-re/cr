'use client'

import React, { useEffect, useState } from 'react'
import { DollarSign, TrendingUp, Percent, Gift, Package, AlertTriangle, Loader2 } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { MiniBarChart } from '@/components/mini-bar-chart'
import { getFinancialOverview } from '@/app/actions/finance'
import { getRevenueTrend } from '@/app/actions/analytics'
import { getDashboardContext } from '@/app/actions/dashboard-context'

type Overview = Awaited<ReturnType<typeof getFinancialOverview>>
type Trend = Awaited<ReturnType<typeof getRevenueTrend>>

const PERIODS = [
  { label: '7 days', days: 7 },
  { label: '30 days', days: 30 },
  { label: '90 days', days: 90 },
]

export default function FinancePage() {
  const [overview, setOverview] = useState<Overview | null>(null)
  const [trend, setTrend] = useState<Trend>([])
  const [loading, setLoading] = useState(true)
  const [days, setDays] = useState(30)

  useEffect(() => {
    setLoading(true)
    getDashboardContext().then(async (ctx) => {
      const [ov, tr] = await Promise.all([
        getFinancialOverview(days),
        ctx.restaurant ? getRevenueTrend(ctx.restaurant.id, days) : Promise.resolve([]),
      ])
      setOverview(ov)
      setTrend(tr)
      setLoading(false)
    })
  }, [days])

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
            <DollarSign className="w-6 h-6 text-amber-400" /> Financial Overview
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Revenue, discounts, and tax computed from your paid orders — no estimates.
          </p>
        </div>
        <div className="flex gap-1.5">
          {PERIODS.map((p) => (
            <button
              key={p.days}
              onClick={() => setDays(p.days)}
              className={`text-xs px-3 py-1.5 rounded-lg border font-medium ${
                days === p.days
                  ? 'bg-amber-500 border-amber-500 text-slate-950'
                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {loading || !overview ? (
        <div className="flex items-center justify-center py-20 text-slate-400 gap-2 text-sm">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading…
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="p-5 bg-slate-900/80 border-slate-800/80 rounded-2xl">
              <div className="flex justify-between items-center text-slate-400 text-xs font-mono">
                <span>Net Revenue</span>
                <TrendingUp className="w-4 h-4 text-emerald-400" />
              </div>
              <p className="text-2xl font-bold font-mono text-white mt-2">${overview.netRevenue.toFixed(2)}</p>
              <p className="text-xs text-slate-500 font-mono mt-1">{overview.orderCount} paid orders</p>
            </Card>

            <Card className="p-5 bg-slate-900/80 border-slate-800/80 rounded-2xl">
              <div className="flex justify-between items-center text-slate-400 text-xs font-mono">
                <span>Avg Order Value</span>
                <DollarSign className="w-4 h-4 text-amber-400" />
              </div>
              <p className="text-2xl font-bold font-mono text-white mt-2">${overview.avgOrderValue.toFixed(2)}</p>
            </Card>

            <Card className="p-5 bg-slate-900/80 border-slate-800/80 rounded-2xl">
              <div className="flex justify-between items-center text-slate-400 text-xs font-mono">
                <span>Promo Discounts Given</span>
                <Percent className="w-4 h-4 text-sky-400" />
              </div>
              <p className="text-2xl font-bold font-mono text-white mt-2">${overview.totalDiscounts.toFixed(2)}</p>
            </Card>

            <Card className="p-5 bg-slate-900/80 border-slate-800/80 rounded-2xl">
              <div className="flex justify-between items-center text-slate-400 text-xs font-mono">
                <span>Gift Cards Redeemed</span>
                <Gift className="w-4 h-4 text-purple-400" />
              </div>
              <p className="text-2xl font-bold font-mono text-white mt-2">${overview.totalGiftCardRedeemed.toFixed(2)}</p>
            </Card>
          </div>

          <Card className="p-6 bg-slate-900/90 border-slate-800 rounded-2xl space-y-4">
            <h3 className="font-serif font-bold text-base text-white">Revenue Trend</h3>
            <MiniBarChart data={trend} />
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="p-6 bg-slate-900/90 border-slate-800 rounded-2xl space-y-3">
              <h3 className="font-serif font-bold text-sm text-white">Revenue by Channel</h3>
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Staff / POS</span>
                  <span className="font-mono text-white font-bold">${overview.revenueBySource.staff.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Online / Portal</span>
                  <span className="font-mono text-white font-bold">${overview.revenueBySource.portal.toFixed(2)}</span>
                </div>
              </div>
              {overview.revenueByOrderType.length > 0 && (
                <div className="pt-3 border-t border-slate-800 space-y-2">
                  {overview.revenueByOrderType.map((t) => (
                    <div key={t.type} className="flex justify-between text-xs">
                      <span className="text-slate-400 capitalize">{t.type.replace('_', ' ')}</span>
                      <span className="font-mono text-white">${t.revenue.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="p-6 bg-slate-900/90 border-slate-800 rounded-2xl space-y-3">
              <h3 className="font-serif font-bold text-sm text-white flex items-center gap-2">
                <Package className="w-4 h-4 text-amber-400" /> Inventory Value
              </h3>
              <p className="text-2xl font-bold font-mono text-white">${overview.inventoryValue.toFixed(2)}</p>
              <p className="text-xs text-slate-500">Current stock on hand, valued at cost.</p>
              {overview.lowStockCount > 0 && (
                <div className="flex items-center gap-1.5 text-xs text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-lg px-2.5 py-2">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  {overview.lowStockCount} item{overview.lowStockCount > 1 ? 's' : ''} at or below reorder level
                </div>
              )}
            </Card>
          </div>

          <p className="text-xs text-slate-600 italic">
            Food cost % and labor cost % aren't shown here — they'd need recipe/ingredient costing and staff wage data
            this system doesn't collect yet, and a made-up number would be worse than none.
          </p>
        </>
      )}
    </div>
  )
}
