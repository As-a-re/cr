'use client'

import React, { useEffect, useState } from 'react'
import { ChefHat, Clock, AlertTriangle, Loader2, TrendingDown, TrendingUp } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { getKitchenPrepStats, getActiveKitchenDelays } from '@/app/actions/kitchen-intelligence'

type PrepStats = Awaited<ReturnType<typeof getKitchenPrepStats>>
type Delays = Awaited<ReturnType<typeof getActiveKitchenDelays>>

export default function KitchenIntelligencePage() {
  const [stats, setStats] = useState<PrepStats | null>(null)
  const [delays, setDelays] = useState<Delays>([])
  const [loading, setLoading] = useState(true)

  const load = () => {
    Promise.all([getKitchenPrepStats(14), getActiveKitchenDelays()]).then(([s, d]) => {
      setStats(s)
      setDelays(d)
      setLoading(false)
    })
  }

  useEffect(() => {
    load()
    const interval = setInterval(load, 60000) // live delays refresh every minute
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div>
        <h1 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
          <ChefHat className="w-6 h-6 text-amber-400" /> Kitchen Intelligence
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Real prep-time data from the kitchen display — actual duration vs. each dish's menu estimate.
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-400 gap-2 text-sm">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading…
        </div>
      ) : (
        <>
          {delays.length > 0 && (
            <Card className="p-5 bg-red-500/5 border-red-500/30 rounded-2xl space-y-3">
              <h3 className="font-serif font-bold text-sm text-red-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" /> Running Behind Right Now
              </h3>
              <div className="space-y-2">
                {delays.map((d) => (
                  <div key={d.orderItemId} className="flex items-center justify-between text-xs bg-slate-950 border border-red-500/20 rounded-lg px-3 py-2">
                    <span className="text-white font-medium">
                      #{d.orderNumber} — {d.dishName}
                    </span>
                    <span className="font-mono text-red-300">
                      {d.elapsedMinutes}m elapsed (est. {d.estimatedMinutes}m)
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {!stats || stats.dishes.length === 0 ? (
            <Card className="p-10 text-center bg-slate-900/80 border-slate-800/80 rounded-2xl space-y-2">
              <Clock className="w-8 h-8 text-slate-600 mx-auto" />
              <p className="text-sm text-white">No completed prep cycles yet.</p>
              <p className="text-xs text-slate-400">
                This fills in automatically as your kitchen marks items preparing → ready on the KDS.
              </p>
            </Card>
          ) : (
            <>
              <Card className="p-5 bg-slate-900/80 border-slate-800/80 rounded-2xl">
                <div className="flex justify-between items-center text-slate-400 text-xs font-mono">
                  <span>Average Prep Time (last 14 days)</span>
                  <Clock className="w-4 h-4 text-amber-400" />
                </div>
                <p className="text-2xl font-bold font-mono text-white mt-2">{stats.avgTicketMinutes} min</p>
              </Card>

              <Card className="p-6 bg-slate-900/90 border-slate-800 rounded-2xl space-y-3">
                <h3 className="font-serif font-bold text-base text-white">Prep Time by Dish</h3>
                <p className="text-xs text-slate-500 -mt-2">Sorted worst-first — dishes consistently running over their menu estimate.</p>
                <div className="space-y-2">
                  {stats.dishes.map((d) => (
                    <div key={d.menuItemId} className="flex items-center justify-between p-3 bg-slate-950 border border-slate-800 rounded-xl text-xs">
                      <div>
                        <span className="font-bold text-white">{d.name}</span>
                        <span className="text-slate-500 ml-2">{d.category}</span>
                        <span className="text-slate-600 ml-2">({d.sampleSize} sample{d.sampleSize === 1 ? '' : 's'})</span>
                      </div>
                      <div className="text-right font-mono flex items-center gap-2">
                        <span className="text-white">{d.avgActualPrepMinutes}m actual</span>
                        {d.estimatedPrepMinutes !== null && <span className="text-slate-500">vs {d.estimatedPrepMinutes}m est.</span>}
                        {d.overUnderPercent !== null && (
                          <span
                            className={`inline-flex items-center gap-0.5 font-bold ${
                              d.overUnderPercent > 15
                                ? 'text-red-400'
                                : d.overUnderPercent < -10
                                  ? 'text-emerald-400'
                                  : 'text-slate-400'
                            }`}
                          >
                            {d.overUnderPercent > 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                            {Math.abs(d.overUnderPercent)}%
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </>
          )}
        </>
      )}
    </div>
  )
}
