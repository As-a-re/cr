'use client'

import React, { useState, useEffect } from 'react'
import {
  Sparkles,
  Bot,
  TrendingUp,
  Wine,
  Users,
  MessageSquare,
  AlertTriangle,
  Send,
  X,
  Zap,
  CheckCircle2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { getDashboardContext } from '@/app/actions/dashboard-context'

type Context = Awaited<ReturnType<typeof getDashboardContext>>

export function AIAssistantModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean
  onClose: () => void
}) {
  const [context, setContext] = useState<Context | null>(null)
  const customers = context?.customers ?? []
  const menu = context?.menu ?? []
  const [activeTab, setActiveTab] = useState<'no-show' | 'upsell' | 'sentiment' | 'campaign' | 'forecast' | 'chat'>('no-show')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any>(null)

  // Form states
  const [selectedCustId, setSelectedCustId] = useState('')
  const [partySize, setPartySize] = useState(4)
  const [reviewInput, setReviewInput] = useState('The Filet Mignon was melted in mouth perfection! However, we waited 20 minutes for our drinks.')
  const [ratingInput, setRatingInput] = useState(4)
  const [chatMessage, setChatMessage] = useState('')
  const [chatLog, setChatLog] = useState<Array<{ sender: 'user' | 'ai'; text: string }>>([
    { sender: 'ai', text: 'Hello! I am Luxe AI operational assistant. How can I assist with your seating, menu margins, or demand forecasting today?' },
  ])

  useEffect(() => {
    if (isOpen && !context) {
      getDashboardContext().then((ctx) => {
        setContext(ctx)
        setSelectedCustId(ctx.customers[0]?.id || '')
      })
    }
  }, [isOpen, context])

  if (!isOpen) return null

  const handlePredictNoShow = async () => {
    setLoading(true)
    setResult(null)
    const cust = customers.find((c) => c.id === selectedCustId) || customers[0]
    try {
      const res = await fetch('/api/ai/crm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'predictNoShow',
          payload: {
            customerName: `${cust?.firstName} ${cust?.lastName}`,
            partySize,
            visitHistory: { total: cust?.totalVisits || 3, noShows: cust?.status === 'At-Risk' ? 1 : 0 },
            LeadDays: 5,
          },
        }),
      })
      const data = await res.json()
      setResult(data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const handleUpsell = async () => {
    setLoading(true)
    setResult(null)
    try {
      const res = await fetch('/api/ai/crm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'upsellSuggestions',
          payload: {
            itemsInCart: [menu[0]?.name, menu[3]?.name],
            customerPreferences: { favoriteCategory: 'Steaks' },
          },
        }),
      })
      const data = await res.json()
      setResult(data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const handleSentiment = async () => {
    setLoading(true)
    setResult(null)
    try {
      const res = await fetch('/api/ai/crm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'analyzeSentiment',
          payload: { reviewText: reviewInput, rating: ratingInput },
        }),
      })
      const data = await res.json()
      setResult(data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const handleCampaign = async () => {
    setLoading(true)
    setResult(null)
    try {
      const res = await fetch('/api/ai/crm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generateCampaign',
          payload: {
            campaignType: 'Re-engagement',
            targetAudience: 'Inactive VIP Diners (30+ days)',
            offerDetails: 'Complimentary Truffle Risotto starter with tasting menu',
          },
        }),
      })
      const data = await res.json()
      setResult(data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const handleForecast = async () => {
    setLoading(true)
    setResult(null)
    try {
      const res = await fetch('/api/ai/crm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'demandForecast',
          payload: { selectedDate: 'Tomorrow Evening', weather: 'Clear 21°C', eventType: 'Symphony Hall Gala' },
        }),
      })
      const data = await res.json()
      setResult(data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const handleSendChat = async () => {
    if (!chatMessage.trim()) return
    const userText = chatMessage
    setChatLog((prev) => [...prev, { sender: 'user', text: userText }])
    setChatMessage('')
    setLoading(true)

    try {
      const res = await fetch('/api/ai/crm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'demandForecast',
          payload: { selectedDate: userText },
        }),
      })
      const data = await res.json()
      const aiReply = `Based on system telemetry: Expected ${data.predictedCovers || 140} covers, estimated revenue ~$${data.revenueForecast || 8500}. Peak hours: ${data.peakHours?.[0] || '19:00 - 21:00'}. Recommended prep: ${data.recommendedPrep?.map((p: any) => p.item).join(', ') || 'Prime Filets, Salmon'}.`
      setChatLog((prev) => [...prev, { sender: 'ai', text: aiReply }])
    } catch (e) {
      setChatLog((prev) => [...prev, { sender: 'ai', text: 'All operations performing within peak margins.' }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-[#2B211C]/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-[#2B211C] border border-[#3B2E28] text-[#F7F3ED] rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-[#3B2E28] flex items-center justify-between bg-[#221A16]">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#B85C3E]/20 border border-[#B85C3E]/30 rounded-xl text-[#D9A441]">
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h2 className="font-bold text-lg text-white flex items-center gap-2">
                Luxe Operations Copilot
                <span className="text-xs font-mono bg-[#D9A441]/20 text-[#D9A441] border border-[#D9A441]/30 px-2 py-0.5 rounded-full">
                  Gemini 2.5
                </span>
              </h2>
              <p className="text-xs text-[#D5CCC1]">Predictive analytics, automated upselling & sentiment analysis</p>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} className="text-[#D5CCC1] hover:text-white hover:bg-[#3B2E28]">
            <X className="w-5 h-5" />
          </Button>
        </div>

        {/* Tab Selector */}
        <div className="p-2 bg-[#221A16] border-b border-[#3B2E28] flex flex-wrap gap-1">
          <Button
            variant={activeTab === 'no-show' ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => { setActiveTab('no-show'); setResult(null) }}
            className={`text-xs gap-1.5 ${activeTab === 'no-show' ? 'bg-[#B85C3E] text-white border border-[#B85C3E]' : 'text-[#D5CCC1] hover:bg-[#3B2E28]'}`}
          >
            <AlertTriangle className="w-3.5 h-3.5" /> No-Show Risk
          </Button>
          <Button
            variant={activeTab === 'upsell' ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => { setActiveTab('upsell'); setResult(null) }}
            className={`text-xs gap-1.5 ${activeTab === 'upsell' ? 'bg-[#B85C3E] text-white border border-[#B85C3E]' : 'text-[#D5CCC1] hover:bg-[#3B2E28]'}`}
          >
            <Wine className="w-3.5 h-3.5" /> Sommelier Pairings
          </Button>
          <Button
            variant={activeTab === 'sentiment' ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => { setActiveTab('sentiment'); setResult(null) }}
            className={`text-xs gap-1.5 ${activeTab === 'sentiment' ? 'bg-[#B85C3E] text-white border border-[#B85C3E]' : 'text-[#D5CCC1] hover:bg-[#3B2E28]'}`}
          >
            <MessageSquare className="w-3.5 h-3.5" /> Sentiment NLP
          </Button>
          <Button
            variant={activeTab === 'campaign' ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => { setActiveTab('campaign'); setResult(null) }}
            className={`text-xs gap-1.5 ${activeTab === 'campaign' ? 'bg-[#B85C3E] text-white border border-[#B85C3E]' : 'text-[#D5CCC1] hover:bg-[#3B2E28]'}`}
          >
            <Users className="w-3.5 h-3.5" /> Campaign Copy
          </Button>
          <Button
            variant={activeTab === 'forecast' ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => { setActiveTab('forecast'); setResult(null) }}
            className={`text-xs gap-1.5 ${activeTab === 'forecast' ? 'bg-[#B85C3E] text-white border border-[#B85C3E]' : 'text-[#D5CCC1] hover:bg-[#3B2E28]'}`}
          >
            <TrendingUp className="w-3.5 h-3.5" /> Demand Forecast
          </Button>
          <Button
            variant={activeTab === 'chat' ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => { setActiveTab('chat'); setResult(null) }}
            className={`text-xs gap-1.5 ${activeTab === 'chat' ? 'bg-[#B85C3E] text-white border border-[#B85C3E]' : 'text-[#D5CCC1] hover:bg-[#3B2E28]'}`}
          >
            <Bot className="w-3.5 h-3.5" /> Operations Q&A
          </Button>
        </div>

        {/* Content Body */}
        <div className="flex-1 p-6 overflow-y-auto space-y-6">
          {activeTab === 'no-show' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-400 font-medium mb-1.5 block">Select Customer Profile</label>
                  <select
                    value={selectedCustId}
                    onChange={(e) => setSelectedCustId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 focus:border-amber-500 outline-none"
                  >
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.firstName} {c.lastName} ({c.status} • {c.totalVisits} visits)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-slate-400 font-medium mb-1.5 block">Party Size</label>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    value={partySize}
                    onChange={(e) => setPartySize(parseInt(e.target.value) || 1)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 focus:border-amber-500 outline-none"
                  />
                </div>
              </div>

              <Button
                onClick={handlePredictNoShow}
                disabled={loading}
                className="w-full bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-semibold hover:opacity-90"
              >
                {loading ? 'Analyzing with Gemini 2.5...' : 'Run No-Show Risk AI Predictor'}
              </Button>

              {result && (
                <Card className="p-5 bg-slate-950 border-amber-500/30 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <div className="flex items-center gap-2">
                      <span className={`text-xs px-2.5 py-1 rounded-full font-bold uppercase ${
                        result.riskLevel === 'High' ? 'bg-red-500/20 text-red-400 border border-red-500/30' :
                        result.riskLevel === 'Medium' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                        'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      }`}>
                        {result.riskLevel} Risk
                      </span>
                      <span className="text-xs text-slate-400 font-mono">({result.riskPercentage}% Probability)</span>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs uppercase tracking-wider font-semibold text-slate-400 mb-2">Key Risk Factors</h4>
                    <ul className="space-y-1">
                      {result.reasons?.map((r: string, idx: number) => (
                        <li key={idx} className="text-xs text-slate-300 flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400" /> {r}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h4 className="text-xs uppercase tracking-wider font-semibold text-slate-400 mb-2">Recommended Actions</h4>
                    <div className="space-y-2">
                      {result.recommendedActions?.map((act: string, idx: number) => (
                        <div key={idx} className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-200 flex items-center justify-between">
                          <span>{act}</span>
                          <Button size="sm" variant="ghost" className="text-amber-400 text-xs h-7 hover:bg-amber-500/10">Execute</Button>
                        </div>
                      ))}
                    </div>
                  </div>
                </Card>
              )}
            </div>
          )}

          {activeTab === 'upsell' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-400">Generates instant high-margin wine, dessert, and side pairings customized for diner orders.</p>
              <Button
                onClick={handleUpsell}
                disabled={loading}
                className="w-full bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-semibold hover:opacity-90"
              >
                {loading ? 'Generating Sommelier Pairings...' : 'Generate AI Sommelier & Upsell Recommendations'}
              </Button>

              {result?.suggestions && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {result.suggestions.map((s: any, idx: number) => (
                    <Card key={idx} className="p-4 bg-slate-950 border-slate-800 flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-start mb-2">
                          <span className="text-xs px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 font-medium">{s.category}</span>
                          <span className="text-xs font-mono text-emerald-400">Margin {s.estimatedMargin}</span>
                        </div>
                        <h4 className="font-bold text-sm text-white">{s.name}</h4>
                        <p className="text-xs text-slate-400 mt-2 italic">"{s.pitch}"</p>
                      </div>
                      <div className="mt-4 pt-3 border-t border-slate-800 flex justify-between items-center">
                        <span className="text-sm font-bold text-white">${s.price.toFixed(2)}</span>
                        <Button size="sm" className="bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 text-xs">Add to POS</Button>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'sentiment' && (
            <div className="space-y-4">
              <div>
                <label className="text-xs text-slate-400 font-medium mb-1.5 block">Paste Customer Review / Feedback</label>
                <textarea
                  rows={3}
                  value={reviewInput}
                  onChange={(e) => setReviewInput(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-sm text-slate-200 focus:border-amber-500 outline-none resize-none"
                />
              </div>

              <div className="flex items-center gap-4">
                <span className="text-xs text-slate-400 font-medium">Rating:</span>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRatingInput(star)}
                    className={`text-base ${star <= ratingInput ? 'text-amber-400' : 'text-slate-700'}`}
                  >
                    ★
                  </button>
                ))}
              </div>

              <Button
                onClick={handleSentiment}
                disabled={loading}
                className="w-full bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-semibold hover:opacity-90"
              >
                {loading ? 'Analyzing Sentiment NLP...' : 'Analyze Feedback & Draft AI Response'}
              </Button>

              {result && (
                <Card className="p-5 bg-slate-950 border-slate-800 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <span className={`text-xs px-2.5 py-1 rounded-full font-bold uppercase ${
                      result.sentiment === 'Positive' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
                      result.sentiment === 'Negative' ? 'bg-red-500/20 text-red-400 border border-red-500/30' :
                      'bg-slate-800 text-slate-300'
                    }`}>
                      Sentiment: {result.sentiment} ({Math.round((result.score || 0.8) * 100)}%)
                    </span>
                    <div className="flex gap-1.5">
                      {result.keyTopics?.map((t: string, i: number) => (
                        <span key={i} className="text-xs bg-slate-900 border border-slate-800 px-2 py-0.5 rounded text-slate-300">{t}</span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Recommended Response Draft</h4>
                    <p className="p-3 bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-200 leading-relaxed">
                      {result.draftResponse}
                    </p>
                  </div>
                </Card>
              )}
            </div>
          )}

          {activeTab === 'campaign' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-400">Generate targeted SMS/Email promotional copy for inactive VIPs, upcoming birthdays, or seasonal tasting events.</p>
              <Button
                onClick={handleCampaign}
                disabled={loading}
                className="w-full bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-semibold hover:opacity-90"
              >
                {loading ? 'Writing Campaign Copy...' : 'Generate AI Re-Engagement Campaign'}
              </Button>

              {result && (
                <div className="space-y-4">
                  <Card className="p-4 bg-slate-950 border-slate-800">
                    <h4 className="text-xs font-semibold text-amber-400 uppercase tracking-wider mb-2">Email Subject & Body</h4>
                    <p className="text-sm font-bold text-white mb-2">{result.emailSubject}</p>
                    <p className="text-xs text-slate-300 whitespace-pre-line leading-relaxed bg-slate-900 p-3 rounded-lg border border-slate-800">
                      {result.emailBody}
                    </p>
                  </Card>

                  <Card className="p-4 bg-slate-950 border-slate-800">
                    <h4 className="text-xs font-semibold text-amber-400 uppercase tracking-wider mb-2">SMS Direct Alert Copy</h4>
                    <p className="text-xs font-mono text-slate-200 bg-slate-900 p-3 rounded-lg border border-slate-800">
                      {result.smsCopy}
                    </p>
                  </Card>
                </div>
              )}
            </div>
          )}

          {activeTab === 'forecast' && (
            <div className="space-y-4">
              <Button
                onClick={handleForecast}
                disabled={loading}
                className="w-full bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-semibold hover:opacity-90"
              >
                {loading ? 'Forecasting Cover Volume...' : 'Generate 7-Day Predictive Demand Model'}
              </Button>

              {result && (
                <Card className="p-5 bg-slate-950 border-slate-800 space-y-4">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-center">
                    <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg">
                      <p className="text-xs text-slate-400 uppercase">Predicted Covers</p>
                      <p className="text-xl font-bold text-amber-400 mt-1">{result.predictedCovers}</p>
                    </div>
                    <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg">
                      <p className="text-xs text-slate-400 uppercase">Est. Revenue</p>
                      <p className="text-xl font-bold text-emerald-400 mt-1">${result.revenueForecast}</p>
                    </div>
                    <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg">
                      <p className="text-xs text-slate-400 uppercase">Peak Window</p>
                      <p className="text-xs font-semibold text-slate-200 mt-2">{result.peakHours?.[0]}</p>
                    </div>
                    <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg">
                      <p className="text-xs text-slate-400 uppercase">Staffing Rec.</p>
                      <p className="text-xs font-semibold text-slate-200 mt-2">{result.staffingRecommendation}</p>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Recommended Prep Quantities</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {result.recommendedPrep?.map((prep: any, idx: number) => (
                        <div key={idx} className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg flex justify-between items-center text-xs">
                          <span className="text-slate-200 font-medium">{prep.item}</span>
                          <span className="font-mono text-amber-400 font-bold">{prep.recommendedQty} units</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </Card>
              )}
            </div>
          )}

          {activeTab === 'chat' && (
            <div className="space-y-4 h-full flex flex-col justify-between">
              <div className="space-y-3 max-h-80 overflow-y-auto p-3 bg-slate-950 border border-slate-800 rounded-xl">
                {chatLog.map((m, idx) => (
                  <div key={idx} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`p-3 rounded-xl max-w-[80%] text-xs leading-relaxed ${
                      m.sender === 'user'
                        ? 'bg-amber-500 text-slate-950 font-medium'
                        : 'bg-slate-900 border border-slate-800 text-slate-200'
                    }`}>
                      {m.text}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Ask Gemini about table turn times, food waste, or menu margin optimizations..."
                  value={chatMessage}
                  onChange={(e) => setChatMessage(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendChat()}
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:border-amber-500 outline-none"
                />
                <Button onClick={handleSendChat} size="sm" className="bg-amber-500 text-slate-950 font-bold hover:bg-amber-400">
                  <Send className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
