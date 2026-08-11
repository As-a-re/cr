'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { motion } from 'motion/react'
import {
  Users,
  ShoppingBag,
  AlertTriangle,
  Plus,
  Utensils,
  DollarSign,
  ChefHat,
  Grid,
  Loader2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useCRM } from '@/lib/crm-store'
import { getDashboardContext } from '@/app/actions/dashboard-context'
import { getDashboardMetrics } from '@/app/actions/analytics'

type Context = Awaited<ReturnType<typeof getDashboardContext>>
type Metrics = Awaited<ReturnType<typeof getDashboardMetrics>>

function statusFor(quantity: string, reorderLevel: string | null) {
  const qty = parseFloat(quantity)
  const reorder = reorderLevel ? parseFloat(reorderLevel) : 0
  if (qty <= 0) return 'Critical'
  if (reorder > 0 && qty <= reorder) return 'Low Stock'
  return 'In Stock'
}

export default function AdminDashboardPage() {
  const { activeRole } = useCRM()
  const [context, setContext] = useState<Context | null>(null)
  const [metrics, setMetrics] = useState<Metrics | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getDashboardContext().then(async (ctx) => {
      setContext(ctx)
      if (ctx.restaurant) {
        setMetrics(await getDashboardMetrics(ctx.restaurant.id))
      }
      setLoading(false)
    })
  }, [])

  const tables = context?.tables ?? []
  const orders = context?.orders ?? []
  const waitlist = context?.waitlist ?? []
  const inventory = context?.inventory ?? []
  const reservations = context?.reservations ?? []

  const activeTablesCount = tables.filter((t) => t.status === 'occupied').length
  const totalTablesCount = tables.length
  const occupancyRate = totalTablesCount > 0 ? Math.round((activeTablesCount / totalTablesCount) * 100) : 0

  const openKitchenOrders = orders.filter((o) => o.status === 'kitchen' || o.status === 'pending')
  const lowStockItems = inventory.filter((i) => statusFor(i.quantity, i.reorderLevel) !== 'In Stock')

  const todayStr = new Date().toDateString()
  const todaysReservations = reservations.filter((r) => new Date(r.reservationDate).toDateString() === todayStr)

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-400 gap-2 text-sm">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading dashboard…
      </div>
    )
  }

  if (!context?.restaurant) {
    return (
      <Card className="p-10 text-center bg-slate-900/80 border-slate-800/80 rounded-2xl space-y-3">
        <p className="text-sm text-white">You haven't set up a restaurant yet.</p>
        <Link href="/onboarding/setup">
          <Button className="bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 text-xs">Set Up Restaurant</Button>
        </Link>
      </Card>
    )
  }

  return (
    <div className="space-y-8">
      {/* Top Welcome Banner */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900/90 to-slate-950 border border-slate-800 shadow-xl relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="space-y-1 relative z-10">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
              Live Operations
            </span>
            <span className="text-xs text-slate-400 font-mono">• {activeRole} Portal</span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-serif font-bold text-white tracking-tight">{context.restaurant.name}</h1>
          <p className="text-xs text-slate-400">Real-time floor status, orders, and reservations for your restaurant.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 relative z-10">
          <Link href="/admin/pos">
            <Button size="sm" className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs gap-1.5 shadow-lg shadow-amber-500/20">
              <ShoppingBag className="w-3.5 h-3.5" /> Open Touch POS
            </Button>
          </Link>
          <Link href="/reservations/new">
            <Button size="sm" variant="outline" className="border-slate-700 text-slate-200 hover:bg-slate-800 text-xs gap-1.5">
              <Plus className="w-3.5 h-3.5 text-amber-400" /> New Reservation
            </Button>
          </Link>
          <Link href="/admin/floorplan">
            <Button size="sm" variant="outline" className="border-slate-700 text-slate-200 hover:bg-slate-800 text-xs gap-1.5">
              <Grid className="w-3.5 h-3.5 text-amber-400" /> Floor Plan
            </Button>
          </Link>
        </div>
      </motion.div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            title: 'Total Revenue (Paid)',
            value: `$${metrics?.totalRevenue ?? '0.00'}`,
            sub: metrics ? `${metrics.revenueGrowth} vs last week` : '',
            subColor: 'text-emerald-400',
            icon: DollarSign,
            iconBg: 'bg-amber-500/10 border-amber-500/20 text-amber-400',
          },
          {
            title: 'Floor Occupancy',
            value: `${occupancyRate}%`,
            sub: `${activeTablesCount} of ${totalTablesCount} tables seated`,
            subColor: 'text-slate-400',
            icon: Utensils,
            iconBg: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400',
          },
          {
            title: 'Active Kitchen Tickets',
            value: `${openKitchenOrders.length}`,
            sub: 'View live on the KDS board',
            subColor: 'text-amber-400',
            icon: ChefHat,
            iconBg: 'bg-orange-500/10 border-orange-500/20 text-orange-400',
          },
          {
            title: 'Waitlist Queue',
            value: `${waitlist.length} Parties`,
            sub: 'Waiting or called',
            subColor: 'text-slate-400',
            icon: Users,
            iconBg: 'bg-blue-500/10 border-blue-500/20 text-blue-400',
          },
        ].map((stat, idx) => {
          const Icon = stat.icon
          return (
            <motion.div key={idx} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: idx * 0.1 }} whileHover={{ y: -4 }}>
              <Card className="p-5 bg-slate-900/80 border-slate-800/80 rounded-2xl relative overflow-hidden group hover:border-amber-500/40 transition-all h-full">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-xs text-slate-400 font-medium">{stat.title}</p>
                    <h3 className="text-2xl font-bold text-white mt-1 font-mono">{stat.value}</h3>
                    <p className={`text-xs ${stat.subColor} flex items-center gap-1 mt-2`}>{stat.sub}</p>
                  </div>
                  <div className={`p-3 border rounded-xl ${stat.iconBg}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                </div>
              </Card>
            </motion.div>
          )
        })}
      </div>

      {/* Main Two-Column Telemetry View */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          {/* Floor Seating Live Status */}
          <Card className="p-6 bg-slate-900/80 border-slate-800/80 rounded-2xl">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="font-serif font-bold text-lg text-white flex items-center gap-2">
                  <Grid className="w-4 h-4 text-amber-400" /> Floor Seating Overview
                </h2>
                <p className="text-xs text-slate-400">Live dining room layout status</p>
              </div>
              <Link href="/admin/floorplan">
                <Button variant="ghost" size="sm" className="text-xs text-amber-400 hover:text-amber-300">
                  Full Interactive Floor Map →
                </Button>
              </Link>
            </div>

            {tables.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">No tables set up yet.</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {tables.map((tbl) => (
                  <div
                    key={tbl.id}
                    className={`p-3 rounded-xl border flex flex-col justify-between transition-all ${
                      tbl.status === 'occupied'
                        ? 'bg-amber-500/10 border-amber-500/40 text-amber-200'
                        : tbl.status === 'reserved'
                          ? 'bg-blue-500/10 border-blue-500/40 text-blue-200'
                          : tbl.status === 'cleaning'
                            ? 'bg-orange-500/10 border-orange-500/40 text-orange-200'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold">Table #{tbl.tableNumber}</span>
                      <span className="text-xs font-mono capitalize">{tbl.status}</span>
                    </div>
                    <div className="mt-3 text-center">
                      <p className="text-xs font-mono">{tbl.capacity} Seats</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Active Kitchen Queue Cards */}
          <Card className="p-6 bg-slate-900/80 border-slate-800/80 rounded-2xl">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="font-serif font-bold text-lg text-white flex items-center gap-2">
                  <ChefHat className="w-4 h-4 text-orange-400" /> Active KDS Kitchen Board
                </h2>
                <p className="text-xs text-slate-400">Live line tickets</p>
              </div>
              <Link href="/admin/kds">
                <Button variant="ghost" size="sm" className="text-xs text-amber-400 hover:text-amber-300">
                  Open Kitchen Display →
                </Button>
              </Link>
            </div>

            {openKitchenOrders.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">Kitchen queue is clear.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {openKitchenOrders.slice(0, 4).map((ord) => (
                  <div key={ord.id} className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
                    <div className="flex justify-between items-start border-b border-slate-800/80 pb-2">
                      <div>
                        <span className="text-sm font-bold text-white">#{ord.orderNumber}</span>
                        <p className="text-xs text-slate-400">{ord.table ? `Table #${ord.table.tableNumber}` : 'Takeout'}</p>
                      </div>
                      <span className="text-xs font-mono px-2 py-0.5 bg-amber-500/20 text-amber-300 rounded border border-amber-500/30 uppercase">
                        {ord.status}
                      </span>
                    </div>

                    <div className="space-y-1">
                      {ord.items.map((item: any) => (
                        <div key={item.id} className="flex justify-between text-xs text-slate-300">
                          <span>
                            {item.quantity}x {item.menuItemName}
                          </span>
                          <span className="text-slate-400 font-mono">${(parseFloat(item.price) * item.quantity).toFixed(2)}</span>
                        </div>
                      ))}
                    </div>

                    <div className="pt-2 border-t border-slate-800 flex justify-between items-center text-xs">
                      <span className="text-slate-400">
                        Total: <strong className="text-white">${parseFloat(ord.total).toFixed(2)}</strong>
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Right Column: Reservations & Alerts */}
        <div className="space-y-6">
          <Card className="p-5 bg-slate-900/80 border-slate-800/80 rounded-2xl space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-serif font-bold text-sm text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-amber-400" /> Today's Reservations
              </h3>
              <Link href="/reservations" className="text-xs text-amber-400 hover:underline">
                View All
              </Link>
            </div>

            {todaysReservations.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-2">No reservations booked for today.</p>
            ) : (
              <div className="space-y-3">
                {todaysReservations.slice(0, 5).map((res) => (
                  <div key={res.id} className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-1 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-slate-200">{res.customerName}</span>
                      <span className="text-amber-400 font-mono font-bold capitalize">{res.status}</span>
                    </div>
                    <p className="text-xs text-slate-400">
                      Party of {res.partySize} • {new Date(res.reservationDate).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-5 bg-slate-900/80 border-slate-800/80 rounded-2xl space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="font-serif font-bold text-sm text-white flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" /> Low Stock Warnings
              </h3>
              <Link href="/admin/inventory" className="text-xs text-amber-400 hover:underline">
                View All
              </Link>
            </div>
            {lowStockItems.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-2">All inventory is stocked.</p>
            ) : (
              <div className="space-y-2">
                {lowStockItems.map((inv) => (
                  <div key={inv.id} className="p-2.5 bg-slate-950 border border-slate-800 rounded-lg flex justify-between items-center text-xs">
                    <div>
                      <p className="font-medium text-slate-200">{inv.itemName}</p>
                      {inv.supplier && <p className="text-xs text-slate-400">{inv.supplier}</p>}
                    </div>
                    <span className="font-mono text-red-400 font-bold">
                      {parseFloat(inv.quantity).toFixed(1)} {inv.unit} left
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}
