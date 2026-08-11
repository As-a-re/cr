'use client'

import React, { useState, useEffect, Suspense } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import {
  ShoppingBag,
  Sparkles,
  Search,
  Plus,
  Minus,
  CreditCard,
  CheckCircle2,
  X,
  Loader2,
  AlertCircle,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { getDashboardContext } from '@/app/actions/dashboard-context'
import { createOrder } from '@/app/actions/orders'
import { markPaidOffline } from '@/app/actions/payments'

type Context = Awaited<ReturnType<typeof getDashboardContext>>
type MenuItemRow = Context['menu'][number]

const CATEGORIES = ['All', 'Steaks', 'Seafood', 'Mains', 'Appetizers', 'Desserts', 'Wine', 'Cocktails']

function POSTerminalContent() {
  const searchParams = useSearchParams()
  const tableIdParam = searchParams.get('tableId')

  const [context, setContext] = useState<Context | null>(null)
  const [loading, setLoading] = useState(true)

  const [selectedCategory, setSelectedCategory] = useState<string>('All')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedTableId, setSelectedTableId] = useState<string>(tableIdParam || '')
  const [selectedCustId, setSelectedCustId] = useState<string>('')

  const [cartItems, setCartItems] = useState<Array<{ menuItem: MenuItemRow; quantity: number; notes: string }>>([])

  const [aiUpsellOpen, setAiUpsellOpen] = useState(false)
  const [aiSuggestions, setAiSuggestions] = useState<any[]>([])
  const [loadingAi, setLoadingAi] = useState(false)

  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false)
  const [paymentSuccess, setPaymentSuccess] = useState(false)
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<'cash' | 'comp' | 'other'>('cash')
  const [createdOrderId, setCreatedOrderId] = useState<string | null>(null)
  const [createdOrderNumber, setCreatedOrderNumber] = useState<number | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    getDashboardContext().then((ctx) => {
      setContext(ctx)
      setSelectedTableId(tableIdParam || ctx.tables[0]?.id || '')
      setSelectedCustId(ctx.customers[0]?.id || '')
      setLoading(false)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const menu = context?.menu ?? []
  const tables = context?.tables ?? []
  const customers = context?.customers ?? []

  const filteredMenu = menu.filter((item) => {
    const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory
    const q = searchQuery.toLowerCase()
    const matchesSearch = item.name.toLowerCase().includes(q) || (item.description || '').toLowerCase().includes(q)
    return matchesCategory && matchesSearch && item.isAvailable
  })

  const addToCart = (menuItem: MenuItemRow) => {
    setCartItems((prev) => {
      const existing = prev.find((i) => i.menuItem.id === menuItem.id)
      if (existing) {
        return prev.map((i) => (i.menuItem.id === menuItem.id ? { ...i, quantity: i.quantity + 1 } : i))
      }
      return [...prev, { menuItem, quantity: 1, notes: '' }]
    })
  }

  const updateQty = (id: string, delta: number) => {
    setCartItems((prev) => prev.map((i) => (i.menuItem.id === id ? { ...i, quantity: i.quantity + delta } : i)).filter((i) => i.quantity > 0))
  }

  const subtotal = cartItems.reduce((acc, i) => acc + (parseFloat(String(i.menuItem.price || '0')) || 0) * i.quantity, 0)
  const tax = subtotal * 0.08875
  const total = subtotal + tax

  const handleFetchAiUpsell = async () => {
    setLoadingAi(true)
    setAiUpsellOpen(true)
    try {
      const res = await fetch('/api/ai/crm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'upsellSuggestions',
          payload: {
            itemsInCart: cartItems.map((i) => i.menuItem.name),
            customerPreferences: customers.find((c) => c.id === selectedCustId),
          },
        }),
      })
      const data = await res.json()
      setAiSuggestions(data.suggestions || [])
    } catch (e) {
      console.error(e)
    } finally {
      setLoadingAi(false)
    }
  }

  const handleSendToKitchen = async () => {
    if (cartItems.length === 0 || !context?.restaurant) return
    setSubmitting(true)
    const result = await createOrder({
      restaurantId: context.restaurant.id,
      tableId: selectedTableId || undefined,
      customerId: selectedCustId || undefined,
      items: cartItems.map((ci) => ({
        menuItemId: ci.menuItem.id,
        quantity: ci.quantity,
        specialInstructions: ci.notes || undefined,
      })),
    })
    setCreatedOrderId(result.id)
    setSubmitting(false)
    setCheckoutModalOpen(true)
  }

  const handleProcessPayment = async () => {
    if (createdOrderId) {
      await markPaidOffline(createdOrderId, selectedPaymentMethod)
    }
    setPaymentSuccess(true)
  }

  const handleResetPos = () => {
    setCartItems([])
    setCheckoutModalOpen(false)
    setPaymentSuccess(false)
    setCreatedOrderId(null)
    getDashboardContext().then(setContext)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-400 gap-2 text-sm">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading POS terminal…
      </div>
    )
  }

  if (!context?.restaurant) {
    return (
      <Card className="p-10 text-center bg-slate-900/80 border-slate-800/80 rounded-2xl space-y-3">
        <AlertCircle className="w-8 h-8 text-amber-400 mx-auto" />
        <p className="text-sm text-white">You need a restaurant set up before taking orders.</p>
        <Link href="/onboarding/setup">
          <Button className="bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 text-xs">Set Up Restaurant</Button>
        </Link>
      </Card>
    )
  }

  if (menu.length === 0) {
    return (
      <Card className="p-10 text-center bg-slate-900/80 border-slate-800/80 rounded-2xl space-y-3">
        <ShoppingBag className="w-8 h-8 text-slate-600 mx-auto" />
        <p className="text-sm text-white">Your menu is empty.</p>
        <Link href="/admin/menu">
          <Button className="bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 text-xs">Add Menu Items</Button>
        </Link>
      </Card>
    )
  }

  return (
    <div className="h-[calc(100vh-6rem)] flex flex-col lg:flex-row gap-6 animate-in fade-in duration-200">
      {/* Left Column: Menu Items Catalog */}
      <div className="flex-1 flex flex-col min-w-0 space-y-4 overflow-hidden">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="flex items-center gap-2 bg-slate-900 p-1.5 rounded-xl border border-slate-800 overflow-x-auto">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  selectedCategory === cat ? 'bg-amber-500 text-slate-950 font-bold shadow' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              placeholder="Search dishes, drinks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-black placeholder-slate-500 focus:border-amber-500 outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pr-1 custom-scrollbar">
          {filteredMenu.map((m) => (
            <Card
              key={m.id}
              onClick={() => addToCart(m)}
              className="p-4 bg-slate-900/80 border-slate-800/80 rounded-2xl hover:border-amber-500/50 cursor-pointer transition-all hover:scale-[1.02] flex flex-col justify-between group"
            >
              <div>
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-slate-950 text-slate-400 border border-slate-800">
                  {m.category}
                </span>
                <h3 className="font-bold text-sm text-white group-hover:text-amber-400 transition-colors mt-1.5">{m.name}</h3>
                {m.description && <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-snug">{m.description}</p>}
              </div>
              <div className="mt-3 pt-3 border-t border-slate-800/80 flex justify-between items-center">
                <span className="text-sm font-bold font-mono text-white">${parseFloat(m.price).toFixed(2)}</span>
                {m.prepTime && <span className="text-xs font-mono text-slate-400">{m.prepTime}m prep</span>}
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Right Column: Active Ticket & Order Cart */}
      <Card className="w-full lg:w-96 bg-slate-900/90 border-slate-800/90 rounded-2xl p-5 flex flex-col shadow-2xl">
        <div className="space-y-3 pb-4 border-b border-slate-800">
          <div className="flex items-center justify-between">
            <h2 className="font-serif font-bold text-base text-white flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-amber-400" /> Touch POS Ticket
            </h2>
            <span className="text-xs font-mono text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
              Live Order
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-slate-400 uppercase font-semibold block mb-1">Table</label>
              <select
                value={selectedTableId}
                onChange={(e) => setSelectedTableId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 outline-none focus:border-amber-500"
              >
                <option value="">Walk-in / No table</option>
                {tables.map((t) => (
                  <option key={t.id} value={t.id}>
                    Table #{t.tableNumber} {t.section ? `(${t.section})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs text-slate-400 uppercase font-semibold block mb-1">Customer</label>
              <select
                value={selectedCustId}
                onChange={(e) => setSelectedCustId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 outline-none focus:border-amber-500"
              >
                <option value="">Guest (no profile)</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.firstName} {c.lastName}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="py-3 border-b border-slate-800">
          <Button
            onClick={handleFetchAiUpsell}
            disabled={cartItems.length === 0}
            className="w-full bg-gradient-to-r from-amber-500/20 to-orange-500/20 text-amber-300 border border-amber-500/40 text-xs font-semibold hover:from-amber-500/30 hover:to-orange-500/30 flex items-center justify-center gap-1.5 py-1.5"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>AI Upsell Suggestions</span>
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto py-3 space-y-2.5 custom-scrollbar">
          {cartItems.length === 0 ? (
            <div className="text-center py-12 text-slate-400 space-y-2">
              <ShoppingBag className="w-8 h-8 text-slate-700 mx-auto" />
              <p className="text-xs">Ticket empty. Tap any menu item on the left to add.</p>
            </div>
          ) : (
            cartItems.map((ci) => (
              <div key={ci.menuItem.id} className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-bold text-xs text-white">{ci.menuItem.name}</h4>
                    <span className="text-xs font-mono text-slate-400">${parseFloat(ci.menuItem.price).toFixed(2)} each</span>
                  </div>
                  <span className="font-bold font-mono text-xs text-amber-400">
                    ${(parseFloat(ci.menuItem.price) * ci.quantity).toFixed(2)}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-lg px-2 py-0.5">
                    <button onClick={() => updateQty(ci.menuItem.id, -1)} className="text-slate-400 hover:text-white">
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-xs font-bold font-mono text-white px-1">{ci.quantity}</span>
                    <button onClick={() => updateQty(ci.menuItem.id, 1)} className="text-slate-400 hover:text-white">
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>

                  <input
                    type="text"
                    placeholder="Notes (e.g. Medium rare)..."
                    value={ci.notes}
                    onChange={(e) => {
                      const val = e.target.value
                      setCartItems((prev) => prev.map((item) => (item.menuItem.id === ci.menuItem.id ? { ...item, notes: val } : item)))
                    }}
                    className="bg-slate-900 border border-slate-800 text-xs text-slate-200 px-2 py-0.5 rounded w-36 outline-none focus:border-amber-500"
                  />
                </div>
              </div>
            ))
          )}
        </div>

        <div className="pt-4 border-t border-slate-800 space-y-3">
          <div className="space-y-1.5 text-xs text-slate-400 font-mono">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="text-slate-200">${subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>Tax (8.875%)</span>
              <span className="text-slate-200">${tax.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm font-bold text-white pt-1 border-t border-slate-800">
              <span>Total</span>
              <span className="text-amber-400 font-mono">${total.toFixed(2)}</span>
            </div>
          </div>

          <Button
            onClick={handleSendToKitchen}
            disabled={cartItems.length === 0 || submitting}
            className="w-full bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 text-xs py-2.5 shadow-lg shadow-amber-500/20 gap-1.5"
          >
            {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Submit Order to Kitchen & Pay
          </Button>
        </div>
      </Card>

      {/* AI Upsell Popover Modal */}
      {aiUpsellOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h3 className="font-serif font-bold text-base text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" /> AI Pairing Suggestions
              </h3>
              <Button size="icon" variant="ghost" onClick={() => setAiUpsellOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </Button>
            </div>

            {loadingAi ? (
              <p className="text-xs text-amber-400 text-center py-8 font-mono animate-pulse">Asking the AI model…</p>
            ) : aiSuggestions.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-8">No suggestions returned. Try adding more items to the cart.</p>
            ) : (
              <div className="space-y-3">
                {aiSuggestions.map((s, idx) => (
                  <div key={idx} className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-white">{s.name}</span>
                      {s.price && <span className="text-xs font-mono font-bold text-amber-400">${Number(s.price).toFixed(2)}</span>}
                    </div>
                    {s.pitch && <p className="text-xs text-slate-400 italic">"{s.pitch}"</p>}
                    <Button
                      size="sm"
                      onClick={() => {
                        const match = menu.find((item) => item.name.toLowerCase().includes((s.name || '').toLowerCase()))
                        if (match) addToCart(match)
                        setAiUpsellOpen(false)
                      }}
                      className="w-full bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 text-xs h-7 border border-amber-500/30"
                    >
                      + Add Pairing to Cart
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Payment & Receipt Checkout Modal */}
      {checkoutModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-6 shadow-2xl">
            {!paymentSuccess ? (
              <>
                <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                  <h3 className="font-serif font-bold text-lg text-white flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-amber-400" /> Process Checkout
                  </h3>
                  <Button size="icon" variant="ghost" onClick={() => setCheckoutModalOpen(false)}>
                    <X className="w-4 h-4 text-slate-400" />
                  </Button>
                </div>

                <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2 text-xs font-mono">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Total Amount Due</span>
                    <span className="text-lg font-bold text-amber-400">${total.toFixed(2)}</span>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold uppercase text-slate-400 mb-2 block">Payment Method</label>
                  <p className="text-xs text-slate-400 mb-2">
                    Card payments run through Paystack from the checkout link once configured. For in-person tender, record it here.
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'cash', label: 'Cash' },
                      { id: 'other', label: 'Card (Manual)' },
                      { id: 'comp', label: 'Comp' },
                    ].map((pm) => (
                      <button
                        key={pm.id}
                        onClick={() => setSelectedPaymentMethod(pm.id as any)}
                        className={`p-3 rounded-xl border text-xs font-medium transition-all ${
                          selectedPaymentMethod === pm.id ? 'bg-amber-500/20 text-amber-300 border-amber-500' : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        {pm.label}
                      </button>
                    ))}
                  </div>
                </div>

                <Button onClick={handleProcessPayment} className="w-full bg-emerald-500 text-slate-950 font-bold hover:bg-emerald-400 text-xs py-3">
                  Confirm Payment ${total.toFixed(2)}
                </Button>
              </>
            ) : (
              <div className="text-center space-y-4 py-4">
                <div className="w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <h3 className="font-serif font-bold text-xl text-white">Payment Recorded</h3>
                <p className="text-xs text-slate-400">Order dispatched to the kitchen display and marked paid.</p>

                <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl text-left space-y-2 text-xs font-mono">
                  <p className="font-bold text-slate-200">Order ID: {createdOrderId}</p>
                  <p className="text-slate-400">
                    Total Paid: ${total.toFixed(2)} via {selectedPaymentMethod}
                  </p>
                  <p className="text-emerald-400">Status: Dispatched to Kitchen Line</p>
                </div>

                <Button onClick={handleResetPos} className="w-full bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 text-xs">
                  Next Order
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default function POSTerminalPage() {
  return (
    <Suspense fallback={<div className="p-8 text-amber-400 text-xs font-mono">Loading Touch POS Terminal...</div>}>
      <POSTerminalContent />
    </Suspense>
  )
}
