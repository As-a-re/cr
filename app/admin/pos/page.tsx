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
      <div className="flex items-center justify-center py-24 text-[#776F68] gap-2 text-sm font-mono">
        <Loader2 className="w-4 h-4 animate-spin text-[#B85C3E]" /> Loading POS terminal…
      </div>
    )
  }

  if (!context?.restaurant) {
    return (
      <Card className="p-10 text-center bg-white border-[#E3DACD] rounded-2xl space-y-3 max-w-md mx-auto shadow-xs">
        <AlertCircle className="w-8 h-8 text-[#D7953F] mx-auto" />
        <p className="text-sm font-medium text-[#292421]">You need a restaurant set up before taking orders.</p>
        <Link href="/onboarding/setup">
          <Button className="bg-[#B85C3E] text-white font-bold hover:bg-[#9E4A2E] text-xs">Set Up Restaurant</Button>
        </Link>
      </Card>
    )
  }

  if (menu.length === 0) {
    return (
      <Card className="p-10 text-center bg-white border-[#E3DACD] rounded-2xl space-y-3 max-w-md mx-auto shadow-xs">
        <ShoppingBag className="w-8 h-8 text-[#776F68] mx-auto" />
        <p className="text-sm font-medium text-[#292421]">Your menu is empty.</p>
        <Link href="/admin/menu">
          <Button className="bg-[#B85C3E] text-white font-bold hover:bg-[#9E4A2E] text-xs">Add Menu Items</Button>
        </Link>
      </Card>
    )
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-in fade-in duration-200 pb-12">
      {/* Centered Top Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-[#E3DACD] shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#B85C3E] text-white flex items-center justify-center font-bold shadow-md shadow-[#B85C3E]/20">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-serif font-bold text-xl text-[#292421]">Touch POS Terminal</h1>
            <p className="text-xs text-[#776F68]">Streamlined Order Entry & Payment Processing</p>
          </div>
        </div>

        {/* Compact Table & Customer Selector Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-[#F7F3ED] px-3 py-1.5 rounded-xl border border-[#E3DACD]">
            <span className="text-xs font-bold text-[#776F68] uppercase font-mono">Table:</span>
            <select
              value={selectedTableId}
              onChange={(e) => setSelectedTableId(e.target.value)}
              className="bg-transparent text-xs font-bold text-[#292421] outline-none cursor-pointer"
            >
              <option value="">Walk-in / Bar</option>
              {tables.map((t) => (
                <option key={t.id} value={t.id}>
                  Table #{t.tableNumber} {t.section ? `(${t.section})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 bg-[#F7F3ED] px-3 py-1.5 rounded-xl border border-[#E3DACD]">
            <span className="text-xs font-bold text-[#776F68] uppercase font-mono">Guest:</span>
            <select
              value={selectedCustId}
              onChange={(e) => setSelectedCustId(e.target.value)}
              className="bg-transparent text-xs font-bold text-[#292421] outline-none cursor-pointer"
            >
              <option value="">Guest Profile</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.firstName} {c.lastName}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Category Pills & Search Bar (Full Width) */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-white p-3 rounded-2xl border border-[#E3DACD] shadow-xs">
        <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar pb-1 sm:pb-0">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
                selectedCategory === cat ? 'bg-[#B85C3E] text-white font-bold shadow-xs' : 'text-[#776F68] hover:text-[#292421]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64 shrink-0">
          <Search className="w-4 h-4 text-[#776F68] absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            placeholder="Search menu..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#F7F3ED] border border-[#E3DACD] rounded-xl pl-9 pr-3 py-1.5 text-xs text-[#292421] placeholder-[#776F68] focus:border-[#B85C3E] outline-none shadow-xs"
          />
        </div>
      </div>

      {/* Centered Active Order Ticket Form */}
      <div className="max-w-xl w-full mx-auto my-4">
        <Card className="bg-white border-[#E3DACD] rounded-2xl p-5 shadow-md space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#E3DACD]">
            <h2 className="font-serif font-bold text-base text-[#292421] flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-[#B85C3E]" /> Active Order Ticket
            </h2>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold text-[#3F7D5A] bg-[#3F7D5A]/10 px-2.5 py-0.5 rounded-full border border-[#3F7D5A]/30">
                {cartItems.reduce((acc, item) => acc + item.quantity, 0)} Items
              </span>
            </div>
          </div>

          {/* AI Upsell Action */}
          <Button
            onClick={handleFetchAiUpsell}
            disabled={cartItems.length === 0}
            className="w-full bg-[#D9A441]/15 text-[#2B211C] border border-[#D9A441]/40 text-xs font-bold hover:bg-[#D9A441]/25 flex items-center justify-center gap-1.5 py-2 rounded-xl"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#B85C3E]" />
            <span>Smart Sommelier Upsell</span>
          </Button>

          {/* Cart Items List */}
          <div className="max-h-64 overflow-y-auto space-y-2.5 pr-1 custom-scrollbar">
            {cartItems.length === 0 ? (
              <div className="text-center py-8 text-[#776F68] space-y-2">
                <ShoppingBag className="w-8 h-8 text-[#E3DACD] mx-auto" />
                <p className="text-xs">Ticket empty. Tap any menu item below to add to order.</p>
              </div>
            ) : (
              cartItems.map((ci) => (
                <div key={ci.menuItem.id} className="p-3 bg-[#F7F3ED] border border-[#E3DACD] rounded-xl space-y-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-bold text-xs text-[#292421]">{ci.menuItem.name}</h4>
                      <span className="text-[11px] font-mono text-[#776F68]">${parseFloat(ci.menuItem.price).toFixed(2)} each</span>
                    </div>
                    <span className="font-bold font-mono text-xs text-[#B85C3E]">
                      ${(parseFloat(ci.menuItem.price) * ci.quantity).toFixed(2)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-1.5 bg-white border border-[#E3DACD] rounded-lg px-2 py-0.5">
                      <button onClick={() => updateQty(ci.menuItem.id, -1)} className="text-[#776F68] hover:text-[#292421]">
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="text-xs font-bold font-mono text-[#292421] px-1">{ci.quantity}</span>
                      <button onClick={() => updateQty(ci.menuItem.id, 1)} className="text-[#776F68] hover:text-[#292421]">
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
                      className="bg-white border border-[#E3DACD] text-xs text-[#292421] px-2.5 py-1 rounded-lg w-44 outline-none focus:border-[#B85C3E]"
                    />
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Ticket Totals & Submit */}
          <div className="pt-3 border-t border-[#E3DACD] space-y-3">
            <div className="space-y-1 text-xs text-[#776F68] font-mono">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="text-[#292421] font-semibold">${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Tax (8.875%)</span>
                <span className="text-[#292421] font-semibold">${tax.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm font-bold text-[#292421] pt-1.5 border-t border-[#E3DACD]">
                <span>Total</span>
                <span className="text-[#B85C3E] font-mono text-base">${total.toFixed(2)}</span>
              </div>
            </div>

            <Button
              onClick={handleSendToKitchen}
              disabled={cartItems.length === 0 || submitting}
              className="w-full bg-[#B85C3E] text-white font-bold hover:bg-[#9E4A2E] text-xs py-3 shadow-md shadow-[#B85C3E]/20 gap-1.5 rounded-xl"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Submit Order to Kitchen & Pay
            </Button>
          </div>
        </Card>
      </div>

      {/* Full Width Menu Items Catalog Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="font-serif font-bold text-sm text-[#292421] uppercase tracking-wider">
            Menu Catalog ({filteredMenu.length} items)
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {filteredMenu.map((m) => (
            <Card
              key={m.id}
              onClick={() => addToCart(m)}
              className="p-3.5 bg-white border-[#E3DACD] rounded-2xl hover:border-[#B85C3E] cursor-pointer transition-all hover:shadow-md flex flex-col justify-between group shadow-xs"
            >
              <div>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#F7F3ED] text-[#776F68] border border-[#E3DACD]">
                  {m.category}
                </span>
                <h3 className="font-bold text-xs text-[#292421] group-hover:text-[#B85C3E] transition-colors mt-2">{m.name}</h3>
                {m.description && <p className="text-[11px] text-[#776F68] mt-1 line-clamp-2 leading-snug">{m.description}</p>}
              </div>
              <div className="mt-3 pt-2.5 border-t border-[#E3DACD] flex justify-between items-center">
                <span className="text-xs font-bold font-mono text-[#B85C3E]">${parseFloat(m.price).toFixed(2)}</span>
                {m.prepTime && <span className="text-[10px] font-mono text-[#776F68]">{m.prepTime}m prep</span>}
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* AI Upsell Popover Modal */}
      {aiUpsellOpen && (
        <div className="fixed inset-0 z-50 bg-[#2B211C]/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#2B211C] border border-[#3B2E28] text-[#F7F3ED] rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-[#3B2E28] pb-3">
              <h3 className="font-serif font-bold text-base text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#D9A441]" /> AI Pairing Suggestions
              </h3>
              <Button size="icon" variant="ghost" onClick={() => setAiUpsellOpen(false)} className="text-[#D5CCC1] hover:text-white">
                <X className="w-4 h-4" />
              </Button>
            </div>

            {loadingAi ? (
              <p className="text-xs text-[#D9A441] text-center py-8 font-mono animate-pulse">Consulting Sommelier Model…</p>
            ) : aiSuggestions.length === 0 ? (
              <p className="text-xs text-[#D5CCC1] text-center py-8">No suggestions returned. Try adding more items to the ticket.</p>
            ) : (
              <div className="space-y-3">
                {aiSuggestions.map((s, idx) => (
                  <div key={idx} className="p-3 bg-[#221A16] border border-[#3B2E28] rounded-xl space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-white">{s.name}</span>
                      {s.price && <span className="text-xs font-mono font-bold text-[#D9A441]">${Number(s.price).toFixed(2)}</span>}
                    </div>
                    {s.pitch && <p className="text-xs text-[#D5CCC1] italic">"{s.pitch}"</p>}
                    <Button
                      size="sm"
                      onClick={() => {
                        const match = menu.find((item) => item.name.toLowerCase().includes((s.name || '').toLowerCase()))
                        if (match) addToCart(match)
                        setAiUpsellOpen(false)
                      }}
                      className="w-full bg-[#B85C3E] text-white hover:bg-[#9E4A2E] text-xs h-7 font-bold"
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
        <div className="fixed inset-0 z-50 bg-[#2B211C]/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#2B211C] border border-[#3B2E28] text-[#F7F3ED] rounded-2xl w-full max-w-sm p-6 space-y-6 shadow-2xl">
            {!paymentSuccess ? (
              <>
                <div className="flex justify-between items-center border-b border-[#3B2E28] pb-3">
                  <h3 className="font-serif font-bold text-base text-white flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-[#D9A441]" /> Process Checkout
                  </h3>
                  <Button size="icon" variant="ghost" onClick={() => setCheckoutModalOpen(false)} className="text-[#D5CCC1] hover:text-white">
                    <X className="w-4 h-4" />
                  </Button>
                </div>

                <div className="p-4 bg-[#221A16] border border-[#3B2E28] rounded-xl space-y-2 text-xs font-mono">
                  <div className="flex justify-between">
                    <span className="text-[#D5CCC1]">Total Amount Due</span>
                    <span className="text-lg font-bold text-[#D9A441]">${total.toFixed(2)}</span>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold uppercase text-[#D5CCC1] mb-2 block">Payment Method</label>
                  <p className="text-xs text-[#D5CCC1] mb-2">
                    Select payment tender method to settle order ticket:
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'cash', label: 'Cash' },
                      { id: 'other', label: 'Card' },
                      { id: 'comp', label: 'Comp' },
                    ].map((pm) => (
                      <button
                        key={pm.id}
                        onClick={() => setSelectedPaymentMethod(pm.id as any)}
                        className={`p-2.5 rounded-xl border text-xs font-medium transition-all ${
                          selectedPaymentMethod === pm.id
                            ? 'bg-[#B85C3E] text-white border-[#B85C3E] font-bold'
                            : 'bg-[#221A16] border-[#3B2E28] text-[#D5CCC1]'
                        }`}
                      >
                        {pm.label}
                      </button>
                    ))}
                  </div>
                </div>

                <Button onClick={handleProcessPayment} className="w-full bg-[#3F7D5A] text-white font-bold hover:bg-[#34694B] text-xs py-3 rounded-xl">
                  Confirm Payment ${total.toFixed(2)}
                </Button>
              </>
            ) : (
              <div className="text-center space-y-4 py-2">
                <div className="w-12 h-12 rounded-full bg-[#3F7D5A]/20 border border-[#3F7D5A]/50 text-[#63B782] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <h3 className="font-serif font-bold text-xl text-white">Payment Recorded</h3>
                <p className="text-xs text-[#D5CCC1]">Order dispatched to kitchen display and marked paid.</p>

                <div className="p-4 bg-[#221A16] border border-[#3B2E28] rounded-xl text-left space-y-2 text-xs font-mono">
                  <p className="font-bold text-white">Order ID: {createdOrderId}</p>
                  <p className="text-[#D5CCC1]">
                    Total Paid: ${total.toFixed(2)} via {selectedPaymentMethod}
                  </p>
                  <p className="text-[#63B782]">Status: Dispatched to Kitchen Line</p>
                </div>

                <Button onClick={handleResetPos} className="w-full bg-[#B85C3E] text-white font-bold hover:bg-[#9E4A2E] text-xs py-2.5 rounded-xl">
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
