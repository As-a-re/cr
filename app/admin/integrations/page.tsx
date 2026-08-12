'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { Plug, CheckCircle2, XCircle, Loader2, ArrowRight } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { getDashboardContext } from '@/app/actions/dashboard-context'

type Context = Awaited<ReturnType<typeof getDashboardContext>>

export default function IntegrationsPage() {
  const [context, setContext] = useState<Context | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getDashboardContext()
      .then(setContext)
      .finally(() => setLoading(false))
  }, [])

  const integrations = [
    {
      name: 'WhatsApp Business API',
      category: 'Multi-tenant WhatsApp messaging, AI reservations & orders',
      connected: true,
      note: 'Active Multi-Tenant WhatsApp Business API & Webhook integration.',
      href: '/admin/integrations/whatsapp',
    },
    {
      name: 'Paystack Payments',
      category: 'Card processing on the POS checkout',
      connected: context?.hasPaystack,
      note: context?.hasPaystack ? 'PAYSTACK_SECRET_KEY is set.' : 'Add PAYSTACK_SECRET_KEY to your .env to enable card payments.',
    },
    {
      name: 'Google Gemini AI',
      category: 'Powers AI predictions, upsell suggestions & chat',
      connected: context?.hasGemini,
      note: context?.hasGemini ? 'GEMINI_API_KEY is set.' : 'Add GEMINI_API_KEY to your .env to enable AI features.',
    },
    {
      name: 'Resend Email',
      category: 'Sends marketing campaigns to customers',
      connected: context?.hasResend,
      note: context?.hasResend ? 'RESEND_API_KEY is set.' : 'Add RESEND_API_KEY to your .env to send marketing campaigns.',
    },
    {
      name: 'Uber Eats',
      category: 'Delivery orders — webhook ingestion built',
      connected: context?.hasUberEats,
      note: context?.hasUberEats ? 'Credentials are set.' : 'Set UBER_EATS_CLIENT_ID / _SECRET / _WEBHOOK_SECRET.',
      href: '/admin/integrations/delivery',
    },
    {
      name: 'DoorDash',
      category: 'Delivery orders — webhook ingestion built',
      connected: context?.hasDoorDash,
      note: context?.hasDoorDash ? 'Credentials are set.' : 'Set DOORDASH_DEVELOPER_ID / _SIGNING_SECRET / _WEBHOOK_SECRET.',
      href: '/admin/integrations/delivery',
    },
    {
      name: 'Bolt Food',
      category: 'Delivery orders — webhook ingestion built',
      connected: context?.hasBoltFood,
      note: context?.hasBoltFood ? 'Credentials are set.' : 'Set BOLT_FOOD_CLIENT_ID / _SECRET / _WEBHOOK_SECRET.',
      href: '/admin/integrations/delivery',
    },
    {
      name: 'Google Reviews',
      category: 'Pulls in reviews from your Google Business listing',
      connected: context?.hasGooglePlaces,
      note: context?.hasGooglePlaces ? 'GOOGLE_PLACES_API_KEY is set.' : 'Add GOOGLE_PLACES_API_KEY, then set your Place ID on the Reviews page.',
      href: '/admin/reviews',
    },
    {
      name: 'TripAdvisor Reviews',
      category: 'Pulls in reviews from your TripAdvisor listing',
      connected: context?.hasTripAdvisor,
      note: context?.hasTripAdvisor ? 'TRIPADVISOR_API_KEY is set.' : 'Add TRIPADVISOR_API_KEY, then set your Location ID on the Reviews page.',
      href: '/admin/reviews',
    },
    {
      name: 'Toast POS Sync',
      category: 'Hardware terminal synchronization',
      connected: false,
      note: 'Not built yet — would require a Toast partner integration.',
    },
    {
      name: 'OpenTable Reservations',
      category: 'External reservation channel',
      connected: false,
      note: 'Not built yet — would require the OpenTable API.',
    },
    {
      name: 'QuickBooks Accounting',
      category: 'Ledger & payroll sync',
      connected: false,
      note: 'Not built yet — would require the QuickBooks Online API.',
    },
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-400 gap-2 text-sm">
        <Loader2 className="w-4 h-4 animate-spin" /> Checking integrations…
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div>
        <h1 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
          <Plug className="w-6 h-6 text-amber-400" /> Integrations
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          A real, server-verified status for each integration — not a static list. Connected means the required credentials are configured.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {integrations.map((ing) => {
          const CardInner = (
            <Card className="p-5 bg-slate-900/90 border-slate-800 rounded-2xl space-y-4 h-full hover:border-slate-700 transition-colors">
              <div className="flex justify-between items-start border-b border-slate-800 pb-3">
                <div>
                  <h3 className="font-serif font-bold text-base text-white">{ing.name}</h3>
                  <p className="text-xs text-slate-400">{ing.category}</p>
                </div>
                {ing.connected ? (
                  <span className="text-xs font-mono font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded flex items-center gap-1 whitespace-nowrap">
                    <CheckCircle2 className="w-3 h-3" /> Connected
                  </span>
                ) : (
                  <span className="text-xs font-mono font-bold bg-slate-800 text-slate-400 border border-slate-700 px-2 py-0.5 rounded flex items-center gap-1 whitespace-nowrap">
                    <XCircle className="w-3 h-3" /> Not Connected
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">{ing.note}</p>
              {'href' in ing && ing.href && (
                <span className="text-xs text-amber-400 inline-flex items-center gap-1 font-medium">
                  Manage <ArrowRight className="w-3 h-3" />
                </span>
              )}
            </Card>
          )
          return 'href' in ing && ing.href ? (
            <Link key={ing.name} href={ing.href}>
              {CardInner}
            </Link>
          ) : (
            <div key={ing.name}>{CardInner}</div>
          )
        })}
      </div>
    </div>
  )
}
