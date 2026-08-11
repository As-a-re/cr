'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ShoppingBag, ChefHat, Loader2, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { getDashboardContext } from '@/app/actions/dashboard-context'

type Context = Awaited<ReturnType<typeof getDashboardContext>>

const STATUS_STYLES: Record<string, string> = {
  pending: 'bg-slate-800 text-slate-300 border border-slate-700',
  kitchen: 'bg-orange-500/20 text-orange-300 border border-orange-500/30',
  ready: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30',
  completed: 'bg-blue-500/20 text-blue-300 border border-blue-500/30',
  cancelled: 'bg-red-500/20 text-red-300 border border-red-500/30',
}

const PAYMENT_STYLES: Record<string, string> = {
  unpaid: 'bg-amber-500/20 text-amber-300 border border-amber-500/30',
  paid: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30',
  split: 'bg-purple-500/20 text-purple-300 border border-purple-500/30',
}

export default function OrdersPage() {
  const [context, setContext] = useState<Context | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getDashboardContext()
      .then(setContext)
      .finally(() => setLoading(false))
  }, [])

  const orders = context?.orders ?? []

  const today = new Date().toDateString()
  const ordersToday = orders.filter((o) => new Date(o.createdAt).toDateString() === today)
  const pending = orders.filter((o) => o.status === 'pending' || o.status === 'kitchen').length
  const completedToday = ordersToday.filter((o) => o.status === 'completed').length
  const unpaid = orders.filter((o) => o.paymentStatus === 'unpaid').length
  const revenueToday = ordersToday
    .filter((o) => o.paymentStatus === 'paid')
    .reduce((sum, o) => sum + parseFloat(o.total), 0)

  if (!loading && !context?.restaurant) {
    return (
      <Card className="p-10 text-center bg-slate-900/80 border-slate-800/80 rounded-2xl space-y-3">
        <AlertCircle className="w-8 h-8 text-amber-400 mx-auto" />
        <p className="text-sm text-white">You need a restaurant set up before viewing orders.</p>
        <Link href="/onboarding/setup">
          <Button className="bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 text-xs">Set Up Restaurant</Button>
        </Link>
      </Card>
    )
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
            <ShoppingBag className="w-6 h-6 text-amber-400" /> Orders Management
          </h1>
          <p className="text-xs text-slate-400 mt-1">POS and order tracking across the restaurant floor</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/admin/kds">
            <Button variant="outline" className="border-slate-700 text-slate-300 hover:bg-slate-800 text-xs gap-1.5">
              <ChefHat className="w-3.5 h-3.5" /> Kitchen Display
            </Button>
          </Link>
          <Link href="/admin/pos">
            <Button className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs gap-1.5 shadow-lg shadow-amber-500/20">
              + Create Order
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="p-4 bg-slate-900/80 border-slate-800/80 rounded-2xl">
          <p className="text-xs text-slate-400">Pending Orders</p>
          <p className="text-2xl font-bold text-white mt-1">{pending}</p>
        </Card>
        <Card className="p-4 bg-slate-900/80 border-slate-800/80 rounded-2xl">
          <p className="text-xs text-slate-400">Completed Today</p>
          <p className="text-2xl font-bold text-white mt-1">{completedToday}</p>
        </Card>
        <Card className="p-4 bg-slate-900/80 border-slate-800/80 rounded-2xl">
          <p className="text-xs text-slate-400">Unpaid Orders</p>
          <p className="text-2xl font-bold text-white mt-1">{unpaid}</p>
        </Card>
        <Card className="p-4 bg-slate-900/80 border-slate-800/80 rounded-2xl">
          <p className="text-xs text-slate-400">Today&apos;s Revenue</p>
          <p className="text-2xl font-bold text-amber-400 mt-1">${revenueToday.toFixed(2)}</p>
        </Card>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-400 gap-2 text-sm">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading orders…
        </div>
      ) : orders.length === 0 ? (
        <Card className="p-10 text-center bg-slate-900/80 border-slate-800/80 rounded-2xl">
          <p className="text-base font-medium text-white">No orders yet</p>
          <p className="text-xs text-slate-400 mt-2">Send an order from the POS terminal to get started</p>
          <Link href="/admin/pos">
            <Button className="mt-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs">
              Open POS Terminal
            </Button>
          </Link>
        </Card>
      ) : (
        <Card className="overflow-hidden bg-slate-900/80 border-slate-800/80 rounded-2xl">
          <table className="w-full text-sm">
            <thead className="bg-slate-950/60 border-b border-slate-800">
              <tr>
                <th className="p-4 text-left text-xs font-medium text-slate-400">Order</th>
                <th className="p-4 text-left text-xs font-medium text-slate-400">Table / Customer</th>
                <th className="p-4 text-left text-xs font-medium text-slate-400">Total</th>
                <th className="p-4 text-left text-xs font-medium text-slate-400">Status</th>
                <th className="p-4 text-left text-xs font-medium text-slate-400">Payment</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} className="border-b border-slate-800/60 hover:bg-slate-800/30">
                  <td className="p-4 font-mono text-amber-400 font-semibold">{order.orderNumber}</td>
                  <td className="p-4 text-slate-200">
                    {order.table ? `Table ${order.table.tableNumber}` : order.customerName || 'Walk-in'}
                  </td>
                  <td className="p-4 font-medium text-white">${parseFloat(order.total).toFixed(2)}</td>
                  <td className="p-4">
                    <span className={`px-2 py-1 rounded text-xs capitalize ${STATUS_STYLES[order.status || 'pending'] || ''}`}>
                      {order.status || 'pending'}
                    </span>
                  </td>
                  <td className="p-4">
                    <span className={`px-2 py-1 rounded text-xs capitalize ${PAYMENT_STYLES[order.paymentStatus || 'unpaid'] || ''}`}>
                      {order.paymentStatus || 'unpaid'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  )
}
