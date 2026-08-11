'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { UtensilsCrossed, Plus, AlertCircle, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { getDashboardContext } from '@/app/actions/dashboard-context'
import { createMenuItem, updateMenuItem } from '@/app/actions/menu'

type MenuItemRow = Awaited<ReturnType<typeof getDashboardContext>>['menu'][number]

const CATEGORIES = ['All', 'Steaks', 'Seafood', 'Mains', 'Appetizers', 'Desserts', 'Cocktails', 'Wine']

export default function MenuManagementPage() {
  const [restaurantId, setRestaurantId] = useState<string | null>(null)
  const [menu, setMenu] = useState<MenuItemRow[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedCategory, setSelectedCategory] = useState<string>('All')

  const [addModalOpen, setAddModalOpen] = useState(false)
  const [name, setName] = useState('')
  const [category, setCategory] = useState('Mains')
  const [price, setPrice] = useState('28.00')
  const [cost, setCost] = useState('7.50')
  const [prepTime, setPrepTime] = useState(15)
  const [description, setDescription] = useState('')
  const [saving, setSaving] = useState(false)

  const load = () =>
    getDashboardContext().then((ctx) => {
      setRestaurantId(ctx.restaurant?.id ?? null)
      setMenu(ctx.menu)
    })

  useEffect(() => {
    load().finally(() => setLoading(false))
  }, [])

  const filteredMenu = selectedCategory === 'All' ? menu : menu.filter((m) => m.category === selectedCategory)

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !restaurantId) return
    setSaving(true)
    await createMenuItem({
      restaurantId,
      name,
      category,
      price,
      cost,
      prepTime,
      description,
    })
    setName('')
    setDescription('')
    setSaving(false)
    setAddModalOpen(false)
    load()
  }

  const toggleAvailability = async (item: MenuItemRow) => {
    setMenu((prev) => prev.map((m) => (m.id === item.id ? { ...m, isAvailable: !m.isAvailable } : m)))
    await updateMenuItem(item.id, { isAvailable: !item.isAvailable })
  }

  if (!loading && !restaurantId) {
    return (
      <Card className="p-10 text-center bg-slate-900/80 border-slate-800/80 rounded-2xl space-y-3">
        <AlertCircle className="w-8 h-8 text-amber-400 mx-auto" />
        <p className="text-sm text-white">You need a restaurant set up before managing a menu.</p>
        <Link href="/onboarding/setup">
          <Button className="bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 text-xs">Set Up Restaurant</Button>
        </Link>
      </Card>
    )
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
            <UtensilsCrossed className="w-6 h-6 text-amber-400" /> Menu Management
          </h1>
          <p className="text-xs text-slate-400 mt-1">Prices, food cost, and availability — live from your database.</p>
        </div>

        <Button
          onClick={() => setAddModalOpen(true)}
          className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs gap-1.5 shadow-lg shadow-amber-500/20"
        >
          <Plus className="w-3.5 h-3.5" /> Add Menu Item
        </Button>
      </div>

      {/* Categories Bar */}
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

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-400 gap-2 text-sm">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading menu…
        </div>
      ) : menu.length === 0 ? (
        <Card className="p-10 text-center bg-slate-900/80 border-slate-800/80 rounded-2xl">
          <p className="text-base font-medium text-white">No menu items yet</p>
          <p className="text-xs text-slate-400 mt-2">Add your first dish to get the menu live</p>
        </Card>
      ) : (
        <Card className="bg-slate-900/80 border-slate-800/80 rounded-2xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 border-b border-slate-800 text-slate-400 font-mono uppercase text-xs">
                <tr>
                  <th className="p-4">Item Name & Category</th>
                  <th className="p-4">Price</th>
                  <th className="p-4">Food Cost</th>
                  <th className="p-4">Profit Margin</th>
                  <th className="p-4">Prep Time</th>
                  <th className="p-4 text-right">Available</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {filteredMenu.map((m) => {
                  const price = parseFloat(m.price)
                  const cost = m.cost ? parseFloat(m.cost) : null
                  const margin = cost !== null && price > 0 ? Math.round(((price - cost) / price) * 100) : null
                  return (
                    <tr key={m.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="p-4">
                        <div className="font-bold text-sm text-white">{m.name}</div>
                        <div className="text-xs text-slate-400 flex items-center gap-2 mt-0.5">
                          <span className="font-mono text-amber-400">{m.category}</span>
                          {m.description ? ` • ${m.description}` : ''}
                        </div>
                      </td>
                      <td className="p-4 font-mono font-bold text-slate-200">${price.toFixed(2)}</td>
                      <td className="p-4 font-mono text-slate-400">{cost !== null ? `$${cost.toFixed(2)}` : '—'}</td>
                      <td className="p-4 font-mono font-bold text-emerald-400">
                        {margin !== null ? `${margin}% Margin` : '—'}
                      </td>
                      <td className="p-4 font-mono text-slate-300">{m.prepTime ? `${m.prepTime} mins` : '—'}</td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => toggleAvailability(m)}
                          className={`text-xs font-mono font-bold px-3 py-1 rounded-full transition-colors ${
                            m.isAvailable
                              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                              : 'bg-red-500/20 text-red-400 border border-red-500/30'
                          }`}
                        >
                          {m.isAvailable ? 'Available' : '86ed / Out'}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Add Item Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <h3 className="font-serif font-bold text-lg text-white">Add New Menu Item</h3>

            <form onSubmit={handleAddSubmit} className="space-y-3">
              <div>
                <label className="text-xs text-slate-400 mb-1 block">Item Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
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
                  <label className="text-xs text-slate-400 mb-1 block">Prep Time (mins)</label>
                  <input
                    type="number"
                    value={prepTime}
                    onChange={(e) => setPrepTime(parseInt(e.target.value) || 10)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-400 mb-1 block">Selling Price ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="text-xs text-slate-400 mb-1 block">Ingredient Cost ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={cost}
                    onChange={(e) => setCost(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-400 mb-1 block">Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white outline-none focus:border-amber-500 resize-none"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <Button type="button" variant="ghost" onClick={() => setAddModalOpen(false)} className="flex-1 text-slate-400 text-xs">
                  Cancel
                </Button>
                <Button type="submit" disabled={saving} className="flex-1 bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 text-xs">
                  {saving ? 'Saving…' : 'Save Item'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
