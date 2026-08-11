'use client'

import React, { useEffect, useState } from 'react'
import { Layers, Users, CheckCircle2, Loader2 } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { getCustomers } from '@/app/actions/customers'

type Customer = Awaited<ReturnType<typeof getCustomers>>[number]

interface Segment {
  id: string
  name: string
  description: string
  matches: (c: Customer) => boolean
}

const SEGMENTS: Segment[] = [
  {
    id: 'vip',
    name: 'VIP / High Lifetime Value',
    description: 'Lifetime spend of $500 or more.',
    matches: (c) => parseFloat(c.lifetimeValue || '0') >= 500,
  },
  {
    id: 'regular',
    name: 'Regulars',
    description: 'Lifetime spend between $100 and $499.',
    matches: (c) => {
      const v = parseFloat(c.lifetimeValue || '0')
      return v >= 100 && v < 500
    },
  },
  {
    id: 'at-risk',
    name: 'Lapsed / At-Risk',
    description: "Marked status 'At-Risk', or no recorded visit in 45+ days.",
    matches: (c) => {
      if (c.status === 'At-Risk') return true
      if (!c.lastVisit) return false
      const days = (Date.now() - new Date(c.lastVisit).getTime()) / (1000 * 60 * 60 * 24)
      return days > 45
    },
  },
  {
    id: 'new',
    name: 'New / First-Time Guests',
    description: '1 or fewer recorded visits.',
    matches: (c) => (c.totalVisits ?? 0) <= 1,
  },
]

export default function SegmentationPage() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(true)
  const [activeSegmentId, setActiveSegmentId] = useState(SEGMENTS[0].id)

  useEffect(() => {
    getCustomers()
      .then(setCustomers)
      .finally(() => setLoading(false))
  }, [])

  const activeSegment = SEGMENTS.find((s) => s.id === activeSegmentId)!
  const matchingCustomers = customers.filter(activeSegment.matches)

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div>
        <h1 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
          <Layers className="w-6 h-6 text-amber-400" /> Customer Segmentation
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Segments computed live from your customer directory — lifetime value, visit count, and status.
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-400 gap-2 text-sm">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading customers…
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {SEGMENTS.map((seg) => {
              const count = customers.filter(seg.matches).length
              return (
                <Card
                  key={seg.id}
                  onClick={() => setActiveSegmentId(seg.id)}
                  className={`p-5 rounded-2xl border transition-all cursor-pointer space-y-3 ${
                    activeSegmentId === seg.id
                      ? 'bg-slate-900 border-amber-500/50 ring-1 ring-amber-500/30'
                      : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-serif font-bold text-base text-white">{seg.name}</h3>
                      <p className="text-xs text-slate-400 mt-0.5">{seg.description}</p>
                    </div>
                    <span className="text-xs font-mono font-bold px-3 py-1 bg-amber-500/10 text-amber-300 border border-amber-500/20 rounded-full whitespace-nowrap">
                      {count} Diners
                    </span>
                  </div>

                  <div className="flex justify-between items-center pt-2 text-xs">
                    <span className="text-slate-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Computed from live data
                    </span>
                  </div>
                </Card>
              )
            })}
          </div>

          <Card className="p-6 bg-slate-900/90 border-slate-800 rounded-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-slate-800 pb-4">
              <h3 className="font-serif font-bold text-lg text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-amber-400" /> Matching Guests ({activeSegment.name})
              </h3>
              <span className="text-xs text-slate-400 font-mono">{matchingCustomers.length} matches</span>
            </div>

            {matchingCustomers.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">No customers currently match this segment.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {matchingCustomers.map((c) => (
                  <div key={c.id} className="p-3 bg-slate-950 border border-slate-800/80 rounded-xl space-y-1 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-white">
                        {c.firstName} {c.lastName}
                      </span>
                      <span className="text-xs font-mono font-bold text-amber-400">
                        ${parseFloat(c.lifetimeValue || '0').toFixed(2)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">
                      {c.phone} • {c.totalVisits ?? 0} visits
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  )
}
