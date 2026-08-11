'use client'

import React, { useEffect, useState } from 'react'
import { Users, Plus, CheckCircle2, Clock, PhoneCall, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { AdminShell } from '@/components/admin-shell'
import {
  getWaitlistWithCustomer,
  addWalkInToWaitlist,
  callWaitlistCustomer,
  seatWaitlistCustomer,
  getTables,
} from '@/app/actions/reservations'

type WaitlistRow = Awaited<ReturnType<typeof getWaitlistWithCustomer>>[number]
type TableRow = Awaited<ReturnType<typeof getTables>>[number]

// Rough queue-time estimate: 12 minutes per party ahead in line. Not a promise, just a heuristic.
const MINUTES_PER_PARTY_AHEAD = 12

export default function WaitlistPage() {
  const [waitlist, setWaitlist] = useState<WaitlistRow[]>([])
  const [tables, setTables] = useState<TableRow[]>([])
  const [loading, setLoading] = useState(true)

  const [addModalOpen, setAddModalOpen] = useState(false)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [partySize, setPartySize] = useState(2)
  const [notes, setNotes] = useState('')

  const [seatModalOpen, setSeatModalOpen] = useState(false)
  const [selectedWaitId, setSelectedWaitId] = useState<string | null>(null)
  const [selectedTableId, setSelectedTableId] = useState<string>('')

  const load = () =>
    Promise.all([getWaitlistWithCustomer(), getTables()]).then(([w, t]) => {
      setWaitlist(w)
      setTables(t)
      if (!selectedTableId && t[0]) setSelectedTableId(t[0].id)
    })

  useEffect(() => {
    load().finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    await addWalkInToWaitlist(name.trim(), phone.trim(), partySize, notes || undefined)
    setName('')
    setPhone('')
    setNotes('')
    setPartySize(2)
    setAddModalOpen(false)
    load()
  }

  const handleCall = async (id: string) => {
    await callWaitlistCustomer(id)
    load()
  }

  const handleSeatSubmit = async () => {
    if (selectedWaitId && selectedTableId) {
      await seatWaitlistCustomer(selectedWaitId, selectedTableId)
      setSeatModalOpen(false)
      setSelectedWaitId(null)
      load()
    }
  }

  const availableTables = tables.filter((t) => t.status === 'available')

  return (
    <AdminShell>
      <div className="space-y-6 animate-in fade-in duration-200">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
              <Users className="w-6 h-6 text-amber-400" /> Walk-In Waitlist Manager
            </h1>
            <p className="text-xs text-slate-400 mt-1">Live queue, saved to your database, with instant table seating.</p>
          </div>

          <Button
            onClick={() => setAddModalOpen(true)}
            className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs gap-1.5 shadow-lg shadow-amber-500/20"
          >
            <Plus className="w-3.5 h-3.5" /> Add Party to Waitlist
          </Button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20 text-slate-400 gap-2 text-sm">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading waitlist…
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {waitlist.length === 0 ? (
              <Card className="col-span-full p-12 text-center bg-slate-900/60 border-slate-800 space-y-3">
                <Users className="w-8 h-8 text-slate-600 mx-auto" />
                <p className="text-xs text-slate-400">Waitlist is currently empty.</p>
              </Card>
            ) : (
              waitlist.map((item, idx) => (
                <Card
                  key={item.id}
                  className={`p-5 bg-slate-900/80 border rounded-2xl space-y-4 transition-all ${
                    item.status === 'called' ? 'border-amber-500/50 bg-amber-500/5' : 'border-slate-800'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-slate-950 text-amber-400 border border-slate-800">
                        Position #{item.position}
                      </span>
                      <h3 className="font-bold text-base text-white mt-1.5">{item.customerName}</h3>
                      <p className="text-xs text-slate-400">
                        {item.phone} • Party of {item.partySize}
                      </p>
                    </div>

                    <div className="text-right">
                      <div className="flex items-center gap-1 text-xs font-mono font-bold text-amber-400">
                        <Clock className="w-3.5 h-3.5" /> ~{idx * MINUTES_PER_PARTY_AHEAD + 10}m wait
                      </div>
                      <span
                        className={`text-xs font-mono capitalize px-2 py-0.5 rounded-full mt-1 inline-block ${
                          item.status === 'called'
                            ? 'bg-amber-500 text-slate-950 font-bold'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                  </div>

                  {item.notes && (
                    <p className="text-xs text-slate-400 italic bg-slate-950 p-2 rounded-lg border border-slate-800">
                      "{item.notes}"
                    </p>
                  )}

                  <div className="pt-3 border-t border-slate-800 flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => handleCall(item.id)}
                      disabled={item.status === 'called'}
                      variant="outline"
                      className="flex-1 border-slate-700 text-slate-200 text-xs h-8 gap-1 disabled:opacity-50"
                    >
                      <PhoneCall className="w-3 h-3 text-amber-400" />
                      {item.status === 'called' ? 'Called' : 'Mark Called'}
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => {
                        setSelectedWaitId(item.id)
                        setSeatModalOpen(true)
                      }}
                      className="flex-1 bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 text-xs h-8"
                    >
                      Seat Guest
                    </Button>
                  </div>
                </Card>
              ))
            )}
          </div>
        )}

        {/* Add Party Modal */}
        {addModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl">
              <h3 className="font-serif font-bold text-lg text-white">Add Walk-in Party to Waitlist</h3>

              <form onSubmit={handleAddSubmit} className="space-y-3">
                <div>
                  <label className="text-xs text-slate-400 mb-1 block">Customer Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="text-xs text-slate-400 mb-1 block">Phone Number</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 (555) 000-0000"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="text-xs text-slate-400 mb-1 block">Party Size</label>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    value={partySize}
                    onChange={(e) => setPartySize(parseInt(e.target.value) || 1)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="text-xs text-slate-400 mb-1 block">Seating Preference / Notes</label>
                  <input
                    type="text"
                    placeholder="Patio prefer, high chair required..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white outline-none focus:border-amber-500"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setAddModalOpen(false)}
                    className="flex-1 text-slate-400 text-xs"
                  >
                    Cancel
                  </Button>
                  <Button type="submit" className="flex-1 bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 text-xs">
                    Add to Queue
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Seat Guest Modal */}
        {seatModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl">
              <h3 className="font-serif font-bold text-lg text-white">Select Floor Table to Seat Party</h3>

              <div className="space-y-3">
                <div>
                  <label className="text-xs text-slate-400 mb-1 block">Available Tables</label>
                  {availableTables.length === 0 ? (
                    <p className="text-xs text-amber-400 bg-amber-500/10 border border-amber-500/30 rounded-lg p-2.5">
                      No tables currently marked available. Seat anyway once one clears.
                    </p>
                  ) : (
                    <select
                      value={selectedTableId}
                      onChange={(e) => setSelectedTableId(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white outline-none focus:border-amber-500"
                    >
                      {availableTables.map((t) => (
                        <option key={t.id} value={t.id}>
                          Table #{t.tableNumber} {t.section ? `• ${t.section}` : ''} (Capacity: {t.capacity})
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="flex gap-2 pt-2">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setSeatModalOpen(false)}
                    className="flex-1 text-slate-400 text-xs"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleSeatSubmit}
                    disabled={!selectedTableId}
                    className="flex-1 bg-emerald-500 text-slate-950 font-bold hover:bg-emerald-400 text-xs disabled:opacity-50"
                  >
                    Confirm Seating
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  )
}
