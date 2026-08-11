'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { Award, Loader2, Info } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { getDashboardContext } from '@/app/actions/dashboard-context'
import { getStaffPerformance } from '@/app/actions/orders'

type PerfRow = Awaited<ReturnType<typeof getStaffPerformance>>[number]

export default function StaffPerformancePage() {
  const [restaurantId, setRestaurantId] = useState<string | null>(null)
  const [performance, setPerformance] = useState<PerfRow[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getDashboardContext().then(async (ctx) => {
      setRestaurantId(ctx.restaurant?.id ?? null)
      if (ctx.restaurant) {
        setPerformance(await getStaffPerformance(ctx.restaurant.id))
      }
      setLoading(false)
    })
  }, [])

  if (!loading && !restaurantId) {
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
      <div>
        <h1 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
          <Award className="w-6 h-6 text-amber-400" /> Staff Sales Performance
        </h1>
        <p className="text-xs text-slate-400 mt-1">Net sales and average check, computed from real paid orders each team member rang in.</p>
      </div>

      <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-xl flex items-start gap-3 text-xs text-blue-200">
        <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
        <p>Tip percentage and table turn time aren't tracked yet — that would need timestamps and a tip field on orders.</p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-400 gap-2 text-sm">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading performance…
        </div>
      ) : performance.length === 0 ? (
        <Card className="p-10 text-center bg-slate-900/80 border-slate-800/80 rounded-2xl">
          <p className="text-sm text-white">No paid orders yet.</p>
          <p className="text-xs text-slate-400 mt-2">Performance data appears once orders are rung in and paid via the POS.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {performance.map((st) => (
            <Card key={st.staffId} className="p-5 bg-slate-900/90 border-slate-800 rounded-2xl space-y-4">
              <h3 className="font-serif font-bold text-base text-white">{st.name}</h3>
              <div className="space-y-2 text-xs font-mono">
                <div className="flex justify-between">
                  <span className="text-slate-400">Net Sales:</span>
                  <span className="text-white font-bold">${st.netSales.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Orders Rung In:</span>
                  <span className="text-slate-300">{st.orderCount}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Average Check:</span>
                  <span className="text-amber-300 font-bold">${st.avgCheck.toFixed(2)}</span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
