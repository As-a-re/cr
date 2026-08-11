'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { CalendarCheck, Plus, Search, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { AdminShell } from '@/components/admin-shell'
import { getReservationsWithCustomer, updateReservationStatus } from '@/app/actions/reservations'

type ReservationRow = Awaited<ReturnType<typeof getReservationsWithCustomer>>[number]

export default function ReservationsPage() {
  const [reservations, setReservations] = useState<ReservationRow[]>([])
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState<string>('All')
  const [searchQuery, setSearchQuery] = useState('')

  const load = () => getReservationsWithCustomer().then(setReservations)

  useEffect(() => {
    load().finally(() => setLoading(false))
  }, [])

  const handleStatusChange = async (id: string, status: string) => {
    setReservations((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)))
    await updateReservationStatus(id, status)
    load()
  }

  const filteredReservations = reservations.filter((r) => {
    const matchesStatus = filterStatus === 'All' || r.status === filterStatus
    const matchesSearch =
      r.customerName.toLowerCase().includes(searchQuery.toLowerCase()) || r.customerPhone.includes(searchQuery)
    return matchesStatus && matchesSearch
  })

  return (
    <AdminShell>
      <div className="space-y-6 animate-in fade-in duration-200">
        {/* Top Header Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
              <CalendarCheck className="w-6 h-6 text-amber-400" /> Reservation Manager
            </h1>
            <p className="text-xs text-slate-400 mt-1">Live bookings, table assignments, and seating status.</p>
          </div>

          <div className="flex items-center gap-2">
            <Link href="/waitlist">
              <Button variant="outline" size="sm" className="border-slate-700 text-slate-200 text-xs">
                Manage Live Waitlist
              </Button>
            </Link>
            <Link href="/reservations/new">
              <Button size="sm" className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs gap-1.5 shadow-lg shadow-amber-500/20">
                <Plus className="w-3.5 h-3.5" /> Book New Table
              </Button>
            </Link>
          </div>
        </div>

        {/* Filter and Search Bar */}
        <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
          <div className="flex items-center gap-1.5 bg-slate-900 p-1.5 rounded-xl border border-slate-800 flex-wrap">
            {['All', 'confirmed', 'seated', 'completed', 'cancelled'].map((st) => (
              <button
                key={st}
                onClick={() => setFilterStatus(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors ${
                  filterStatus === st ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              placeholder="Search guest or phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:border-amber-500 outline-none"
            />
          </div>
        </div>

        {/* Reservations List */}
        {loading ? (
          <div className="flex items-center justify-center py-20 text-slate-400 gap-2 text-sm">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading reservations…
          </div>
        ) : (
          <div className="space-y-3">
            {filteredReservations.length === 0 ? (
              <Card className="p-12 text-center bg-slate-900/60 border-slate-800 space-y-3">
                <CalendarCheck className="w-8 h-8 text-slate-600 mx-auto" />
                <p className="text-xs text-slate-400">No reservations found matching current filter.</p>
              </Card>
            ) : (
              filteredReservations.map((r) => (
                <Card
                  key={r.id}
                  className="p-5 bg-slate-900/80 border-slate-800/80 rounded-2xl hover:border-amber-500/40 transition-all"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    {/* Guest Info */}
                    <div className="space-y-1">
                      <h3 className="font-bold text-base text-white">{r.customerName}</h3>
                      <p className="text-xs text-slate-400 flex items-center gap-2">
                        <span>{r.customerPhone}</span> • <span>Party of {r.partySize}</span> •{' '}
                        <span className="text-amber-400 font-mono font-bold">
                          Table #{r.tableNumber ?? 'Unassigned'}
                        </span>
                      </p>
                      {r.notes && <p className="text-xs text-slate-400 italic">"{r.notes}"</p>}
                    </div>

                    <div className="text-right font-mono text-xs">
                      <p className="text-amber-400 font-bold text-sm">
                        {new Date(r.reservationDate).toLocaleString(undefined, {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric',
                          hour: 'numeric',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-wrap items-center gap-2 border-t lg:border-t-0 pt-3 lg:pt-0 border-slate-800">
                      {r.status === 'confirmed' && (
                        <Button
                          size="sm"
                          onClick={() => handleStatusChange(r.id, 'seated')}
                          className="bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 text-xs h-8"
                        >
                          Seat Guest
                        </Button>
                      )}
                      {(r.status === 'confirmed' || r.status === 'seated') && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleStatusChange(r.id, r.status === 'seated' ? 'completed' : 'cancelled')}
                          className="border-slate-700 text-slate-300 hover:bg-slate-800 text-xs h-8"
                        >
                          {r.status === 'seated' ? 'Mark Completed' : 'Cancel'}
                        </Button>
                      )}

                      <span
                        className={`text-xs font-mono font-bold px-3 py-1 rounded-full capitalize ${
                          r.status === 'seated'
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : r.status === 'confirmed'
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                              : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {r.status}
                      </span>
                    </div>
                  </div>
                </Card>
              ))
            )}
          </div>
        )}
      </div>
    </AdminShell>
  )
}
