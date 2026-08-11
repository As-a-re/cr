'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { Package, Plus, Minus, AlertCircle, Loader2, ClipboardList } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { getDashboardContext } from '@/app/actions/dashboard-context'
import { addInventoryItem, adjustInventoryQuantity } from '@/app/actions/inventory'
import { createPurchaseOrder } from '@/app/actions/purchase-orders'

type InventoryRow = Awaited<ReturnType<typeof getDashboardContext>>['inventory'][number]

const CATEGORIES = ['All', 'Produce', 'Meats', 'Seafood', 'Dairy', 'Dry Goods', 'Beverages']

function statusFor(item: InventoryRow) {
  const qty = parseFloat(item.quantity)
  const reorder = item.reorderLevel ? parseFloat(item.reorderLevel) : 0
  if (qty <= 0) return 'Critical'
  if (reorder > 0 && qty <= reorder) return 'Low Stock'
  return 'In Stock'
}

function countSuppliers(items: { supplier?: string | null }[]) {
  return new Set(items.map((i) => i.supplier || 'Unspecified Supplier')).size
}

export default function InventoryPage() {
  const [restaurantId, setRestaurantId] = useState<string | null>(null)
  const [inventory, setInventory] = useState<InventoryRow[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedCategory, setSelectedCategory] = useState<string>('All')
  const [addModalOpen, setAddModalOpen] = useState(false)

  const [itemName, setItemName] = useState('')
  const [category, setCategory] = useState('Produce')
  const [supplier, setSupplier] = useState('')
  const [quantity, setQuantity] = useState('10')
  const [unit, setUnit] = useState('lbs')
  const [costPerUnit, setCostPerUnit] = useState('0.00')
  const [reorderLevel, setReorderLevel] = useState('5')
  const [saving, setSaving] = useState(false)
  const [creatingPO, setCreatingPO] = useState(false)

  const load = () =>
    getDashboardContext().then((ctx) => {
      setRestaurantId(ctx.restaurant?.id ?? null)
      setInventory(ctx.inventory)
    })

  useEffect(() => {
    load().finally(() => setLoading(false))
  }, [])

  const filteredInventory = selectedCategory === 'All' ? inventory : inventory.filter((i) => i.category === selectedCategory)

  const handleAdjust = async (id: string, delta: number) => {
    setInventory((prev) =>
      prev.map((i) => (i.id === id ? { ...i, quantity: Math.max(0, parseFloat(i.quantity) + delta).toString() } : i))
    )
    await adjustInventoryQuantity(id, delta)
  }

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!itemName.trim() || !restaurantId) return
    setSaving(true)
    await addInventoryItem({
      restaurantId,
      itemName,
      category,
      supplier: supplier || undefined,
      quantity,
      unit,
      costPerUnit,
      reorderLevel,
    })
    setItemName('')
    setSupplier('')
    setSaving(false)
    setAddModalOpen(false)
    load()
  }

  if (!loading && !restaurantId) {
    return (
      <Card className="p-10 text-center bg-slate-900/80 border-slate-800/80 rounded-2xl space-y-3">
        <AlertCircle className="w-8 h-8 text-amber-400 mx-auto" />
        <p className="text-sm text-white">You need a restaurant set up before tracking inventory.</p>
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
            <Package className="w-6 h-6 text-amber-400" /> Inventory Tracking
          </h1>
          <p className="text-xs text-slate-400 mt-1">Live stock levels, reorder alerts, and supplier costs.</p>
        </div>

        <div className="flex gap-2">
          <Link href="/admin/inventory/purchase-orders">
            <Button variant="outline" className="text-xs gap-1.5">
              <ClipboardList className="w-3.5 h-3.5" /> Purchase Orders
            </Button>
          </Link>
          <Button
            onClick={() => setAddModalOpen(true)}
            className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs gap-1.5 shadow-lg shadow-amber-500/20"
          >
            <Plus className="w-3.5 h-3.5" /> Add Inventory Item
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-1.5 bg-slate-900 p-1.5 rounded-xl border border-slate-800 overflow-x-auto">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              selectedCategory === cat ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {!loading && inventory.length > 0 && (() => {
        const lowStock = inventory.filter((i) => statusFor(i) !== 'In Stock')
        if (!lowStock.length) return null
        const suggestions = lowStock.map((i) => {
          const qty = parseFloat(i.quantity)
          const reorder = i.reorderLevel ? parseFloat(i.reorderLevel) : 0
          const suggestedQty = Math.max(reorder * 2 - qty, reorder || 1)
          const cost = i.costPerUnit ? parseFloat(i.costPerUnit) * suggestedQty : 0
          return { ...i, suggestedQty, cost }
        })
        const totalCost = suggestions.reduce((s, i) => s + i.cost, 0)
        return (
          <Card className="p-5 bg-amber-500/5 border-amber-500/30 rounded-2xl space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="font-serif font-bold text-sm text-amber-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4" /> Suggested Reorder ({suggestions.length} item{suggestions.length > 1 ? 's' : ''})
              </h3>
              <div className="flex items-center gap-3">
                {totalCost > 0 && <span className="text-xs font-mono text-slate-300">Est. cost: ${totalCost.toFixed(2)}</span>}
                <Button
                  size="sm"
                  disabled={creatingPO}
                  onClick={async () => {
                    setCreatingPO(true)
                    try {
                      const bySupplier = new Map<string, typeof suggestions>()
                      for (const s of suggestions) {
                        const key = s.supplier || 'Unspecified Supplier'
                        const arr = bySupplier.get(key) || []
                        arr.push(s)
                        bySupplier.set(key, arr)
                      }
                      for (const [supplierName, items] of bySupplier.entries()) {
                        await createPurchaseOrder({
                          supplierName,
                          items: items.map((i) => ({
                            inventoryItemId: i.id,
                            itemName: i.itemName,
                            quantity: i.suggestedQty,
                            unit: i.unit,
                            costPerUnit: i.costPerUnit ? parseFloat(i.costPerUnit) : undefined,
                          })),
                        })
                      }
                      window.location.href = '/admin/inventory/purchase-orders'
                    } finally {
                      setCreatingPO(false)
                    }
                  }}
                  className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs gap-1.5 h-7"
                >
                  {creatingPO ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ClipboardList className="w-3.5 h-3.5" />}
                  Create Purchase Order{countSuppliers(suggestions) > 1 ? 's' : ''}
                </Button>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {suggestions.map((i) => (
                <div key={i.id} className="flex items-center justify-between text-xs bg-slate-950 border border-slate-800 rounded-lg px-3 py-2">
                  <div>
                    <p className="text-white font-medium">{i.itemName}</p>
                    {i.supplier && <p className="text-slate-500">{i.supplier}</p>}
                  </div>
                  <span className="font-mono text-amber-300">
                    +{i.suggestedQty.toFixed(1)} {i.unit}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        )
      })()}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-400 gap-2 text-sm">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading inventory…
        </div>
      ) : inventory.length === 0 ? (
        <Card className="p-10 text-center bg-slate-900/80 border-slate-800/80 rounded-2xl">
          <p className="text-base font-medium text-white">No inventory items yet</p>
          <p className="text-xs text-slate-400 mt-2">Add your first stock item to start tracking</p>
        </Card>
      ) : (
        <Card className="bg-slate-900/80 border-slate-800/80 rounded-2xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 border-b border-slate-800 text-slate-400 font-mono uppercase text-xs">
                <tr>
                  <th className="p-4">Item Name & Category</th>
                  <th className="p-4">Supplier</th>
                  <th className="p-4">In Stock Quantity</th>
                  <th className="p-4">Reorder Point</th>
                  <th className="p-4">Cost / Unit</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Quick Adjust</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {filteredInventory.map((item) => {
                  const status = statusFor(item)
                  return (
                    <tr key={item.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="p-4">
                        <div className="font-bold text-sm text-white">{item.itemName}</div>
                        <span className="text-xs font-mono text-amber-400">{item.category || 'Uncategorized'}</span>
                      </td>
                      <td className="p-4 text-slate-300 font-medium">{item.supplier || '—'}</td>
                      <td className="p-4 font-mono font-bold text-white text-sm">
                        {parseFloat(item.quantity).toFixed(1)} {item.unit}
                      </td>
                      <td className="p-4 font-mono text-slate-400">
                        {item.reorderLevel ? `${parseFloat(item.reorderLevel).toFixed(1)} ${item.unit}` : '—'}
                      </td>
                      <td className="p-4 font-mono text-slate-200">
                        {item.costPerUnit ? `$${parseFloat(item.costPerUnit).toFixed(2)}` : '—'}
                      </td>
                      <td className="p-4">
                        <span
                          className={`text-xs font-mono font-bold px-2.5 py-0.5 rounded-full uppercase ${
                            status === 'Critical'
                              ? 'bg-red-500/20 text-red-400 border border-red-500/30 animate-pulse'
                              : status === 'Low Stock'
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          }`}
                        >
                          {status}
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            size="icon"
                            variant="outline"
                            onClick={() => handleAdjust(item.id, -1)}
                            className="w-7 h-7 border-slate-800 text-slate-300 hover:text-white"
                          >
                            <Minus className="w-3 h-3" />
                          </Button>
                          <Button
                            size="icon"
                            variant="outline"
                            onClick={() => handleAdjust(item.id, 1)}
                            className="w-7 h-7 border-slate-800 text-slate-300 hover:text-white"
                          >
                            <Plus className="w-3 h-3" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {addModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="font-serif font-bold text-lg text-white">Add Inventory Item</h3>

            <form onSubmit={handleAddSubmit} className="space-y-3">
              <div>
                <label className="text-xs text-slate-400 mb-1 block">Item Name</label>
                <input
                  type="text"
                  required
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-400 mb-1 block">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white outline-none focus:border-amber-500"
                  >
                    {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-slate-400 mb-1 block">Supplier</label>
                  <input
                    type="text"
                    value={supplier}
                    onChange={(e) => setSupplier(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white outline-none focus:border-amber-500"
                  />
                </div>
              </div>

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
                    placeholder="lbs, gal, ea..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-400 mb-1 block">Cost / Unit ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={costPerUnit}
                    onChange={(e) => setCostPerUnit(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400 mb-1 block">Reorder Point</label>
                  <input
                    type="number"
                    step="0.1"
                    value={reorderLevel}
                    onChange={(e) => setReorderLevel(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <Button type="button" variant="ghost" onClick={() => setAddModalOpen(false)} className="flex-1 text-slate-400 text-xs">
                  Cancel
                </Button>
                <Button type="submit" disabled={saving} className="flex-1 bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 text-xs">
                  {saving ? 'Saving…' : 'Add Item'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
