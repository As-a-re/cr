'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { ArrowLeft, Calendar, Phone, Mail, History, Loader2, MessageSquarePlus, AlertTriangle, RefreshCw, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { AdminShell } from '@/components/admin-shell'
import { getCustomerById, getCustomerInteractions, addInteraction } from '@/app/actions/customers'
import { getReservationsWithCustomer } from '@/app/actions/reservations'
import { getOrdersWithItems } from '@/app/actions/orders'
import { getDashboardContext } from '@/app/actions/dashboard-context'
import { recomputeChurnRisk } from '@/app/actions/churn'

type Customer = Awaited<ReturnType<typeof getCustomerById>>
type Interaction = Awaited<ReturnType<typeof getCustomerInteractions>>[number]
type ReservationRow = Awaited<ReturnType<typeof getReservationsWithCustomer>>[number]
type OrderRow = Awaited<ReturnType<typeof getOrdersWithItems>>[number]

export default function CustomerDetailPage() {
  const params = useParams()
  const customerId = params?.id as string

  const [customer, setCustomer] = useState<Customer | null>(null)
  const [interactions, setInteractions] = useState<Interaction[]>([])
  const [reservations, setReservations] = useState<ReservationRow[]>([])
  const [orders, setOrders] = useState<OrderRow[]>([])
  const [loading, setLoading] = useState(true)
  const [noteText, setNoteText] = useState('')
  const [savingNote, setSavingNote] = useState(false)
  const [recomputing, setRecomputing] = useState(false)

  useEffect(() => {
    let active = true
    async function load() {
      const [customerData, interactionsData, reservationsData, context] = await Promise.all([
        getCustomerById(customerId),
        getCustomerInteractions(customerId),
        getReservationsWithCustomer(),
        getDashboardContext(),
      ])
      if (!active) return
      setCustomer(customerData || null)
      setInteractions(interactionsData)
      setReservations(reservationsData.filter((r) => r.customerId === customerId))
      setOrders(context.orders.filter((o) => o.customerId === customerId))
      setLoading(false)
    }
    load()
    return () => {
      active = false
    }
  }, [customerId])

  const handleAddNote = async () => {
    if (!noteText.trim()) return
    setSavingNote(true)
    await addInteraction(customerId, { type: 'note', notes: noteText.trim() })
    const fresh = await getCustomerInteractions(customerId)
    setInteractions(fresh)
    setNoteText('')
    setSavingNote(false)
  }

  const handleRecomputeRisk = async () => {
    setRecomputing(true)
    try {
      await recomputeChurnRisk()
      const fresh = await getCustomerById(customerId)
      setCustomer(fresh || null)
    } finally {
      setRecomputing(false)
    }
  }

  if (loading) {
    return (
      <AdminShell>
        <div className="flex items-center justify-center py-24 text-slate-400 gap-2 text-sm">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading customer…
        </div>
      </AdminShell>
    )
  }

  if (!customer) {
    return (
      <AdminShell>
        <div className="space-y-4">
          <Link href="/customers">
            <Button variant="ghost" size="sm" className="text-slate-400 hover:text-white text-xs gap-1.5">
              <ArrowLeft className="w-4 h-4" /> Back to Directory
            </Button>
          </Link>
          <Card className="p-10 text-center bg-slate-900/80 border-slate-800/80 rounded-2xl text-slate-400 text-sm">
            Customer not found.
          </Card>
        </div>
      </AdminShell>
    )
  }

  return (
    <AdminShell>
      <div className="space-y-6 animate-in fade-in duration-200">
        <Link href="/customers">
          <Button variant="ghost" size="sm" className="text-slate-400 hover:text-white text-xs gap-1.5">
            <ArrowLeft className="w-4 h-4" /> Back to Directory
          </Button>
        </Link>

        {/* Customer Header Card */}
        <Card className="p-6 bg-slate-900/90 border-slate-800/90 rounded-2xl shadow-xl space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-400 flex items-center justify-center font-bold text-slate-950 text-2xl font-mono shadow-lg shadow-amber-500/20">
                {customer.firstName[0]}
                {customer.lastName[0]}
              </div>
              <div>
                <div className="flex items-center gap-3">
                  <h1 className="font-serif font-bold text-2xl text-white">
                    {customer.firstName} {customer.lastName}
                  </h1>
                  <span
                    className={`text-xs font-mono font-bold px-3 py-1 rounded-full uppercase ${
                      customer.status === 'VIP'
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {customer.status}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 mt-2 font-mono">
                  <span className="flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-amber-400" /> {customer.phone}
                  </span>
                  {customer.email && (
                    <span className="flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5 text-amber-400" /> {customer.email}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Core Metrics Row */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl">
              <p className="text-xs text-slate-400 uppercase font-mono">Lifetime Spend</p>
              <p className="text-xl font-bold font-mono text-amber-400 mt-1">
                ${parseFloat(customer.lifetimeValue || '0').toFixed(2)}
              </p>
            </div>
            <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl">
              <p className="text-xs text-slate-400 uppercase font-mono">Total Visits</p>
              <p className="text-xl font-bold font-mono text-white mt-1">{customer.totalVisits ?? 0} Covers</p>
            </div>
            <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl">
              <p className="text-xs text-slate-400 uppercase font-mono">Last Visit</p>
              <p className="text-sm font-bold font-mono text-slate-200 mt-2">
                {customer.lastVisit ? new Date(customer.lastVisit).toLocaleDateString() : 'No visits yet'}
              </p>
            </div>
          </div>
        </Card>

        {/* Churn / Frequency Insight */}
        <Card className="p-6 bg-slate-900/80 border-slate-800/80 rounded-2xl space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-serif font-bold text-base text-white flex items-center gap-2">
              {customer.churnRisk === 'high' || customer.churnRisk === 'medium' ? (
                <AlertTriangle className="w-4 h-4 text-red-400" />
              ) : (
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
              )}
              Return Likelihood
            </h3>
            <Button
              onClick={handleRecomputeRisk}
              disabled={recomputing}
              variant="outline"
              size="sm"
              className="text-xs gap-1.5 border-slate-800 text-slate-300 hover:text-white"
            >
              {recomputing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
              Recompute
            </Button>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={`text-xs font-mono font-bold px-3 py-1 rounded-full uppercase ${
                customer.churnRisk === 'high'
                  ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                  : customer.churnRisk === 'medium'
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    : customer.churnRisk === 'low'
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      : 'bg-slate-800 text-slate-400'
              }`}
            >
              {customer.churnRisk === 'unknown' ? 'Not enough data yet' : `${customer.churnRisk} risk`}
            </span>
            {customer.churnRisk !== 'unknown' && (
              <span className="text-xs text-slate-500 font-mono">Score {customer.churnScore}/100</span>
            )}
          </div>

          {customer.churnReason ? (
            <p className="text-xs text-slate-300 leading-relaxed">{customer.churnReason}</p>
          ) : (
            <p className="text-xs text-slate-500">
              Run a recompute to see why this guest is (or isn&apos;t) likely to come back, based on their own visit
              pattern, recent reviews, and cancellations.
            </p>
          )}
          {customer.churnUpdatedAt && (
            <p className="text-xs text-slate-600">Last computed {new Date(customer.churnUpdatedAt).toLocaleString()}</p>
          )}
        </Card>

        {/* Visit History & Orders */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6 bg-slate-900/80 border-slate-800/80 rounded-2xl space-y-4">
            <h3 className="font-serif font-bold text-base text-white flex items-center gap-2">
              <History className="w-4 h-4 text-amber-400" /> Dining & Order History
            </h3>
            {orders.length === 0 ? (
              <p className="text-xs text-slate-400 py-4">No recent orders on record.</p>
            ) : (
              <div className="space-y-3">
                {orders.map((ord) => (
                  <div key={ord.id} className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-2 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-white">
                        #{ord.orderNumber}
                        {ord.table ? ` (Table ${ord.table.tableNumber})` : ''}
                      </span>
                      <span className="font-mono font-bold text-amber-400">${parseFloat(ord.total).toFixed(2)}</span>
                    </div>
                    <div className="space-y-1 text-slate-400">
                      {ord.items.map((i) => (
                        <p key={i.id}>
                          {i.quantity}x {i.menuItemName}
                        </p>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-6 bg-slate-900/80 border-slate-800/80 rounded-2xl space-y-4">
            <h3 className="font-serif font-bold text-base text-white flex items-center gap-2">
              <Calendar className="w-4 h-4 text-amber-400" /> Reservations History
            </h3>
            {reservations.length === 0 ? (
              <p className="text-xs text-slate-400 py-4">No reservation history found.</p>
            ) : (
              <div className="space-y-3">
                {reservations.map((res) => (
                  <div
                    key={res.id}
                    className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex justify-between items-center text-xs"
                  >
                    <div>
                      <p className="font-bold text-white">Party of {res.partySize}</p>
                      <p className="text-slate-400">{new Date(res.reservationDate).toLocaleString()}</p>
                    </div>
                    <span className="text-xs font-mono font-bold text-emerald-400 uppercase">{res.status}</span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Notes / Interaction Timeline */}
        <Card className="p-6 bg-slate-900/80 border-slate-800/80 rounded-2xl space-y-4">
          <h3 className="font-serif font-bold text-base text-white flex items-center gap-2">
            <MessageSquarePlus className="w-4 h-4 text-amber-400" /> Notes & Interactions
          </h3>
          <div className="flex gap-2">
            <input
              type="text"
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Add a note about this guest..."
              className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-amber-500"
              onKeyDown={(e) => e.key === 'Enter' && handleAddNote()}
            />
            <Button
              onClick={handleAddNote}
              disabled={savingNote || !noteText.trim()}
              size="sm"
              className="bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 text-xs"
            >
              Add Note
            </Button>
          </div>
          {interactions.length === 0 ? (
            <p className="text-xs text-slate-400 py-2">No interactions logged yet.</p>
          ) : (
            <div className="space-y-2">
              {interactions.map((i) => (
                <div key={i.id} className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-xs">
                  <div className="flex justify-between text-slate-400 mb-1">
                    <span className="uppercase font-mono">{i.type}</span>
                    <span>{new Date(i.createdAt).toLocaleString()}</span>
                  </div>
                  {i.notes && <p className="text-slate-200">{i.notes}</p>}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </AdminShell>
  )
}
