'use client'

import React, { useEffect, useState } from 'react'
import { Settings, Check, Store, Key, Loader2, Link2, Copy, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useCRM } from '@/lib/crm-store'
import { getDashboardContext } from '@/app/actions/dashboard-context'
import { updateRestaurant } from '@/app/actions/admin'

type Context = Awaited<ReturnType<typeof getDashboardContext>>

export default function SettingsPage() {
  const { addNotification } = useCRM()
  const [context, setContext] = useState<Context | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [copiedLink, setCopiedLink] = useState<'order' | 'reserve' | null>(null)

  const [name, setName] = useState('')
  const [address, setAddress] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [currency, setCurrency] = useState('USD')
  const [taxRate, setTaxRate] = useState('8.875')

  useEffect(() => {
    getDashboardContext().then((ctx) => {
      setContext(ctx)
      if (ctx.restaurant) {
        setName(ctx.restaurant.name || '')
        setAddress(ctx.restaurant.address || '')
        setPhone(ctx.restaurant.phone || '')
        setEmail(ctx.restaurant.email || '')
        setCurrency(ctx.restaurant.currency || 'USD')
        setTaxRate(((parseFloat(ctx.restaurant.taxRate || '0.08875')) * 100).toFixed(3))
      }
      setLoading(false)
    })
  }, [])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!context?.restaurant) return
    setSaving(true)
    await updateRestaurant(context.restaurant.id, {
      name,
      address,
      phone,
      email,
      currency,
      taxRate: (parseFloat(taxRate) / 100).toFixed(4),
    })
    setSaving(false)
    setSaved(true)
    addNotification('Settings Updated', 'Restaurant profile saved', 'system')
    setTimeout(() => setSaved(false), 2000)
  }

  // Real, server-verified status — not a fabricated "connected" badge.
  const integrationStatus = [
    { name: 'Paystack Payments', configured: context?.hasPaystack, desc: 'Card payment processing on the POS' },
    { name: 'Google Gemini AI', configured: context?.hasGemini, desc: 'Powers AI predictions, suggestions & chat' },
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-400 gap-2 text-sm">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading settings…
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-in fade-in duration-200">
      <div>
        <h1 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
          <Settings className="w-6 h-6 text-amber-400" /> Restaurant Settings
        </h1>
        <p className="text-xs text-slate-400 mt-1">Location details and tax rate, saved directly to your restaurant record.</p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <Card className="p-6 bg-slate-900/90 border-slate-800/90 rounded-2xl space-y-4 shadow-xl">
          <h3 className="font-serif font-bold text-base text-white flex items-center gap-2">
            <Store className="w-4 h-4 text-amber-400" /> Location & Identity
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-400 mb-1 block">Restaurant Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-400 mb-1 block">Primary Phone</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-400 mb-1 block">Physical Address</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-400 mb-1 block">Contact Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-amber-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-400 mb-1 block">Currency Code</label>
              <input
                type="text"
                value={currency}
                onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                maxLength={3}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-400 mb-1 block">Sales Tax Rate (%)</label>
              <input
                type="number"
                step="0.001"
                value={taxRate}
                onChange={(e) => setTaxRate(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-amber-500"
              />
            </div>
          </div>
        </Card>

        {context?.restaurant?.slug && (
          <Card className="p-6 bg-slate-900/90 border-slate-800/90 rounded-2xl space-y-4 shadow-xl">
            <h3 className="font-serif font-bold text-base text-white flex items-center gap-2">
              <Link2 className="w-4 h-4 text-amber-400" /> Customer Ordering &amp; Reservations
            </h3>
            <p className="text-xs text-slate-400">
              Share these links (or a QR code pointing to them) with guests for online/QR ordering and self-service bookings.
            </p>

            {[
              { key: 'order' as const, label: 'Online / QR ordering', path: `/order/${context.restaurant.slug}` },
              { key: 'reserve' as const, label: 'Reservation booking', path: `/reserve/${context.restaurant.slug}` },
            ].map((link) => {
              const fullUrl = typeof window !== 'undefined' ? `${window.location.origin}${link.path}` : link.path
              return (
                <div key={link.key} className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h4 className="font-bold text-xs text-white">{link.label}</h4>
                    <p className="text-xs text-slate-400 mt-0.5 truncate">{fullUrl}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(fullUrl)
                        setCopiedLink(link.key)
                        setTimeout(() => setCopiedLink(null), 1500)
                      }}
                      className="p-2 rounded-lg border border-slate-800 text-slate-300 hover:text-white hover:border-amber-500/50"
                    >
                      {copiedLink === link.key ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                    <a
                      href={link.path}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 rounded-lg border border-slate-800 text-slate-300 hover:text-white hover:border-amber-500/50"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              )
            })}
          </Card>
        )}

        <Card className="p-6 bg-slate-900/90 border-slate-800/90 rounded-2xl space-y-4 shadow-xl">
          <h3 className="font-serif font-bold text-base text-white flex items-center gap-2">
            <Key className="w-4 h-4 text-amber-400" /> Server-Side Integration Status
          </h3>
          <p className="text-xs text-slate-400">
            Live check of environment configuration — not a static list. Add the missing keys to your <code>.env</code> to enable.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {integrationStatus.map((integ) => (
              <div key={integ.name} className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-xs text-white">{integ.name}</h4>
                  <p className="text-xs text-slate-400 mt-0.5">{integ.desc}</p>
                </div>
                <span
                  className={`text-xs font-mono font-bold px-2 py-0.5 rounded border whitespace-nowrap ${
                    integ.configured
                      ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
                      : 'text-slate-400 bg-slate-900 border-slate-800'
                  }`}
                >
                  {integ.configured ? '✓ Configured' : 'Not configured'}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Button type="submit" disabled={saving} className="w-full bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 text-xs py-3 gap-2">
          {saving && <Loader2 className="w-4 h-4 animate-spin" />}
          {saved ? <Check className="w-4 h-4" /> : null}
          {saved ? 'Saved!' : 'Save Settings'}
        </Button>
      </form>
    </div>
  )
}
