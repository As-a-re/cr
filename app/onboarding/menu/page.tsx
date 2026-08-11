'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from '@/lib/auth-client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card } from '@/components/ui/card'
import { Plus, Trash2, ArrowRight, Check } from 'lucide-react'
import { getRestaurants } from '@/app/actions/admin'
import { createMenuItem } from '@/app/actions/menu'
import { createTable } from '@/app/actions/reservations'

interface MenuItem {
  id: string
  name: string
  category: string
  price: string
}

interface SetupTable {
  id: string
  tableNumber: number
  capacity: number
  section: string
}

export default function MenuSetupPage() {
  const router = useRouter()
  const [restaurantId, setRestaurantId] = useState<string | null>(null)
  const { data: session, isPending } = useSession()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const [menuItems, setMenuItems] = useState<MenuItem[]>([
    { id: '1', name: '', category: 'Appetizers', price: '' },
  ])

  const [setupTables, setSetupTables] = useState<SetupTable[]>([
    { id: 't1', tableNumber: 1, capacity: 2, section: 'Main Dining' },
    { id: 't2', tableNumber: 2, capacity: 4, section: 'Main Dining' },
    { id: 't3', tableNumber: 3, capacity: 4, section: 'Patio' },
    { id: 't4', tableNumber: 4, capacity: 6, section: 'VIP Room' },
  ])

  useEffect(() => {
    if (!isPending && !session?.user) {
      router.push('/sign-up')
    }
  }, [session, isPending, router])

  const handleItemChange = (id: string, field: string, value: string) => {
    setMenuItems((items) =>
      items.map((item) =>
        item.id === id ? { ...item, [field]: value } : item
      )
    )
  }

  const addMenuItem = () => {
    setMenuItems((items) => [
      ...items,
      { id: Date.now().toString(), name: '', category: 'Entrees', price: '' },
    ])
  }

  const handleTableChange = (id: string, field: keyof SetupTable, value: any) => {
    setSetupTables((tbls) =>
      tbls.map((t) => (t.id === id ? { ...t, [field]: value } : t))
    )
  }

  const addTable = () => {
    const nextNum = setupTables.length ? Math.max(...setupTables.map((t) => t.tableNumber)) + 1 : 1
    setSetupTables((tbls) => [
      ...tbls,
      { id: Date.now().toString(), tableNumber: nextNum, capacity: 4, section: 'Main Dining' },
    ])
  }

  const removeTable = (id: string) => {
    setSetupTables((tbls) => tbls.filter((t) => t.id !== id))
  }

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search)
      setRestaurantId(params.get('restaurantId'))
    }
  }, [])

  const removeMenuItem = (id: string) => {
    setMenuItems((items) => items.filter((item) => item.id !== id))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      // Validate at least one menu item
      const validItems = menuItems.filter((item) => item.name.trim())
      if (validItems.length === 0) {
        setError('Add at least one menu item')
        setLoading(false)
        return
      }

      let resolvedRestaurantId = restaurantId

      if (!resolvedRestaurantId) {
        const restaurant = await getRestaurants()
        resolvedRestaurantId = restaurant[0]?.id
      }
      if (!resolvedRestaurantId) {
        setError('No restaurant found. Please complete the previous step first.')
        setLoading(false)
        return
      }

      for (const item of validItems) {
        await createMenuItem({
          restaurantId: resolvedRestaurantId,
          name: item.name.trim(),
          category: item.category,
          price: (parseFloat(item.price) || 0).toFixed(2),
        }, session?.access_token)
      }

      // Create restaurant tables
      for (const tbl of setupTables) {
        await createTable({
          tableNumber: Number(tbl.tableNumber) || 1,
          capacity: Number(tbl.capacity) || 2,
          section: tbl.section || 'Main Dining',
        }, session?.access_token)
      }

      setSuccess(true)
      setTimeout(() => {
        router.push('/dashboard')
      }, 1500)
    } catch (err) {
      setError('Failed to save menu and tables. Please try again.')
      setLoading(false)
    }
  }

  if (isPending) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-amber-500/20 mb-4">
            <div className="w-8 h-8 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
          </div>
          <p className="text-slate-400">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex flex-col">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/90 backdrop-blur-md">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-tr from-amber-500 to-orange-400 flex items-center justify-center font-bold text-slate-950">
              ⟡
            </div>
            <span className="font-bold text-white">RestaurantOS Setup</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 flex flex-col justify-center">
        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center font-bold text-sm">
                  ✓
                </div>
                <span className="text-sm font-semibold text-slate-300">
                  Restaurant Info
                </span>
              </div>
            </div>
            <div className="flex-1 border-t border-slate-700 mx-4" />
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center font-bold text-sm">
                  2
                </div>
                <span className="text-sm font-semibold text-white">Menu Setup</span>
              </div>
            </div>
            <div className="flex-1 border-t border-slate-700 mx-4" />
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-slate-700 text-slate-400 flex items-center justify-center font-bold text-sm">
                  3
                </div>
                <span className="text-sm text-slate-400">Complete</span>
              </div>
            </div>
          </div>
        </div>

        {/* Form Card */}
        <Card className="bg-slate-900/60 border border-slate-800 p-8 max-w-2xl mx-auto w-full">
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-white mb-2">
              Set Up Your Menu
            </h1>
            <p className="text-slate-400">
              Add your menu items. You can update this anytime in the menu editor.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Menu Items List */}
            <div className="space-y-4">
              {menuItems.map((item, idx) => (
                <Card
                  key={item.id}
                  className="bg-slate-800/40 border-slate-700 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <p className="text-sm font-semibold text-slate-300">
                      Item {idx + 1}
                    </p>
                    {menuItems.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeMenuItem(item.id)}
                        disabled={loading}
                        className="text-red-400 hover:text-red-300 disabled:opacity-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="space-y-3">
                    {/* Item Name */}
                    <div>
                      <Label
                        htmlFor={`name-${item.id}`}
                        className="text-xs text-slate-300"
                      >
                        Item Name
                      </Label>
                      <Input
                        id={`name-${item.id}`}
                        placeholder="e.g., Grilled Salmon"
                        value={item.name}
                        onChange={(e) =>
                          handleItemChange(item.id, 'name', e.target.value)
                        }
                        disabled={loading}
                        className="bg-slate-800/50 border-slate-700 text-white placeholder:text-slate-400 text-sm"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      {/* Category */}
                      <div>
                        <Label
                          htmlFor={`category-${item.id}`}
                          className="text-xs text-slate-300"
                        >
                          Category
                        </Label>
                        <select
                          id={`category-${item.id}`}
                          value={item.category}
                          onChange={(e) =>
                            handleItemChange(
                              item.id,
                              'category',
                              e.target.value
                            )
                          }
                          disabled={loading}
                          className="w-full bg-slate-800/50 border border-slate-700 text-white rounded px-2 py-1.5 text-sm"
                        >
                          <option>Appetizers</option>
                          <option>Entrees</option>
                          <option>Sides</option>
                          <option>Desserts</option>
                          <option>Beverages</option>
                        </select>
                      </div>

                      {/* Price */}
                      <div>
                        <Label
                          htmlFor={`price-${item.id}`}
                          className="text-xs text-slate-300"
                        >
                          Price
                        </Label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                            $
                          </span>
                          <Input
                            id={`price-${item.id}`}
                            placeholder="0.00"
                            type="number"
                            step="0.01"
                            min="0"
                            value={item.price}
                            onChange={(e) =>
                              handleItemChange(item.id, 'price', e.target.value)
                            }
                            disabled={loading}
                            className="bg-slate-800/50 border-slate-700 text-white placeholder:text-slate-400 text-sm pl-7"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>

            {/* Add Item Button */}
            <Button
              type="button"
              variant="outline"
              onClick={addMenuItem}
              disabled={loading}
              className="w-full border-slate-700 text-slate-300 hover:bg-slate-800 gap-2"
            >
              <Plus className="w-4 h-4" />
              Add Another Item
            </Button>

            {/* Table Setup Section */}
            <div className="pt-6 border-t border-slate-800 space-y-4">
              <div>
                <h3 className="text-lg font-bold text-white">Initial Table & Floorplan Setup</h3>
                <p className="text-xs text-slate-400">
                  Configure dining tables for your restaurant floorplan. You can also edit or add more tables anytime in Floor Plan settings.
                </p>
              </div>

              <div className="space-y-3">
                {setupTables.map((tbl) => (
                  <div key={tbl.id} className="p-3 bg-slate-800/40 border border-slate-700/80 rounded-xl flex items-center justify-between gap-3">
                    <div className="grid grid-cols-3 gap-2 flex-1">
                      <div>
                        <Label className="text-[11px] text-slate-400">Table #</Label>
                        <Input
                          type="number"
                          value={tbl.tableNumber}
                          onChange={(e) => handleTableChange(tbl.id, 'tableNumber', parseInt(e.target.value) || 1)}
                          className="bg-slate-900 border-slate-700 text-white text-xs h-8"
                        />
                      </div>
                      <div>
                        <Label className="text-[11px] text-slate-400">Seats Capacity</Label>
                        <Input
                          type="number"
                          value={tbl.capacity}
                          onChange={(e) => handleTableChange(tbl.id, 'capacity', parseInt(e.target.value) || 2)}
                          className="bg-slate-900 border-slate-700 text-white text-xs h-8"
                        />
                      </div>
                      <div>
                        <Label className="text-[11px] text-slate-400">Section</Label>
                        <Input
                          value={tbl.section}
                          onChange={(e) => handleTableChange(tbl.id, 'section', e.target.value)}
                          placeholder="e.g. Main Dining, Patio"
                          className="bg-slate-900 border-slate-700 text-white text-xs h-8"
                        />
                      </div>
                    </div>
                    {setupTables.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeTable(tbl.id)}
                        className="text-red-400 hover:text-red-300 p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <Button
                type="button"
                variant="outline"
                onClick={addTable}
                className="w-full border-slate-700 text-slate-300 hover:bg-slate-800 gap-2 text-xs"
              >
                <Plus className="w-3.5 h-3.5" /> Add Table
              </Button>
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4">
                <p className="text-sm text-red-300">{error}</p>
              </div>
            )}

            {/* Success Message */}
            {success && (
              <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-4 flex items-start gap-3">
                <Check className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-emerald-300">
                  Menu saved! Completing setup...
                </p>
              </div>
            )}

            {/* Buttons */}
            <div className="flex gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push('/onboarding/setup')}
                disabled={loading}
                className="border-slate-700 text-slate-300 hover:bg-slate-800"
              >
                Back
              </Button>
              <Button
                type="submit"
                disabled={loading}
                className="flex-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold py-2.5 gap-2"
              >
                {loading ? 'Saving...' : 'Complete Setup'}
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>

            {/* Skip Option */}
            <p className="text-center text-sm text-slate-400">
              Add menu items later{' '}
              <button
                type="button"
                onClick={() => router.push('/dashboard')}
                className="text-amber-400 hover:text-amber-300 font-medium"
              >
                Skip for now
              </button>
            </p>
          </form>
        </Card>
      </main>
    </div>
  )
}
