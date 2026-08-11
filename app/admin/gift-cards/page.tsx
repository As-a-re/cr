'use client'

import React, { useEffect, useState } from 'react'
import { Gift, Plus, Loader2, Search, CheckCircle2, Copy, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getGiftCards, issueGiftCard, staffCheckGiftCardBalance, staffRedeemGiftCard } from '@/app/actions/gift-cards'

type GiftCard = Awaited<ReturnType<typeof getGiftCards>>[number]

export default function GiftCardsPage() {
  const [cards, setCards] = useState<GiftCard[]>([])
  const [loading, setLoading] = useState(true)

  const [amount, setAmount] = useState('50')
  const [recipientName, setRecipientName] = useState('')
  const [recipientEmail, setRecipientEmail] = useState('')
  const [issuing, setIssuing] = useState(false)
  const [issuedCode, setIssuedCode] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const [lookupCode, setLookupCode] = useState('')
  const [lookupResult, setLookupResult] = useState<{ id: string; code: string; balance: number } | null | 'not_found'>(null)
  const [redeemAmount, setRedeemAmount] = useState('')
  const [redeeming, setRedeeming] = useState(false)
  const [redeemSuccess, setRedeemSuccess] = useState(false)

  const load = () => {
    setLoading(true)
    getGiftCards()
      .then(setCards)
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  const handleIssue = async () => {
    const amt = Number(amount)
    if (!amt || amt <= 0) return
    setIssuing(true)
    try {
      const result = await issueGiftCard({
        amount: amt,
        recipientName: recipientName || undefined,
        recipientEmail: recipientEmail || undefined,
      })
      setIssuedCode(result.code)
      setRecipientName('')
      setRecipientEmail('')
      load()
    } finally {
      setIssuing(false)
    }
  }

  const handleLookup = async () => {
    if (!lookupCode.trim()) return
    setRedeemSuccess(false)
    const result = await staffCheckGiftCardBalance(lookupCode.trim())
    setLookupResult(result ?? 'not_found')
  }

  const handleRedeem = async () => {
    if (lookupResult === 'not_found' || !lookupResult) return
    const amt = Number(redeemAmount)
    if (!amt || amt <= 0) return
    setRedeeming(true)
    try {
      await staffRedeemGiftCard(lookupResult.code, amt)
      setRedeemSuccess(true)
      setLookupResult({ ...lookupResult, balance: lookupResult.balance - amt })
      setRedeemAmount('')
      load()
    } finally {
      setRedeeming(false)
    }
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div>
        <h1 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
          <Gift className="w-6 h-6 text-amber-400" /> Gift Cards
        </h1>
        <p className="text-xs text-slate-400 mt-1">Issue new gift cards and redeem balances at checkout.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5 bg-slate-900/80 border-slate-800 rounded-2xl space-y-3">
          <h3 className="font-serif font-bold text-sm text-white flex items-center gap-2">
            <Plus className="w-4 h-4 text-amber-400" /> Issue Gift Card
          </h3>
          <div>
            <Label htmlFor="amount">Amount ($)</Label>
            <Input id="amount" type="number" min={1} value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="recipientName">Recipient name (optional)</Label>
            <Input id="recipientName" value={recipientName} onChange={(e) => setRecipientName(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="recipientEmail">Recipient email (optional)</Label>
            <Input id="recipientEmail" type="email" value={recipientEmail} onChange={(e) => setRecipientEmail(e.target.value)} />
          </div>
          <Button onClick={handleIssue} disabled={issuing} className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold">
            {issuing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Gift className="w-4 h-4" />}
            Issue Gift Card
          </Button>

          {issuedCode && (
            <div className="flex items-center justify-between gap-2 p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg">
              <div className="flex items-center gap-2 text-emerald-300 text-sm">
                <CheckCircle2 className="w-4 h-4" /> <span className="font-mono">{issuedCode}</span>
              </div>
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(issuedCode)
                  setCopied(true)
                  setTimeout(() => setCopied(false), 1200)
                }}
                className="text-emerald-300 hover:text-white"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          )}
        </Card>

        <Card className="p-5 bg-slate-900/80 border-slate-800 rounded-2xl space-y-3">
          <h3 className="font-serif font-bold text-sm text-white flex items-center gap-2">
            <Search className="w-4 h-4 text-amber-400" /> Check &amp; Redeem
          </h3>
          <div className="flex gap-2">
            <Input
              placeholder="AB12-CD34-EF56-GH78"
              value={lookupCode}
              onChange={(e) => setLookupCode(e.target.value)}
              className="font-mono"
            />
            <Button variant="outline" onClick={handleLookup}>Look up</Button>
          </div>

          {lookupResult === 'not_found' && (
            <p className="text-xs text-red-400">No active gift card found with that code.</p>
          )}

          {lookupResult && lookupResult !== 'not_found' && (
            <div className="space-y-2">
              <p className="text-sm text-slate-300">
                Balance: <span className="font-mono font-bold text-emerald-400">${lookupResult.balance.toFixed(2)}</span>
              </p>
              <div className="flex gap-2">
                <Input
                  type="number"
                  placeholder="Amount to redeem"
                  value={redeemAmount}
                  onChange={(e) => setRedeemAmount(e.target.value)}
                />
                <Button onClick={handleRedeem} disabled={redeeming}>
                  {redeeming ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Redeem'}
                </Button>
              </div>
              {redeemSuccess && <p className="text-xs text-emerald-400">Redeemed successfully.</p>}
            </div>
          )}
        </Card>
      </div>

      <Card className="p-5 bg-slate-900/80 border-slate-800 rounded-2xl">
        <h3 className="font-serif font-bold text-sm text-white mb-3">All Gift Cards</h3>
        {loading ? (
          <div className="flex items-center justify-center py-10 text-slate-400 gap-2 text-sm">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading…
          </div>
        ) : cards.length === 0 ? (
          <p className="text-sm text-slate-500">No gift cards issued yet.</p>
        ) : (
          <div className="space-y-2">
            {cards.map((c) => (
              <div key={c.id} className="flex items-center justify-between p-3 bg-slate-950 border border-slate-800 rounded-lg text-xs">
                <div>
                  <p className="font-mono text-slate-200">{c.code}</p>
                  {c.recipientName && <p className="text-slate-500 mt-0.5">For {c.recipientName}</p>}
                </div>
                <div className="text-right">
                  <p className="font-mono text-emerald-400 font-bold">${c.balance.toFixed(2)}</p>
                  <p className="text-slate-500">of ${c.initialBalance.toFixed(2)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
