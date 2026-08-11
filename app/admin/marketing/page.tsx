'use client'

import React, { useEffect, useState } from 'react'
import { Megaphone, Sparkles, Send, Users, CheckCircle2, Clock, AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { getSegmentCounts, createCampaign, getCampaigns, sendCampaign } from '@/app/actions/marketing'
import { MARKETING_SEGMENTS } from '@/lib/marketing-segments'

type SegmentCounts = Awaited<ReturnType<typeof getSegmentCounts>>
type Campaign = Awaited<ReturnType<typeof getCampaigns>>[number]

export default function MarketingCampaignsPage() {
  const [selectedSegmentId, setSelectedSegmentId] = useState(MARKETING_SEGMENTS[0].id)
  const [campaignType, setCampaignType] = useState('Re-engagement')
  const [offerDetails, setOfferDetails] = useState('Complimentary Chef Appetizer')
  const [loading, setLoading] = useState(false)
  const [generatedCampaign, setGeneratedCampaign] = useState<any>(null)
  const [segmentCounts, setSegmentCounts] = useState<SegmentCounts>({})
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [savedCampaignId, setSavedCampaignId] = useState<string | null>(null)
  const [sendResult, setSendResult] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  const loadData = () => {
    getSegmentCounts().then(setSegmentCounts)
    getCampaigns().then(setCampaigns)
  }

  useEffect(loadData, [])

  const handleGenerateCopy = async () => {
    setLoading(true)
    setSavedCampaignId(null)
    setSendResult(null)
    try {
      const res = await fetch('/api/ai/crm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generateCampaign',
          payload: {
            campaignType,
            targetAudience: MARKETING_SEGMENTS.find((s) => s.id === selectedSegmentId)?.name,
            offerDetails,
          },
        }),
      })
      const data = await res.json()
      setGeneratedCampaign(data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const handleSaveCampaign = async () => {
    if (!generatedCampaign) return
    const result = await createCampaign({
      segmentId: selectedSegmentId,
      campaignType,
      offerDetails,
      emailSubject: generatedCampaign.emailSubject,
      emailBody: generatedCampaign.emailBody,
      smsCopy: generatedCampaign.smsCopy,
    })
    setSavedCampaignId(result.id)
    loadData()
  }

  const handleSend = async () => {
    if (!savedCampaignId) return
    setSending(true)
    try {
      const result = await sendCampaign(savedCampaignId)
      setSendResult(result.message)
      loadData()
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
            <Megaphone className="w-6 h-6 text-amber-400" /> Automated Campaigns & SMS Marketing
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Personalized re-engagement triggers, birthday offers, and smart copywriter.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 1 Col: Campaign Builder Controls */}
        <Card className="p-6 bg-slate-900/90 border-slate-800/90 rounded-2xl space-y-4 shadow-xl">
          <h3 className="font-serif font-bold text-base text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400" /> Campaign Builder
          </h3>

          <div className="space-y-3">
            <div>
              <label className="text-xs text-slate-400 mb-1 block">Target Segment</label>
              <select
                value={selectedSegmentId}
                onChange={(e) => setSelectedSegmentId(e.target.value as typeof selectedSegmentId)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white outline-none focus:border-amber-500"
              >
                {MARKETING_SEGMENTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({segmentCounts[s.id] ?? '…'})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs text-slate-400 mb-1 block">Campaign Goal</label>
              <select
                value={campaignType}
                onChange={(e) => setCampaignType(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white outline-none focus:border-amber-500"
              >
                <option value="Re-engagement">Re-engagement</option>
                <option value="Birthday Celebration">Birthday Celebration</option>
                <option value="Seasonal Tasting Menu Launch">Seasonal Tasting Menu Launch</option>
                <option value="Late Night Cocktail Promotion">Late Night Cocktail Promotion</option>
              </select>
            </div>

            <div>
              <label className="text-xs text-slate-400 mb-1 block">Special Offer / Incentive</label>
              <input
                type="text"
                value={offerDetails}
                onChange={(e) => setOfferDetails(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white outline-none focus:border-amber-500"
              />
            </div>

            <Button
              onClick={handleGenerateCopy}
              disabled={loading}
              className="w-full bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-bold hover:opacity-90 text-xs py-2.5 mt-2"
            >
              {loading ? 'Writing Copy with Gemini 2.5...' : 'Generate AI Campaign Copy'}
            </Button>
          </div>
        </Card>

        {/* Right 2 Cols: Preview & Dispatch */}
        <div className="lg:col-span-2 space-y-4">
          {generatedCampaign ? (
            <Card className="p-6 bg-slate-900/90 border-amber-500/30 rounded-2xl space-y-6 shadow-2xl">
              <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                <span className="text-xs font-mono font-bold text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded border border-amber-500/20 inline-flex items-center gap-1.5">
                  <Users className="w-3 h-3" />
                  {MARKETING_SEGMENTS.find((s) => s.id === selectedSegmentId)?.name} — {segmentCounts[selectedSegmentId] ?? 0} guests
                </span>
                <span className="text-xs font-mono text-emerald-400 font-bold">
                  Est. Conversion: {generatedCampaign.estimatedConversionRate || '18.5%'}
                </span>
              </div>

              <div className="space-y-4">
                <div>
                  <h4 className="text-xs font-bold uppercase text-slate-400 mb-2">Email Subject & Preview</h4>
                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2 text-xs">
                    <p className="font-bold text-white text-sm">{generatedCampaign.emailSubject}</p>
                    <p className="text-slate-300 leading-relaxed whitespace-pre-line">{generatedCampaign.emailBody}</p>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-bold uppercase text-slate-400 mb-2">SMS Direct Alert Copy</h4>
                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl font-mono text-xs text-amber-300">
                    {generatedCampaign.smsCopy}
                  </div>
                </div>
              </div>

              {!savedCampaignId ? (
                <Button
                  onClick={handleSaveCampaign}
                  className="w-full bg-emerald-500 text-slate-950 font-bold hover:bg-emerald-400 text-xs py-3 gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" /> Approve & Save Campaign
                </Button>
              ) : sendResult ? (
                <div
                  className={`p-4 rounded-xl text-center text-xs font-bold border ${
                    sendResult.includes('not configured')
                      ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                      : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  }`}
                >
                  {sendResult.includes('not configured') ? (
                    <AlertTriangle className="w-4 h-4 inline mr-1.5" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 inline mr-1.5" />
                  )}
                  {sendResult}
                </div>
              ) : (
                <Button
                  onClick={handleSend}
                  disabled={sending}
                  className="w-full bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 text-xs py-3 gap-2"
                >
                  <Send className="w-4 h-4" /> {sending ? 'Sending…' : 'Send Campaign Now'}
                </Button>
              )}
            </Card>
          ) : (
            <Card className="p-12 bg-slate-900/60 border-slate-800 text-center space-y-3">
              <Megaphone className="w-10 h-10 text-slate-600 mx-auto" />
              <h3 className="font-serif font-bold text-base text-white">Generate Your First Campaign</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Configure your target segment on the left and tap Generate AI Campaign Copy.
              </p>
            </Card>
          )}
        </div>
      </div>

      {campaigns.length > 0 && (
        <Card className="p-5 bg-slate-900/80 border-slate-800 rounded-2xl">
          <h3 className="font-serif font-bold text-sm text-white mb-3">Campaign History</h3>
          <div className="divide-y divide-slate-800">
            {campaigns.map((c) => (
              <div key={c.id} className="flex items-center justify-between py-2.5 text-xs">
                <div>
                  <p className="text-slate-200 font-medium">{c.emailSubject || c.campaignType}</p>
                  <p className="text-slate-500 mt-0.5">
                    {c.segmentName} · {c.audienceCount} guests · {new Date(c.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-medium ${
                    c.status === 'sent'
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : c.status === 'failed'
                        ? 'bg-red-500/15 text-red-400'
                        : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {c.status === 'sent' && <CheckCircle2 className="w-3 h-3" />}
                  {c.status === 'draft' && <Clock className="w-3 h-3" />}
                  {c.status === 'sent' ? `Sent to ${c.sentCount}` : c.status}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  )
}
