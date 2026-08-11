'use client'

import React, { useEffect, useState } from 'react'
import { Star, RefreshCw, Loader2, MessageSquareText, Settings2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getDashboardContext } from '@/app/actions/dashboard-context'
import { getAggregatedReviews, syncGoogleReviews, syncTripAdvisorReviews, setReviewListingIds } from '@/app/actions/reviews'

type Context = Awaited<ReturnType<typeof getDashboardContext>>
type Aggregated = Awaited<ReturnType<typeof getAggregatedReviews>>

const PLATFORM_LABEL: Record<string, string> = { google: 'Google', tripadvisor: 'TripAdvisor', internal: 'In-house' }

export default function ReviewsPage() {
  const [context, setContext] = useState<Context | null>(null)
  const [data, setData] = useState<Aggregated | null>(null)
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState<'google' | 'tripadvisor' | null>(null)
  const [syncError, setSyncError] = useState<string | null>(null)
  const [showSettings, setShowSettings] = useState(false)
  const [googlePlaceId, setGooglePlaceId] = useState('')
  const [tripadvisorLocationId, setTripadvisorLocationId] = useState('')
  const [savingIds, setSavingIds] = useState(false)

  const load = async () => {
    const [ctx, agg] = await Promise.all([getDashboardContext(), getAggregatedReviews()])
    setContext(ctx)
    setData(agg)
    setGooglePlaceId(agg.googlePlaceId || '')
    setTripadvisorLocationId(agg.tripadvisorLocationId || '')
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  const handleSync = async (platform: 'google' | 'tripadvisor') => {
    setSyncing(platform)
    setSyncError(null)
    try {
      if (platform === 'google') await syncGoogleReviews()
      else await syncTripAdvisorReviews()
      await load()
    } catch (e: any) {
      setSyncError(e.message || 'Sync failed')
    } finally {
      setSyncing(null)
    }
  }

  const handleSaveIds = async () => {
    setSavingIds(true)
    try {
      await setReviewListingIds({ googlePlaceId: googlePlaceId || undefined, tripadvisorLocationId: tripadvisorLocationId || undefined })
      await load()
      setShowSettings(false)
    } finally {
      setSavingIds(false)
    }
  }

  if (loading || !data || !context) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-400 gap-2 text-sm">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading…
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
            <Star className="w-6 h-6 text-amber-400" /> Reviews
          </h1>
          <p className="text-xs text-slate-400 mt-1">Google, TripAdvisor, and your own in-house feedback, in one feed.</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setShowSettings((s) => !s)} className="text-xs gap-1.5">
          <Settings2 className="w-3.5 h-3.5" /> Listing IDs
        </Button>
      </div>

      {showSettings && (
        <Card className="p-5 bg-slate-900/90 border-slate-800 rounded-2xl space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="googlePlaceId">Google Place ID</Label>
              <Input id="googlePlaceId" value={googlePlaceId} onChange={(e) => setGooglePlaceId(e.target.value)} placeholder="ChIJ..." />
            </div>
            <div>
              <Label htmlFor="tripadvisorLocationId">TripAdvisor Location ID</Label>
              <Input id="tripadvisorLocationId" value={tripadvisorLocationId} onChange={(e) => setTripadvisorLocationId(e.target.value)} placeholder="123456" />
            </div>
          </div>
          <Button size="sm" onClick={handleSaveIds} disabled={savingIds} className="text-xs bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold">
            {savingIds ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Save'}
          </Button>
        </Card>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5 bg-slate-900/80 border-slate-800/80 rounded-2xl text-center">
          <p className="text-xs text-slate-400">Overall</p>
          <p className="text-2xl font-bold font-mono text-white mt-1">{data.summary.overall ?? '—'}</p>
          <p className="text-xs text-slate-500">{data.summary.total} reviews</p>
        </Card>
        {(['google', 'tripadvisor', 'internal'] as const).map((platform) => (
          <Card key={platform} className="p-5 bg-slate-900/80 border-slate-800/80 rounded-2xl">
            <div className="flex items-center justify-between">
              <p className="text-xs text-slate-400">{PLATFORM_LABEL[platform]}</p>
              {platform !== 'internal' && (
                <button
                  onClick={() => handleSync(platform)}
                  disabled={syncing === platform || !context[platform === 'google' ? 'hasGooglePlaces' : 'hasTripAdvisor']}
                  className="text-slate-400 hover:text-white disabled:opacity-30"
                  title={context[platform === 'google' ? 'hasGooglePlaces' : 'hasTripAdvisor'] ? 'Sync now' : 'Add API key to enable'}
                >
                  {syncing === platform ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                </button>
              )}
            </div>
            <p className="text-2xl font-bold font-mono text-white mt-1">{data.summary[platform] ?? '—'}</p>
          </Card>
        ))}
      </div>

      {syncError && <p className="text-xs text-red-400">{syncError}</p>}

      <Card className="p-6 bg-slate-900/90 border-slate-800 rounded-2xl space-y-3">
        <h3 className="font-serif font-bold text-sm text-white flex items-center gap-2">
          <MessageSquareText className="w-4 h-4 text-amber-400" /> All Reviews
        </h3>
        {data.reviews.length === 0 ? (
          <p className="text-xs text-slate-500">No reviews yet. Sync Google/TripAdvisor above, or feedback will appear here as guests leave it.</p>
        ) : (
          <div className="space-y-2">
            {data.reviews.map((r) => (
              <div key={`${r.platform}-${r.id}`} className="p-3 bg-slate-950 border border-slate-800 rounded-xl">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-white font-medium">{r.authorName}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-amber-400 font-mono">{'★'.repeat(Math.round(r.rating))}</span>
                    <span className="text-slate-600 px-1.5 py-0.5 bg-slate-900 rounded capitalize">{PLATFORM_LABEL[r.platform]}</span>
                  </div>
                </div>
                {r.text && <p className="text-xs text-slate-300 mt-1.5">{r.text}</p>}
                {r.time && <p className="text-xs text-slate-600 mt-1">{new Date(r.time).toLocaleDateString()}</p>}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
