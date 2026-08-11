'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { CalendarCheck, ArrowLeft, CheckCircle2, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { AdminShell } from '@/components/admin-shell'
import { getCustomers } from '@/app/actions/customers'
import { getTables, createReservation } from '@/app/actions/reservations'

type Customer = Awaited<ReturnType<typeof getCustomers>>[number]
type TableRow = Awaited<ReturnType<typeof getTables>>[number]

function todayISO() {
  return new Date().toISOString().slice(0, 10)
}

export default function NewReservationPage() {
  const router = useRouter()

  const [customers, setCustomers] = useState<Customer[]>([])
  const [tables, setTables] = useState<TableRow[]>([])
  const [loading, setLoading] = useState(true)

  const [customerId, setCustomerId] = useState('')
  const [tableId, setTableId] = useState('')
  const [partySize, setPartySize] = useState(2)
  const [date, setDate] = useState(todayISO())
  const [time, setTime] = useState('19:30')
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    Promise.all([getCustomers(), getTables()]).then(([c, t]) => {
      setCustomers(c)
      setTables(t)
      setCustomerId(c[0]?.id || '')
      setTableId(t[0]?.id || '')
      setLoading(false)
    })
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!customerId) {
      setError('Add a customer before booking a reservation.')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      const reservationDate = new Date(`${date}T${time}:00`)
      await createReservation({
        customerId,
        reservationDate,
        partySize,
        tableId: tableId || undefined,
        notes: notes || undefined,
      })
      setSuccess(true)
      setTimeout(() => router.push('/reservations'), 1000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create reservation')
      setSubmitting(false)
    }
  }

  return (
    <AdminShell>
      <div className="max-w-3xl mx-auto space-y-6 animate-in fade-in duration-200 py-6">
        <div className="flex items-center justify-between">
          <Link href="/reservations">
            <Button variant="ghost" size="sm" className="text-slate-400 hover:text-white text-xs gap-1.5">
              <ArrowLeft className="w-4 h-4" /> Back to Reservations
            </Button>
          </Link>
          <span className="text-xs font-mono text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-full border border-amber-500/20">
            Live Booking
          </span>
        </div>

        <Card className="p-8 bg-slate-900/90 border-slate-800 rounded-2xl shadow-2xl space-y-6">
          <div>
            <h1 className="font-serif font-bold text-2xl text-white flex items-center gap-2">
              <CalendarCheck className="w-6 h-6 text-amber-400" /> Book New Reservation
            </h1>
            <p className="text-xs text-slate-400 mt-1">Assign a table, party size, and notes — saved directly to your database.</p>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-16 text-slate-400 gap-2 text-sm">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading guests & tables…
            </div>
          ) : success ? (
            <div className="text-center py-8 space-y-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto animate-bounce" />
              <h3 className="font-serif font-bold text-xl text-white">Reservation Confirmed!</h3>
              <p className="text-xs text-slate-400">Redirecting to reservations timeline...</p>
            </div>
          ) : customers.length === 0 ? (
            <div className="text-center py-10 space-y-3">
              <p className="text-sm text-white">You need at least one customer profile before booking a reservation.</p>
              <Link href="/customers/new">
                <Button className="bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 text-xs">
                  Add a Customer
                </Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-400 mb-1.5 block">Select Guest Profile</label>
                  <select
                    value={customerId}
                    onChange={(e) => setCustomerId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-amber-500"
                  >
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.firstName} {c.lastName} ({c.status})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-400 mb-1.5 block">Table Assignment</label>
                  <select
                    value={tableId}
                    onChange={(e) => setTableId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-amber-500"
                  >
                    <option value="">No table assigned yet</option>
                    {tables.map((t) => (
                      <option key={t.id} value={t.id}>
                        Table #{t.tableNumber} {t.section ? `• ${t.section}` : ''} (Cap: {t.capacity})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-400 mb-1.5 block">Party Size</label>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    value={partySize}
                    onChange={(e) => setPartySize(parseInt(e.target.value) || 1)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-400 mb-1.5 block">Date</label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-400 mb-1.5 block">Time Slot</label>
                  <input
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-400 mb-1.5 block">Guest Notes & Special Requests</label>
                <textarea
                  rows={3}
                  placeholder="Anniversary celebration, window seating preference, allergy notes..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white outline-none focus:border-amber-500 resize-none"
                />
              </div>

              <Button
                type="submit"
                disabled={submitting}
                className="w-full bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 text-xs py-3 gap-1.5"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Confirm & Create Reservation
              </Button>
            </form>
          )}
        </Card>
      </div>
    </AdminShell>
  )
}
