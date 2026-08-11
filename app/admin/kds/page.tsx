'use client'

import React, { useEffect, useState } from 'react'
import { ChefHat, Clock, CheckCircle2, Volume2, VolumeX, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { getDashboardContext } from '@/app/actions/dashboard-context'
import { updateOrderItemStatus, updateOrderStatus } from '@/app/actions/orders'

type Context = Awaited<ReturnType<typeof getDashboardContext>>

const URGENT_MINUTES = 15

function elapsedMinutesSeconds(createdAt: Date | string) {
  const diffMs = Date.now() - new Date(createdAt).getTime()
  const totalSeconds = Math.max(0, Math.floor(diffMs / 1000))
  return { minutes: Math.floor(totalSeconds / 60), seconds: totalSeconds % 60 }
}

export default function KitchenDisplayPage() {
  const [context, setContext] = useState<Context | null>(null)
  const [loading, setLoading] = useState(true)
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [, setTick] = useState(0)

  const load = () => getDashboardContext().then(setContext)

  useEffect(() => {
    load().finally(() => setLoading(false))
    const dataInterval = setInterval(load, 15000)
    const clockInterval = setInterval(() => setTick((t) => t + 1), 1000)
    return () => {
      clearInterval(dataInterval)
      clearInterval(clockInterval)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const kitchenOrders = (context?.orders ?? []).filter((o) => o.status !== 'completed' && o.status !== 'cancelled')

  const handleBumpItem = async (orderId: string, itemId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'pending' ? 'cooking' : currentStatus === 'cooking' ? 'ready' : 'served'
    setContext((prev) =>
      prev
        ? {
            ...prev,
            orders: prev.orders.map((o) =>
              o.id === orderId ? { ...o, items: o.items.map((i) => (i.id === itemId ? { ...i, status: nextStatus } : i)) } : o
            ),
          }
        : prev
    )
    await updateOrderItemStatus(itemId, nextStatus)
    load()
  }

  const handleBumpTicket = async (orderId: string) => {
    setContext((prev) => (prev ? { ...prev, orders: prev.orders.map((o) => (o.id === orderId ? { ...o, status: 'ready' } : o)) } : prev))
    await updateOrderStatus(orderId, 'ready')
    load()
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-400 gap-2 text-sm">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading kitchen line…
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
            <ChefHat className="w-6 h-6 text-orange-400" /> Kitchen Display System (KDS)
          </h1>
          <p className="text-xs text-slate-400 mt-1">Live kitchen line tickets and cook timers, synced with your orders.</p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`text-xs gap-1.5 border-slate-700 ${soundEnabled ? 'text-amber-400 border-amber-500/30' : 'text-slate-400'}`}
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>Kitchen Ping Audio {soundEnabled ? 'ON' : 'OFF'}</span>
          </Button>
          <div className="text-xs font-mono bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-lg text-amber-400 font-bold">
            {kitchenOrders.length} Active Tickets
          </div>
        </div>
      </div>

      {kitchenOrders.length === 0 ? (
        <Card className="p-12 bg-slate-900/60 border-slate-800 text-center space-y-3">
          <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
          <h3 className="font-serif font-bold text-lg text-white">Kitchen All Clear!</h3>
          <p className="text-xs text-slate-400">No active kitchen orders in queue right now.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {kitchenOrders.map((ord) => {
            const { minutes, seconds } = elapsedMinutesSeconds(ord.createdAt)
            const isUrgent = minutes >= URGENT_MINUTES
            return (
              <Card
                key={ord.id}
                className={`p-5 bg-slate-900/90 border rounded-2xl flex flex-col justify-between shadow-xl transition-all ${
                  isUrgent ? 'border-red-500/50' : 'border-slate-800'
                }`}
              >
                <div>
                  <div className="flex justify-between items-start border-b border-slate-800 pb-3 mb-3">
                    <div>
                      <span className="text-xs font-mono font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                        #{ord.orderNumber}
                      </span>
                      <h3 className="font-bold text-base text-white mt-1">
                        {ord.table ? `Table #${ord.table.tableNumber}` : 'Takeout'}
                      </h3>
                      {ord.customerName && <p className="text-xs text-slate-400">{ord.customerName}</p>}
                    </div>

                    <div className="text-right">
                      <div className={`flex items-center gap-1 text-xs font-mono font-bold ${isUrgent ? 'text-red-400' : 'text-amber-400'}`}>
                        <Clock className="w-3.5 h-3.5" /> {minutes}m {seconds.toString().padStart(2, '0')}s
                      </div>
                      <span className="text-xs font-mono text-slate-400 capitalize">{ord.status}</span>
                    </div>
                  </div>

                  {ord.notes && (
                    <div className="p-2 bg-amber-500/10 border border-amber-500/20 rounded-lg text-xs text-amber-300 mb-3 italic">
                      Note: {ord.notes}
                    </div>
                  )}

                  <div className="space-y-2">
                    {ord.items.map((item) => (
                      <div
                        key={item.id}
                        className={`p-2.5 rounded-xl border flex justify-between items-center text-xs transition-all ${
                          item.status === 'ready'
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                            : item.status === 'cooking'
                              ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                              : 'bg-slate-950 border-slate-800 text-slate-200'
                        }`}
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-amber-400 text-sm">{item.quantity}x</span>
                            <span className="font-bold">{item.menuItemName}</span>
                          </div>
                          {item.specialInstructions && (
                            <p className="text-xs text-red-400 font-semibold italic">⚠️ {item.specialInstructions}</p>
                          )}
                        </div>

                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleBumpItem(ord.id, item.id, item.status || 'pending')}
                          className="text-xs font-bold h-7 px-2.5 bg-slate-900 border border-slate-800 hover:border-amber-500"
                        >
                          {item.status === 'pending' ? 'Start' : item.status === 'cooking' ? 'Ready ✓' : 'Served'}
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-800 flex gap-2">
                  <Button
                    onClick={() => handleBumpTicket(ord.id)}
                    className="w-full bg-emerald-500 text-slate-950 font-bold hover:bg-emerald-400 text-xs py-2"
                  >
                    Bump Entire Ticket (Ready)
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
