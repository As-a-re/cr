'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { Share2, Star, Info, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { getFeedback } from '@/app/actions/feedback'

type FeedbackRow = Awaited<ReturnType<typeof getFeedback>>[number]

export default function SocialMonitorPage() {
  const [entries, setEntries] = useState<FeedbackRow[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getFeedback()
      .then(setEntries)
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div>
        <h1 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
          <Share2 className="w-6 h-6 text-amber-400" /> Reputation & Reviews
        </h1>
        <p className="text-xs text-slate-400 mt-1">Guest feedback your team has logged directly.</p>
      </div>

      <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-xl flex items-start gap-3 text-xs text-blue-200">
        <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
        <p>
          There's no live Google/Yelp/Instagram integration yet, so this shows real feedback your staff has entered — not
          aggregated social mentions. Log guest feedback from the{' '}
          <Link href="/admin/feedback" className="underline text-blue-300">
            Feedback page
          </Link>
          .
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-400 gap-2 text-sm">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading feedback…
        </div>
      ) : entries.length === 0 ? (
        <Card className="p-10 text-center bg-slate-900/80 border-slate-800/80 rounded-2xl space-y-3">
          <p className="text-sm text-white">No feedback logged yet.</p>
          <Link href="/admin/feedback">
            <Button className="bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 text-xs">Log Feedback</Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-4">
          {entries.map((rev) => (
            <Card key={rev.id} className="p-5 bg-slate-900/90 border-slate-800 rounded-2xl space-y-3">
              <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                <span className="font-bold text-sm text-white">{rev.displayName || rev.guestName || 'Anonymous Guest'}</span>
                <span className="text-xs text-slate-400 font-mono">{new Date(rev.createdAt).toLocaleDateString()}</span>
              </div>
              {rev.comment && <p className="text-xs text-slate-200 leading-relaxed">"{rev.comment}"</p>}
              <div className="flex text-amber-400">
                {[...Array(rev.rating)].map((_, i) => (
                  <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
