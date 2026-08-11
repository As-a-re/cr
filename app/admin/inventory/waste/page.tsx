'use client'

import React, { useEffect, useState } from 'react'
import { Trash2, Plus, TrendingDown, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { getWasteLogs, logWaste } from '@/app/actions/inventory'
import { getDashboardContext } from '@/app/actions/dashboard-context'

type WasteRow = Awaited<ReturnType<typeof getWasteLogs>>[number]
type InventoryItem = Awaited<ReturnType<typeof getDashboardContext>>['inventory'][number]

const REASONS = ['Prep Trim', 'Spoilage / Expired', 'Overcooked / Remake', 'Dropped / Damaged', 'Quality Reject', 'Other']

export default function WasteTrackerPage() {
  const [wasteLogs, setWasteLogs] = useState<WasteRow[]>([])
  const [inventory, setInventory] = useState<InventoryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [addModalOpen, setAddModalOpen] = useState(false)

  const [inventoryItemId, setInventoryItemId] = useState('')
  const [itemName, setItemName] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [unit, setUnit] = useState('kg')
  const [reason, setReason] = useState(REASONS[0])
  const [cost, setCost] = useState('0.00')
  const [saving, setSaving] = useState(false)

  const load = () =>
    Promise.all([getWasteLogs(), getDashboardContext()]).then(([logs, ctx]) => {
      setWasteLogs(logs)
      setInventory(ctx.inventory)
    })

  useEffect(() => {
    load().finally(() => setLoading(false))
  }, [])

  const totalCost = wasteLogs.reduce((acc, w) => acc + parseFloat(w.cost || '0'), 0)

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    const selected = inventory.find((i) => i.id === inventoryItemId)
    const finalName = selected?.itemName || itemName
    if (!finalName.trim()) return
    setSaving(true)
    await logWaste({
      itemName: finalName,
      quantity,
      unit: selected?.unit || unit,
      reason,
      cost,
      inventoryItemId: inventoryItemId || undefined,
    })
    setItemName('')
    setQuantity('1')
    setCost('0.00')
    setSaving(false)
    setAddModalOpen(false)
    load()
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
            <Trash2 className="w-6 h-6 text-amber-400" /> Kitchen Waste Log
          </h1>
          <p className="text-xs text-slate-400 mt-1">Real, saved records of spoilage, prep trim, and remakes — logging deducts from stock automatically.</p>
        </div>

        <Button
          onClick={() => setAddModalOpen(true)}
          className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs gap-1.5 shadow-lg shadow-amber-500/20"
        >
          <Plus className="w-3.5 h-3.5" /> Log Waste
        </Button>
      </div>

      <Card className="p-5 bg-slate-900/80 border-slate-800 rounded-2xl max-w-xs">
        <p className="text-xs text-slate-400 font-medium flex items-center gap-1.5">
          <TrendingDown className="w-3.5 h-3.5 text-rose-400" /> Total Recorded Waste Cost
        </p>
        <h3 className="text-2xl font-bold font-mono text-rose-400 mt-1">${totalCost.toFixed(2)}</h3>
      </Card>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-400 gap-2 text-sm">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading waste log…
        </div>
      ) : wasteLogs.length === 0 ? (
        <Card className="p-10 text-center bg-slate-900/80 border-slate-800/80 rounded-2xl">
          <p className="text-sm text-white">No waste logged yet.</p>
          <p className="text-xs text-slate-400 mt-2">Log a spoilage or prep-trim incident to start tracking loss.</p>
        </Card>
      ) : (
        <Card className="p-6 bg-slate-900/90 border-slate-800 rounded-2xl space-y-4">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 font-mono text-xs uppercase">
                  <th className="py-3 px-3">Item</th>
                  <th className="py-3 px-3">Quantity</th>
                  <th className="py-3 px-3">Reason</th>
                  <th className="py-3 px-3">Cost Impact</th>
                  <th className="py-3 px-3">Logged</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {wasteLogs.map((w) => (
                  <tr key={w.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-3 font-bold text-white">{w.itemName}</td>
                    <td className="py-3 px-3 font-mono text-amber-300">
                      {w.quantity} {w.unit}
                    </td>
                    <td className="py-3 px-3">
                      <span className="bg-slate-800 text-slate-300 px-2 py-0.5 rounded text-xs font-mono">{w.reason}</span>
                    </td>
                    <td className="py-3 px-3 font-mono font-bold text-rose-400">${parseFloat(w.cost || '0').toFixed(2)}</td>
                    <td className="py-3 px-3 text-slate-400 font-mono text-xs">{new Date(w.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {addModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <h3 className="font-serif font-bold text-lg text-white">Log Waste Incident</h3>

            <form onSubmit={handleAdd} className="space-y-3">
              <div>
                <label className="text-xs text-slate-400 mb-1 block">Inventory Item (optional)</label>
                <select
                  value={inventoryItemId}
                  onChange={(e) => setInventoryItemId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white outline-none focus:border-amber-500"
                >
                  <option value="">Not tracked in inventory</option>
                  {inventory.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.itemName}
                    </option>
                  ))}
                </select>
              </div>

              {!inventoryItemId && (
                <div>
                  <label className="text-xs text-slate-400 mb-1 block">Item / Dish Name</label>
                  <input
                    type="text"
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white outline-none focus:border-amber-500"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-400 mb-1 block">Quantity</label>
                  <input
                    type="number"
                    step="0.1"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400 mb-1 block">Unit</label>
                  <input
                    type="text"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-400 mb-1 block">Reason</label>
                <select
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white outline-none focus:border-amber-500"
                >
                  {REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-slate-400 mb-1 block">Cost Impact ($)</label>
                <input
                  type="number"
                  step="0.01"
                  value={cost}
                  onChange={(e) => setCost(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <Button type="button" variant="ghost" onClick={() => setAddModalOpen(false)} className="flex-1 text-slate-400 text-xs">
                  Cancel
                </Button>
                <Button type="submit" disabled={saving} className="flex-1 bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 text-xs">
                  {saving ? 'Saving…' : 'Log Waste'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
