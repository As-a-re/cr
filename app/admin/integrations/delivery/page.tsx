'use client'

import React, { useEffect, useState } from 'react'
import { Truck, CheckCircle2, XCircle, Loader2, Copy, Check, AlertTriangle } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { getDashboardContext } from '@/app/actions/dashboard-context'
import { getDeliveryWebhookLogs, getDeliveryOrderStats } from '@/app/actions/delivery-integrations'

type Context = Awaited<ReturnType<typeof getDashboardContext>>
type Logs = Awaited<ReturnType<typeof getDeliveryWebhookLogs>>
type Stats = Awaited<ReturnType<typeof getDeliveryOrderStats>>

const PLATFORMS = [
  {
    key: 'uber_eats',
    name: 'Uber Eats',
    path: 'uber-eats',
    envVars: ['UBER_EATS_CLIENT_ID', 'UBER_EATS_CLIENT_SECRET', 'UBER_EATS_WEBHOOK_SECRET'],
    connectedKey: 'hasUberEats' as const,
  },
  {
    key: 'doordash',
    name: 'DoorDash',
    path: 'doordash',
    envVars: ['DOORDASH_DEVELOPER_ID', 'DOORDASH_SIGNING_SECRET', 'DOORDASH_WEBHOOK_SECRET'],
    connectedKey: 'hasDoorDash' as const,
  },
  {
    key: 'bolt_food',
    name: 'Bolt Food',
    path: 'bolt-food',
    envVars: ['BOLT_FOOD_CLIENT_ID', 'BOLT_FOOD_CLIENT_SECRET', 'BOLT_FOOD_WEBHOOK_SECRET'],
    connectedKey: 'hasBoltFood' as const,
  },
]

export default function DeliveryIntegrationsPage() {
  const [context, setContext] = useState<Context | null>(null)
  const [logs, setLogs] = useState<Logs>([])
  const [stats, setStats] = useState<Stats>([])
  const [loading, setLoading] = useState(true)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [origin, setOrigin] = useState('')

  useEffect(() => {
    setOrigin(window.location.origin)
    Promise.all([getDashboardContext(), getDeliveryWebhookLogs(30), getDeliveryOrderStats(30)]).then(([ctx, l, s]) => {
      setContext(ctx)
      setLogs(l)
      setStats(s)
      setLoading(false)
    })
  }, [])

  if (loading || !context) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-400 gap-2 text-sm">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading…
      </div>
    )
  }

  const restaurantId = context.restaurant?.id

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div>
        <h1 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
          <Truck className="w-6 h-6 text-amber-400" /> Delivery Integrations
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Register these webhook URLs in each platform's developer portal, then add their credentials to your .env.
          Orders will start flowing into Orders/KDS automatically — no other setup needed.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {PLATFORMS.map((p) => {
          const connected = context[p.connectedKey]
          const webhookUrl = restaurantId ? `${origin}/api/webhooks/${p.path}/${restaurantId}` : ''
          const platformStats = stats.find((s) => s.platform === p.key)
          return (
            <Card key={p.key} className="p-5 bg-slate-900/90 border-slate-800 rounded-2xl space-y-3">
              <div className="flex justify-between items-start border-b border-slate-800 pb-3">
                <h3 className="font-serif font-bold text-base text-white">{p.name}</h3>
                {connected ? (
                  <span className="text-xs font-mono font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded flex items-center gap-1 whitespace-nowrap">
                    <CheckCircle2 className="w-3 h-3" /> Connected
                  </span>
                ) : (
                  <span className="text-xs font-mono font-bold bg-slate-800 text-slate-400 border border-slate-700 px-2 py-0.5 rounded flex items-center gap-1 whitespace-nowrap">
                    <XCircle className="w-3 h-3" /> Not Connected
                  </span>
                )}
              </div>

              <div>
                <p className="text-xs text-slate-500 mb-1">Webhook URL</p>
                <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2">
                  <code className="text-xs text-slate-300 truncate flex-1">{webhookUrl || 'Set up a restaurant first'}</code>
                  {webhookUrl && (
                    <button
                      onClick={() => {
                        navigator.clipboard?.writeText(webhookUrl)
                        setCopiedKey(p.key)
                        setTimeout(() => setCopiedKey(null), 1200)
                      }}
                      className="text-slate-400 hover:text-white shrink-0"
                    >
                      {copiedKey === p.key ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  )}
                </div>
              </div>

              <div>
                <p className="text-xs text-slate-500 mb-1">Required env vars</p>
                <div className="space-y-0.5">
                  {p.envVars.map((v) => (
                    <code key={v} className="block text-xs text-slate-400">
                      {v}
                    </code>
                  ))}
                </div>
              </div>

              {platformStats && (
                <div className="pt-2 border-t border-slate-800 text-xs text-slate-400">
                  {platformStats.orderCount} orders · ${platformStats.revenue.toFixed(2)} (30d)
                </div>
              )}
            </Card>
          )
        })}
      </div>

      <Card className="p-5 bg-amber-500/5 border-amber-500/30 rounded-2xl space-y-2">
        <h3 className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
          <AlertTriangle className="w-3.5 h-3.5" /> Before going live
        </h3>
        <p className="text-xs text-slate-300">
          Each platform's webhook payload shape is confirmed against their commonly documented format, not a live sandbox test —
          partner APIs like these are versioned and access is provisioned per-account. The first delivery order from each
          platform is the real test; check the log below, and if a payload doesn't parse, the field mapping lives in one
          function per platform (<code className="text-amber-300">app/api/webhooks/&lt;platform&gt;/[restaurantId]/route.ts</code>) —
          nothing else needs to change to fix it.
        </p>
      </Card>

      <Card className="p-5 bg-slate-900/80 border-slate-800 rounded-2xl">
        <h3 className="font-serif font-bold text-sm text-white mb-3">Recent Webhook Activity</h3>
        {logs.length === 0 ? (
          <p className="text-xs text-slate-500">No webhook events received yet.</p>
        ) : (
          <div className="space-y-1.5">
            {logs.map((l) => (
              <div key={l.id} className="flex items-center justify-between text-xs bg-slate-950 border border-slate-800 rounded-lg px-3 py-2">
                <div className="flex items-center gap-2">
                  <span className="capitalize text-white font-medium">{l.platform.replace('_', ' ')}</span>
                  {l.eventType && <span className="text-slate-500">{l.eventType}</span>}
                  {l.externalOrderId && <span className="text-slate-600 font-mono">#{l.externalOrderId}</span>}
                </div>
                <div className="flex items-center gap-2">
                  {l.errorMessage && <span className="text-red-400 max-w-xs truncate" title={l.errorMessage}>{l.errorMessage}</span>}
                  <span
                    className={`px-1.5 py-0.5 rounded font-medium ${
                      l.status === 'processed'
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : l.status === 'error'
                          ? 'bg-red-500/15 text-red-400'
                          : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {l.status}
                  </span>
                  <span className="text-slate-600">{new Date(l.createdAt).toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
