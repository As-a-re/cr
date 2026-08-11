'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { ClipboardList, ArrowLeft, Loader2, Send, PackageCheck, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { getPurchaseOrders, updatePurchaseOrderStatus } from '@/app/actions/purchase-orders'

type PO = Awaited<ReturnType<typeof getPurchaseOrders>>[number]

const STATUS_STYLES: Record<string, string> = {
  draft: 'bg-slate-800 text-slate-400',
  sent: 'bg-sky-500/15 text-sky-400',
  received: 'bg-emerald-500/15 text-emerald-400',
  cancelled: 'bg-red-500/15 text-red-400',
}

export default function PurchaseOrdersPage() {
  const [orders, setOrders] = useState<PO[]>([])
  const [loading, setLoading] = useState(true)

  const load = () => {
    getPurchaseOrders()
      .then(setOrders)
      .finally(() => setLoading(false))
  }
  useEffect(() => {
    load()
  }, [])

  const handleStatusChange = async (id: string, status: 'sent' | 'received' | 'cancelled') => {
    await updatePurchaseOrderStatus(id, status)
    load()
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div>
        <Link href="/admin/inventory" className="text-xs text-slate-400 hover:text-white inline-flex items-center gap-1 mb-2">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Inventory
        </Link>
        <h1 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
          <ClipboardList className="w-6 h-6 text-amber-400" /> Purchase Orders
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Create orders from the Inventory page's reorder suggestions. Marking one received restocks inventory automatically.
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-400 gap-2 text-sm">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading…
        </div>
      ) : orders.length === 0 ? (
        <Card className="p-10 text-center bg-slate-900/80 border-slate-800/80 rounded-2xl">
          <p className="text-sm text-white">No purchase orders yet</p>
          <p className="text-xs text-slate-400 mt-2">Head to Inventory and create one from a reorder suggestion.</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <Card key={o.id} className="p-5 bg-slate-900/90 border-slate-800 rounded-2xl space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-bold text-white text-sm">{o.supplierName}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{new Date(o.createdAt).toLocaleString()}</p>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${STATUS_STYLES[o.status]}`}>{o.status}</span>
              </div>

              <div className="space-y-1">
                {o.items.map((item) => (
                  <div key={item.id} className="flex justify-between text-xs text-slate-300">
                    <span>
                      {item.itemName} — {item.quantity} {item.unit}
                    </span>
                    {item.costPerUnit > 0 && <span className="font-mono text-slate-500">${(item.costPerUnit * item.quantity).toFixed(2)}</span>}
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                <span className="text-xs font-mono text-amber-400 font-bold">${o.totalCost.toFixed(2)}</span>
                {o.status === 'draft' && (
                  <div className="flex gap-1.5">
                    <Button size="sm" variant="outline" onClick={() => handleStatusChange(o.id, 'sent')} className="text-xs gap-1 h-7">
                      <Send className="w-3 h-3" /> Mark Sent
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleStatusChange(o.id, 'cancelled')} className="text-xs gap-1 h-7 text-red-400 border-red-500/30">
                      <X className="w-3 h-3" /> Cancel
                    </Button>
                  </div>
                )}
                {o.status === 'sent' && (
                  <Button size="sm" onClick={() => handleStatusChange(o.id, 'received')} className="text-xs gap-1 h-7 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold">
                    <PackageCheck className="w-3 h-3" /> Mark Received (restocks inventory)
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
