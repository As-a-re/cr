'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { Building2, Loader2, TrendingUp, ArrowRight } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { getConsolidatedOverview } from '@/app/actions/multi-location'
import { setActiveRestaurant } from '@/app/actions/restaurant-switcher'
import { useRouter } from 'next/navigation'

type Overview = Awaited<ReturnType<typeof getConsolidatedOverview>>

export default function LocationsOverviewPage() {
  const router = useRouter()
  const [overview, setOverview] = useState<Overview | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getConsolidatedOverview(30)
      .then(setOverview)
      .finally(() => setLoading(false))
  }, [])

  const handleOpenLocation = async (id: string) => {
    await setActiveRestaurant(id)
    router.push('/admin')
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div>
        <h1 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
          <Building2 className="w-6 h-6 text-amber-400" /> All Locations
        </h1>
        <p className="text-xs text-slate-400 mt-1">Consolidated revenue and orders across every restaurant on your account (last 30 days).</p>
      </div>

      {loading || !overview ? (
        <div className="flex items-center justify-center py-20 text-slate-400 gap-2 text-sm">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading…
        </div>
      ) : overview.restaurants.length <= 1 ? (
        <Card className="p-10 text-center bg-slate-900/80 border-slate-800/80 rounded-2xl space-y-2">
          <p className="text-sm text-white">You only have one restaurant on this account.</p>
          <p className="text-xs text-slate-400">This view fills in with a comparison once you add another location.</p>
          <Link href="/admin/restaurants/new" className="text-xs text-amber-400 underline inline-block mt-2">
            Add another location
          </Link>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Card className="p-5 bg-slate-900/80 border-slate-800/80 rounded-2xl">
              <div className="flex justify-between items-center text-slate-400 text-xs font-mono">
                <span>Combined Revenue (30d)</span>
                <TrendingUp className="w-4 h-4 text-emerald-400" />
              </div>
              <p className="text-2xl font-bold font-mono text-white mt-2">${overview.totalRevenue.toFixed(2)}</p>
            </Card>
            <Card className="p-5 bg-slate-900/80 border-slate-800/80 rounded-2xl">
              <div className="flex justify-between items-center text-slate-400 text-xs font-mono">
                <span>Combined Orders (30d)</span>
                <Building2 className="w-4 h-4 text-amber-400" />
              </div>
              <p className="text-2xl font-bold font-mono text-white mt-2">{overview.totalOrders}</p>
            </Card>
          </div>

          <div className="space-y-3">
            {overview.restaurants.map((r) => (
              <Card key={r.id} className="p-5 bg-slate-900/90 border-slate-800 rounded-2xl flex items-center justify-between gap-4">
                <div>
                  <p className="font-bold text-white text-sm">{r.name}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{r.customerCount} customers on file</p>
                </div>
                <div className="flex items-center gap-6">
                  <div className="text-right">
                    <p className="font-mono text-white font-bold">${r.revenue.toFixed(2)}</p>
                    <p className="text-xs text-slate-500">{r.orderCount} orders · ${r.avgOrderValue.toFixed(2)} AOV</p>
                  </div>
                  <button
                    onClick={() => handleOpenLocation(r.id)}
                    className="text-xs text-amber-400 hover:text-amber-300 inline-flex items-center gap-1 font-medium"
                  >
                    Open <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
