'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import {
  ArrowLeft,
  Calendar,
  Phone,
  Mail,
  History,
  Loader2,
  MessageSquarePlus,
  AlertTriangle,
  RefreshCw,
  ShieldCheck,
  CreditCard,
  Utensils,
  Sparkles,
  Clock,
  UserCheck,
  CheckCircle2,
} from 'lucide-react'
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

  // Automatic classifications
  const ltvNum = parseFloat(customer.lifetimeValue || '0')
  const totalVisitsCount = customer.totalVisits ?? 0
  const autoTags: string[] = []

  if (ltvNum >= 500 || totalVisitsCount >= 5 || customer.status === 'VIP') autoTags.push('VIP Tier')
  if (ltvNum >= 200) autoTags.push('High Spender')
  if (totalVisitsCount >= 2) autoTags.push('Regular Guest')
  else autoTags.push('New Guest')

  if (customer.churnRisk === 'high' || customer.status === 'At-Risk') autoTags.push('At-Risk')
  else autoTags.push('Active Customer')

  // Calculate Last Activity
  let lastActivityText = 'No recorded activity yet'
  let lastActivityDate: Date | null = null

  if (customer.lastVisit) {
    lastActivityDate = new Date(customer.lastVisit)
    lastActivityText = `Visited location on ${lastActivityDate.toLocaleDateString()}`
  }

  if (orders.length > 0) {
    const newestOrder = [...orders].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )[0]
    const orderDate = new Date(newestOrder.createdAt)
    if (!lastActivityDate || orderDate > lastActivityDate) {
      lastActivityDate = orderDate
      lastActivityText = `Placed Order #${newestOrder.orderNumber} ($${parseFloat(newestOrder.total).toFixed(
        2
      )}) on ${orderDate.toLocaleDateString()}`
    }
  }

  if (reservations.length > 0) {
    const newestRes = [...reservations].sort(
      (a, b) => new Date(b.reservationDate).getTime() - new Date(a.reservationDate).getTime()
    )[0]
    const resDate = new Date(newestRes.reservationDate)
    if (!lastActivityDate || resDate > lastActivityDate) {
      lastActivityDate = resDate
      lastActivityText = `Booked Table (Party of ${newestRes.partySize}) on ${resDate.toLocaleDateString()}`
    }
  }

  // Calculate Spend Statistics
  const avgSpendPerOrder =
    orders.length > 0 ? ltvNum / orders.length : ltvNum / Math.max(1, totalVisitsCount)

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
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-serif font-bold text-2xl text-white">
                    {customer.firstName} {customer.lastName}
                  </h1>
                  <div className="flex flex-wrap gap-1.5 ml-2">
                    {autoTags.map((tag) => (
                      <span
                        key={tag}
                        className={`text-xs font-mono font-bold px-3 py-1 rounded-full uppercase ${
                          tag.includes('VIP')
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            : tag.includes('High Spender')
                              ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                              : tag.includes('At-Risk')
                                ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                                : 'bg-slate-800 text-slate-300 border border-slate-700'
                        }`}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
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
                  {customer.loyaltyPoints !== undefined && (
                    <span className="flex items-center gap-1 text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                      <Sparkles className="w-3 h-3 text-amber-400" /> {customer.loyaltyPoints} Loyalty Points
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Core Metrics Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl">
              <p className="text-xs text-slate-400 uppercase font-mono flex items-center gap-1">
                <CreditCard className="w-3.5 h-3.5 text-amber-400" /> Lifetime Spend
              </p>
              <p className="text-xl font-bold font-mono text-amber-400 mt-1">
                ${ltvNum.toFixed(2)}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">Avg ${avgSpendPerOrder.toFixed(2)} / visit</p>
            </div>

            <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl">
              <p className="text-xs text-slate-400 uppercase font-mono flex items-center gap-1">
                <UserCheck className="w-3.5 h-3.5 text-emerald-400" /> Total Visits
              </p>
              <p className="text-xl font-bold font-mono text-white mt-1">{totalVisitsCount} Diners</p>
              <p className="text-[11px] text-slate-400 mt-1">{reservations.length} total reservations</p>
            </div>

            <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl">
              <p className="text-xs text-slate-400 uppercase font-mono flex items-center gap-1">
                <Utensils className="w-3.5 h-3.5 text-amber-400" /> Total Orders
              </p>
              <p className="text-xl font-bold font-mono text-white mt-1">{orders.length} Orders</p>
              <p className="text-[11px] text-slate-400 mt-1">Paystack & POS Verified</p>
            </div>

            <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl">
              <p className="text-xs text-slate-400 uppercase font-mono flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-sky-400" /> Last Visit
              </p>
              <p className="text-sm font-bold font-mono text-slate-200 mt-2">
                {customer.lastVisit ? new Date(customer.lastVisit).toLocaleDateString() : 'No visits yet'}
              </p>
            </div>
          </div>
        </Card>

        {/* Highlighted Last Activity Card */}
        <Card className="p-5 bg-gradient-to-r from-slate-900 via-slate-900 to-amber-950/30 border border-amber-500/20 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-mono uppercase text-amber-400 font-semibold">Last Recorded Activity</p>
              <p className="text-sm font-medium text-white mt-0.5">{lastActivityText}</p>
            </div>
          </div>
          {lastActivityDate && (
            <span className="text-xs font-mono text-slate-400 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800 shrink-0">
              {lastActivityDate.toLocaleString()}
            </span>
          )}
        </Card>

        {/* Churn Risk & AI Sentiment Insight */}
        <Card className="p-6 bg-slate-900/80 border-slate-800/80 rounded-2xl space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-serif font-bold text-base text-white flex items-center gap-2">
              {customer.churnRisk === 'high' || customer.churnRisk === 'medium' ? (
                <AlertTriangle className="w-4 h-4 text-red-400" />
              ) : (
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
              )}
              Return Likelihood & Churn Risk
            </h3>
            <Button
              onClick={handleRecomputeRisk}
              disabled={recomputing}
              variant="outline"
              size="sm"
              className="text-xs gap-1.5 border-slate-800 text-slate-300 hover:text-white"
            >
              {recomputing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
              Recompute Risk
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
              Run a recompute to analyze return probability based on guest visit frequency, average check size, and recent survey sentiment.
            </p>
          )}
          {customer.churnUpdatedAt && (
            <p className="text-xs text-slate-600">Last calculated {new Date(customer.churnUpdatedAt).toLocaleString()}</p>
          )}
        </Card>

        {/* Detailed Sections: Visits, Spend History, Reservations, Orders */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Order & Spend History Section */}
          <Card className="p-6 bg-slate-900/80 border-slate-800/80 rounded-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-serif font-bold text-base text-white flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-amber-400" /> Spend History & Orders
              </h3>
              <span className="text-xs font-mono text-amber-400 font-bold">${ltvNum.toFixed(2)} Total</span>
            </div>

            {orders.length === 0 ? (
              <p className="text-xs text-slate-400 py-4">No order history recorded yet.</p>
            ) : (
              <div className="space-y-3">
                {orders.map((ord) => (
                  <div key={ord.id} className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2 text-xs">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white">
                          Order #{ord.orderNumber}
                        </span>
                        {ord.table && (
                          <span className="text-[11px] text-slate-400 bg-slate-800 px-1.5 py-0.5 rounded">
                            Table {ord.table.tableNumber}
                          </span>
                        )}
                        <span className="text-[10px] font-mono uppercase bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/20">
                          {ord.paymentStatus || 'Paid'}
                        </span>
                      </div>
                      <span className="font-mono font-bold text-amber-400 text-sm">${parseFloat(ord.total).toFixed(2)}</span>
                    </div>

                    <div className="space-y-1 text-slate-400 pl-2 border-l border-slate-800">
                      {ord.items.map((i) => (
                        <p key={i.id} className="flex justify-between">
                          <span>{i.quantity}x {i.menuItemName}</span>
                          <span className="font-mono text-slate-400">${(parseFloat(i.price) * i.quantity).toFixed(2)}</span>
                        </p>
                      ))}
                    </div>

                    <div className="flex justify-between items-center pt-1 text-[11px] text-slate-400">
                      <span className="capitalize">Type: {ord.orderType || 'Dine-In'}</span>
                      <span className="font-mono">{new Date(ord.createdAt).toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Reservations History Section */}
          <Card className="p-6 bg-slate-900/80 border-slate-800/80 rounded-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-serif font-bold text-base text-white flex items-center gap-2">
                <Calendar className="w-4 h-4 text-amber-400" /> Table Reservations History
              </h3>
              <span className="text-xs font-mono text-slate-400">{reservations.length} Bookings</span>
            </div>

            {reservations.length === 0 ? (
              <p className="text-xs text-slate-400 py-4">No reservation history on record.</p>
            ) : (
              <div className="space-y-3">
                {reservations.map((res) => (
                  <div
                    key={res.id}
                    className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2 text-xs"
                  >
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white">Party of {res.partySize} Guests</span>
                        {res.tableNumber && (
                          <span className="text-[11px] text-amber-400 font-mono bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                            Table #{res.tableNumber}
                          </span>
                        )}
                      </div>
                      <span
                        className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded uppercase ${
                          res.status === 'seated'
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : res.status === 'confirmed'
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                              : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {res.status}
                      </span>
                    </div>

                    <p className="text-slate-400 font-mono">
                      {new Date(res.reservationDate).toLocaleString(undefined, {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </p>

                    {res.notes && (
                      <p className="text-amber-300/80 italic text-[11px] bg-slate-900 p-2 rounded border border-slate-800">
                        "{res.notes}"
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Staff Notes / Interaction Timeline */}
        <Card className="p-6 bg-slate-900/80 border-slate-800/80 rounded-2xl space-y-4">
          <h3 className="font-serif font-bold text-base text-white flex items-center gap-2">
            <MessageSquarePlus className="w-4 h-4 text-amber-400" /> Staff Notes & Dietary Preferences
          </h3>
          <div className="flex gap-2">
            <input
              type="text"
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Add dietary restrictions, table preferences, or guest note..."
              className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-amber-500"
              onKeyDown={(e) => e.key === 'Enter' && handleAddNote()}
            />
            <Button
              onClick={handleAddNote}
              disabled={savingNote || !noteText.trim()}
              size="sm"
              className="bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 text-xs px-4"
            >
              Add Note
            </Button>
          </div>
          {interactions.length === 0 ? (
            <p className="text-xs text-slate-400 py-2">No guest notes logged yet.</p>
          ) : (
            <div className="space-y-2">
              {interactions.map((i) => (
                <div key={i.id} className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-xs space-y-1">
                  <div className="flex justify-between text-slate-400 font-mono text-[11px]">
                    <span className="uppercase text-amber-400 font-semibold">{i.type}</span>
                    <span>{new Date(i.createdAt).toLocaleString()}</span>
                  </div>
                  {i.notes && <p className="text-slate-200 leading-relaxed">{i.notes}</p>}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </AdminShell>
  )
}
