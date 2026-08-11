'use client'

import React, { useEffect, useState } from 'react'
import { MessageSquare, Star, Plus, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { getFeedback, logFeedback, updateFeedbackStatus } from '@/app/actions/feedback'
import { getCustomers } from '@/app/actions/customers'

type FeedbackRow = Awaited<ReturnType<typeof getFeedback>>[number]
type Customer = Awaited<ReturnType<typeof getCustomers>>[number]

export default function FeedbackPage() {
  const [entries, setEntries] = useState<FeedbackRow[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'All' | 'needs_response'>('All')
  const [addModalOpen, setAddModalOpen] = useState(false)

  const [customerId, setCustomerId] = useState('')
  const [guestName, setGuestName] = useState('')
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [saving, setSaving] = useState(false)

  const load = () => Promise.all([getFeedback(), getCustomers()]).then(([f, c]) => {
    setEntries(f)
    setCustomers(c)
  })

  useEffect(() => {
    load().finally(() => setLoading(false))
  }, [])

  const filtered = (entries || []).filter((e) => (filter === 'All' ? true : e.status === 'needs_response'))
  const avgRating = (entries || []).length ? (entries || []).reduce((sum, e) => sum + (e.rating || 0), 0) / (entries || []).length : 0
  const needsResponse = (entries || []).filter((e) => e.status === 'needs_response').length

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    await logFeedback({
      customerId: customerId || undefined,
      guestName: customerId ? undefined : guestName || undefined,
      rating,
      comment: comment || undefined,
    })
    setGuestName('')
    setComment('')
    setRating(5)
    setSaving(false)
    setAddModalOpen(false)
    load()
  }

  const handleResolve = async (id: string) => {
    setEntries((prev) => prev.map((e) => (e.id === id ? { ...e, status: 'responded' } : e)))
    await updateFeedbackStatus(id, 'responded')
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
            <MessageSquare className="w-6 h-6 text-amber-400" /> Guest Feedback
          </h1>
          <p className="text-xs text-slate-400 mt-1">Feedback your team logs from in-person or phone conversations — saved for real.</p>
        </div>

        <Button
          onClick={() => setAddModalOpen(true)}
          className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs gap-1.5 shadow-lg shadow-amber-500/20"
        >
          <Plus className="w-3.5 h-3.5" /> Log Feedback
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card className="p-5 bg-slate-900/80 border-slate-800 rounded-2xl">
          <p className="text-xs text-slate-400 font-medium">Average Rating</p>
          <div className="flex items-center gap-2 mt-1">
            <h3 className="text-2xl font-bold font-mono text-white">{avgRating.toFixed(2)}</h3>
            <div className="flex text-amber-400">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className={`w-4 h-4 ${i < Math.round(avgRating) ? 'fill-amber-400' : ''}`} />
              ))}
            </div>
          </div>
          <p className="text-xs text-slate-400 mt-2">From {entries.length} logged entries</p>
        </Card>
        <Card className="p-5 bg-slate-900/80 border-slate-800 rounded-2xl">
          <p className="text-xs text-slate-400 font-medium">Needs a Response</p>
          <h3 className="text-2xl font-bold font-mono text-amber-400 mt-1">{needsResponse}</h3>
        </Card>
      </div>

      <div className="flex items-center gap-1.5 bg-slate-900 p-1.5 rounded-xl border border-slate-800 w-fit">
        {(['All', 'needs_response'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              filter === f ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {f === 'All' ? 'All' : 'Needs Response'}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-400 gap-2 text-sm">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading feedback…
        </div>
      ) : filtered.length === 0 ? (
        <Card className="p-10 text-center bg-slate-900/80 border-slate-800/80 rounded-2xl">
          <p className="text-sm text-white">No feedback logged yet.</p>
        </Card>
      ) : (
        <div className="space-y-4">
          {filtered.map((rev) => (
            <Card key={rev.id} className="p-5 bg-slate-900/90 border-slate-800/90 rounded-2xl space-y-3">
              <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 border-b border-slate-800 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-serif font-bold text-base text-white">
                      {rev.displayName || rev.guestName || 'Anonymous Guest'}
                    </h3>
                    <div className="flex text-amber-400">
                      {[...Array(rev.rating)].map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                      ))}
                    </div>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">{new Date(rev.createdAt).toLocaleString()}</p>
                </div>

                <span
                  className={`text-xs font-mono font-bold px-3 py-1 rounded-full uppercase w-fit ${
                    rev.status === 'responded'
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      : rev.status === 'needs_response'
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {rev.status?.replace('_', ' ')}
                </span>
              </div>

              {rev.comment && <p className="text-xs text-slate-200 italic leading-relaxed">&quot;{rev.comment}&quot;</p>}

              {rev.status === 'needs_response' && (
                <Button
                  size="sm"
                  onClick={() => handleResolve(rev.id)}
                  className="bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs h-8 font-semibold"
                >
                  Mark as Responded
                </Button>
              )}
            </Card>
          ))}
        </div>
      )}

      {addModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <h3 className="font-serif font-bold text-lg text-white">Log Guest Feedback</h3>

            <form onSubmit={handleAdd} className="space-y-3">
              <div>
                <label className="text-xs text-slate-400 mb-1 block">Existing Customer (optional)</label>
                <select
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white outline-none focus:border-amber-500"
                >
                  <option value="">— Not on file —</option>
                  {(customers || []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.firstName || 'Customer'} {c.lastName || ''}
                    </option>
                  ))}
                </select>
              </div>

              {!customerId && (
                <div>
                  <label className="text-xs text-slate-400 mb-1 block">Guest Name</label>
                  <input
                    type="text"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white outline-none focus:border-amber-500"
                  />
                </div>
              )}

              <div>
                <label className="text-xs text-slate-400 mb-1 block">Rating</label>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} type="button" onClick={() => setRating(n)}>
                      <Star className={`w-6 h-6 ${n <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-700'}`} />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-400 mb-1 block">Comment</label>
                <textarea
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white outline-none focus:border-amber-500 resize-none"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <Button type="button" variant="ghost" onClick={() => setAddModalOpen(false)} className="flex-1 text-slate-400 text-xs">
                  Cancel
                </Button>
                <Button type="submit" disabled={saving} className="flex-1 bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 text-xs">
                  {saving ? 'Saving…' : 'Save Feedback'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
