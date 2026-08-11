'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { Users, Search, Plus, ArrowRight, Loader2, AlertTriangle, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { AdminShell } from '@/components/admin-shell'
import { getCustomers } from '@/app/actions/customers'
import { recomputeChurnRisk } from '@/app/actions/churn'

type Customer = Awaited<ReturnType<typeof getCustomers>>[number]

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(true)
  const [recomputing, setRecomputing] = useState(false)
  const [selectedStatus, setSelectedStatus] = useState<string>('All')
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    getCustomers()
      .then(setCustomers)
      .finally(() => setLoading(false))
  }, [])

  const handleRecomputeRisk = async () => {
    setRecomputing(true)
    try {
      await recomputeChurnRisk()
      const fresh = await getCustomers()
      setCustomers(fresh)
    } finally {
      setRecomputing(false)
    }
  }

  const filteredCustomers = customers.filter((c) => {
    const matchesStatus =
      selectedStatus === 'All' ||
      (selectedStatus === 'At-Risk' ? c.status === 'At-Risk' || c.churnRisk === 'high' : c.status === selectedStatus)
    const q = searchQuery.toLowerCase()
    const matchesSearch =
      `${c.firstName} ${c.lastName}`.toLowerCase().includes(q) ||
      c.phone.includes(searchQuery) ||
      (c.email || '').toLowerCase().includes(q)
    return matchesStatus && matchesSearch
  })

  return (
    <AdminShell>
      <div className="space-y-6 animate-in fade-in duration-200">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
              <Users className="w-6 h-6 text-amber-400" /> Customer Profiles & Loyalty
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Lifetime spend tracking, visit history, and status segments — pulled live from your database.
            </p>
          </div>

          <Link href="/customers/new">
            <Button className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs gap-1.5 shadow-lg shadow-amber-500/20">
              <Plus className="w-3.5 h-3.5" /> New Customer Profile
            </Button>
          </Link>
        </div>

        <div className="flex justify-end">
          <Button
            onClick={handleRecomputeRisk}
            disabled={recomputing || customers.length === 0}
            variant="outline"
            size="sm"
            className="text-xs gap-1.5 border-slate-800 text-slate-300 hover:text-white"
          >
            {recomputing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            Recompute churn risk
          </Button>
        </div>

        {/* Segment Tabs and Search */}
        <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
          <div className="flex items-center gap-1.5 bg-slate-900 p-1.5 rounded-xl border border-slate-800 flex-wrap">
            {['All', 'VIP', 'active', 'At-Risk'].map((st) => (
              <button
                key={st}
                onClick={() => setSelectedStatus(st)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors capitalize ${
                  selectedStatus === st
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-slate-200'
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
              placeholder="Search by name, phone, email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:border-amber-500 outline-none"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20 text-slate-400 gap-2 text-sm">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading customers…
          </div>
        ) : customers.length === 0 ? (
          <Card className="p-10 text-center bg-slate-900/80 border-slate-800/80 rounded-2xl">
            <p className="text-base font-medium text-white">No customers yet</p>
            <p className="text-xs text-slate-400 mt-2">Add your first customer profile to start building your CRM</p>
            <Link href="/customers/new">
              <Button className="mt-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs">
                Add Customer
              </Button>
            </Link>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredCustomers.map((c) => (
              <Card
                key={c.id}
                className="p-5 bg-slate-900/80 border-slate-800/80 rounded-2xl hover:border-amber-500/40 transition-all space-y-4 group"
              >
                {/* Card Header */}
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-amber-500/30 to-amber-300/10 border border-amber-500/30 flex items-center justify-center font-bold text-amber-300 text-sm font-mono">
                      {c.firstName[0]}
                      {c.lastName[0]}
                    </div>
                    <div>
                      <h3 className="font-bold text-base text-white group-hover:text-amber-400 transition-colors">
                        {c.firstName} {c.lastName}
                      </h3>
                      <p className="text-xs text-slate-400">{c.phone}</p>
                    </div>
                  </div>

                  <span
                    className={`text-xs font-mono font-bold px-2.5 py-1 rounded-full uppercase ${
                      c.status === 'VIP'
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        : c.status === 'At-Risk'
                          ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                          : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {c.status}
                  </span>
                </div>

                {/* Metrics */}
                <div className="grid grid-cols-2 gap-2 p-3 bg-slate-950 border border-slate-800/80 rounded-xl text-xs font-mono">
                  <div>
                    <p className="text-xs text-slate-400 uppercase">Lifetime Value</p>
                    <p className="font-bold text-amber-400 text-sm mt-0.5">
                      ${parseFloat(c.lifetimeValue || '0').toFixed(2)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400 uppercase">Total Visits</p>
                    <p className="font-bold text-white text-sm mt-0.5">{c.totalVisits ?? 0} Diners</p>
                  </div>
                </div>

                {/* Footer */}
                <div className="pt-3 border-t border-slate-800 flex justify-between items-center text-xs">
                  <span className="text-slate-400">
                    Last Visit: {c.lastVisit ? new Date(c.lastVisit).toLocaleDateString() : 'No visits yet'}
                  </span>
                  <Link href={`/customers/${c.id}`}>
                    <Button size="sm" variant="ghost" className="text-amber-400 hover:text-amber-300 text-xs gap-1 h-7">
                      Full Profile <ArrowRight className="w-3 h-3" />
                    </Button>
                  </Link>
                </div>

                {(c.churnRisk === 'high' || c.churnRisk === 'medium') && c.churnReason && (
                  <div className="flex items-start gap-1.5 text-xs text-red-300/90 bg-red-500/5 border border-red-500/20 rounded-lg px-2.5 py-2">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-red-400" />
                    <span>{c.churnReason}</span>
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  )
}
