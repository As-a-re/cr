'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { TrendingUp, DollarSign, Users, Sparkles, BarChart3, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { getDashboardContext } from '@/app/actions/dashboard-context'
import { getDashboardMetrics, getTopDishes } from '@/app/actions/analytics'

type Context = Awaited<ReturnType<typeof getDashboardContext>>
type Metrics = Awaited<ReturnType<typeof getDashboardMetrics>>
type TopDish = Awaited<ReturnType<typeof getTopDishes>>[number]

export default function AnalyticsPage() {
  const [context, setContext] = useState<Context | null>(null)
  const [metrics, setMetrics] = useState<Metrics | null>(null)
  const [topDishes, setTopDishes] = useState<TopDish[]>([])
  const [loading, setLoading] = useState(true)

  const [aiLoading, setAiLoading] = useState(false)
  const [forecastData, setForecastData] = useState<any>(null)

  useEffect(() => {
    getDashboardContext().then(async (ctx) => {
      setContext(ctx)
      if (ctx.restaurant) {
        const [m, dishes] = await Promise.all([getDashboardMetrics(ctx.restaurant.id), getTopDishes(ctx.restaurant.id, 5)])
        setMetrics(m)
        setTopDishes(dishes)
      }
      setLoading(false)
    })
  }, [])

  const handleFetchForecast = async () => {
    setAiLoading(true)
    try {
      const res = await fetch('/api/ai/crm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'demandForecast', payload: { dateRange: 'Next 7 Days' } }),
      })
      const data = await res.json()
      setForecastData(data)
    } catch (e) {
      console.error(e)
    } finally {
      setAiLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-400 gap-2 text-sm">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading analytics…
      </div>
    )
  }

  if (!context?.restaurant) {
    return (
      <Card className="p-10 text-center bg-slate-900/80 border-slate-800/80 rounded-2xl space-y-3">
        <p className="text-sm text-white">You need a restaurant set up first.</p>
        <Link href="/onboarding/setup">
          <Button className="bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 text-xs">Set Up Restaurant</Button>
        </Link>
      </Card>
    )
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-amber-400" /> Analytics
          </h1>
          <p className="text-xs text-slate-400 mt-1">Revenue and order metrics computed from your real transaction history.</p>
        </div>

        <Button
          onClick={handleFetchForecast}
          disabled={aiLoading}
          className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs gap-1.5 shadow-lg shadow-amber-500/20"
        >
          <Sparkles className="w-3.5 h-3.5" />
          {aiLoading ? 'Calculating AI Forecast...' : 'Run AI 7-Day Cover Forecast'}
        </Button>
      </div>

      {/* Real metric cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5 bg-slate-900/80 border-slate-800/80 rounded-2xl">
          <div className="flex justify-between items-center text-slate-400 text-xs font-mono">
            <span>Total Revenue (Paid)</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold font-mono text-white mt-2">${metrics?.totalRevenue ?? '0.00'}</p>
          <p className="text-xs text-emerald-400 font-mono mt-1">{metrics?.revenueGrowth} vs last week</p>
        </Card>

        <Card className="p-5 bg-slate-900/80 border-slate-800/80 rounded-2xl">
          <div className="flex justify-between items-center text-slate-400 text-xs font-mono">
            <span>Average Order Value</span>
            <Users className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-bold font-mono text-white mt-2">${metrics?.avgOrderValue ?? '0.00'}</p>
        </Card>

        <Card className="p-5 bg-slate-900/80 border-slate-800/80 rounded-2xl">
          <div className="flex justify-between items-center text-slate-400 text-xs font-mono">
            <span>Customer Retention</span>
            <BarChart3 className="w-4 h-4 text-sky-400" />
          </div>
          <p className="text-2xl font-bold font-mono text-white mt-2">{metrics?.customerRetention ?? '0%'}</p>
          <p className="text-xs text-slate-400 font-mono mt-1">Guests with 2+ visits</p>
        </Card>

        <Card className="p-5 bg-slate-900/80 border-slate-800/80 rounded-2xl">
          <div className="flex justify-between items-center text-slate-400 text-xs font-mono">
            <span>Reservations Today</span>
            <TrendingUp className="w-4 h-4 text-purple-400" />
          </div>
          <p className="text-2xl font-bold font-mono text-white mt-2">{metrics?.todayReservations ?? 0}</p>
          <p className="text-xs text-slate-400 font-mono mt-1">{metrics?.totalReservations ?? 0} total on record</p>
        </Card>
      </div>

      {/* Top dishes */}
      <Card className="p-6 bg-slate-900/90 border-slate-800 rounded-2xl space-y-4">
        <h3 className="font-serif font-bold text-base text-white">Best-Selling Dishes</h3>
        {topDishes.length === 0 ? (
          <p className="text-xs text-slate-400 py-4 text-center">No paid orders yet — sell a few dishes to see this fill in.</p>
        ) : (
          <div className="space-y-2">
            {topDishes.map((d) => (
              <div key={d.menuItemId} className="flex justify-between items-center p-3 bg-slate-950 border border-slate-800 rounded-xl text-xs">
                <div>
                  <span className="font-bold text-white">{d.name}</span>
                  <span className="text-slate-400 ml-2">{d.category}</span>
                </div>
                <div className="text-right font-mono">
                  <span className="text-amber-400 font-bold">{d.unitsSold} sold</span>
                  <span className="text-slate-400 ml-3">${parseFloat(d.revenue).toFixed(2)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* AI Forecast Output */}
      {forecastData && (
        <Card className="p-6 bg-slate-900/90 border-amber-500/30 rounded-2xl space-y-4 shadow-2xl">
          <h3 className="font-serif font-bold text-base text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400" /> AI 7-Day Predicted Diner Covers & Revenue
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {forecastData.predictedCovers?.map((d: any, idx: number) => (
              <div key={idx} className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-1 text-xs">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-white">{d.day}</span>
                  <span className="text-xs font-mono text-slate-400">{d.weather}</span>
                </div>
                <p className="font-mono font-bold text-amber-400 text-sm">{d.covers} Covers Expected</p>
                <p className="text-slate-400 font-mono font-bold">${d.projectedRevenue?.toFixed(2)} Est. Revenue</p>
              </div>
            ))}
          </div>

          <p className="text-xs text-slate-300 italic pt-2 border-t border-slate-800">"{forecastData.staffingRecommendation}"</p>
        </Card>
      )}
    </div>
  )
}
