'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Plus,
  Minus,
  ShoppingCart,
  X,
  Loader2,
  Heart,
  MapPin,
  Phone,
  Gift,
  Search,
  Clock,
  Utensils,
  Sparkles,
  Tag,
  CheckCircle2,
  ChevronRight,
  ShoppingBag,
  Info
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CustomerPortalHeader } from './customer-portal-header'
import { placeCustomerOrder, toggleFavorite } from '@/app/actions/customer-portal'
import { portalCheckGiftCard } from '@/app/actions/gift-cards'
import { validatePromotion } from '@/app/actions/promotions'

type MenuItem = {
  id: string
  name: string
  description: string | null
  category: string
  price: number
  prepTime: number | null
}

type Restaurant = {
  id: string
  name: string
  address: string | null
  phone: string | null
  currency: string
  taxRate: number
}

type CartLine = { menuItemId: string; name: string; price: number; quantity: number }

export function OrderMenuClient({
  restaurant,
  slug,
  menu,
  isSignedIn,
  initialFavorites,
}: {
  restaurant: Restaurant
  slug: string
  menu: MenuItem[]
  isSignedIn: boolean
  initialFavorites: string[]
}) {
  const router = useRouter()
  const [cart, setCart] = useState<CartLine[]>([])
  const [cartOpen, setCartOpen] = useState(false)
  const [orderType, setOrderType] = useState<'dine_in' | 'pickup' | 'delivery'>('dine_in')
  const [tableNumber, setTableNumber] = useState('')
  const [notes, setNotes] = useState('')
  const [placing, setPlacing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [favorites, setFavorites] = useState<Set<string>>(new Set(initialFavorites))
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')

  const [giftCardCode, setGiftCardCode] = useState('')
  const [giftCardBalance, setGiftCardBalance] = useState<number | null>(null)
  const [checkingGiftCard, setCheckingGiftCard] = useState(false)

  const [promoCode, setPromoCode] = useState('')
  const [promoDiscount, setPromoDiscount] = useState<number | null>(null)
  const [promoError, setPromoError] = useState<string | null>(null)
  const [checkingPromo, setCheckingPromo] = useState(false)

  // Extract all categories
  const allCategoryNames = useMemo(() => {
    const set = new Set<string>()
    for (const item of menu) {
      if (item.category) set.add(item.category)
    }
    return Array.from(set)
  }, [menu])

  // Real-time filtered items
  const filteredMenu = useMemo(() => {
    return menu.filter((item) => {
      const matchesSearch =
        searchQuery.trim() === '' ||
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.description && item.description.toLowerCase().includes(searchQuery.toLowerCase()))
      const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory
      return matchesSearch && matchesCategory
    })
  }, [menu, searchQuery, selectedCategory])

  const categories = useMemo(() => {
    const map = new Map<string, MenuItem[]>()
    for (const item of filteredMenu) {
      if (!map.has(item.category)) map.set(item.category, [])
      map.get(item.category)!.push(item)
    }
    return Array.from(map.entries())
  }, [filteredMenu])

  const addToCart = (item: MenuItem) => {
    setCart((prev) => {
      const existing = prev.find((l) => l.menuItemId === item.id)
      if (existing) {
        return prev.map((l) => (l.menuItemId === item.id ? { ...l, quantity: l.quantity + 1 } : l))
      }
      return [...prev, { menuItemId: item.id, name: item.name, price: item.price, quantity: 1 }]
    })
  }

  const changeQty = (menuItemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((l) => (l.menuItemId === menuItemId ? { ...l, quantity: l.quantity + delta } : l))
        .filter((l) => l.quantity > 0)
    )
  }

  const getItemCartQty = (menuItemId: string) => {
    return cart.find((l) => l.menuItemId === menuItemId)?.quantity || 0
  }

  const subtotal = cart.reduce((sum, l) => sum + l.price * l.quantity, 0)
  const discountedSubtotal = Math.max(0, subtotal - (promoDiscount || 0))
  const tax = discountedSubtotal * (restaurant.taxRate || 0)
  const preDiscountTotal = discountedSubtotal + tax
  const giftCardApplied = giftCardBalance ? Math.min(giftCardBalance, preDiscountTotal) : 0
  const total = Math.max(0, preDiscountTotal - giftCardApplied)
  const itemCount = cart.reduce((sum, l) => sum + l.quantity, 0)

  const fmt = (n: number) => `${restaurant.currency === 'USD' ? '$' : restaurant.currency + ' '}${n.toFixed(2)}`

  const handleApplyPromo = async () => {
    if (!promoCode.trim()) return
    setCheckingPromo(true)
    setPromoError(null)
    try {
      const result = await validatePromotion(restaurant.id, promoCode.trim(), subtotal)
      setPromoDiscount(result.discount)
    } catch (e: any) {
      setPromoError(e.message || 'Could not apply this code')
      setPromoDiscount(null)
    } finally {
      setCheckingPromo(false)
    }
  }

  const handleCheckGiftCard = async () => {
    if (!giftCardCode.trim()) return
    setCheckingGiftCard(true)
    setError(null)
    try {
      const result = await portalCheckGiftCard(restaurant.id, giftCardCode.trim())
      if (!result) {
        setError('Gift card code not found.')
        setGiftCardBalance(null)
      } else {
        setGiftCardBalance(result.balance)
      }
    } finally {
      setCheckingGiftCard(false)
    }
  }

  const handleFavorite = async (menuItemId: string) => {
    if (!isSignedIn) {
      router.push(`/account/${slug}`)
      return
    }
    const result = await toggleFavorite(restaurant.id, menuItemId)
    setFavorites((prev) => {
      const next = new Set(prev)
      if (result.favorited) next.add(menuItemId)
      else next.delete(menuItemId)
      return next
    })
  }

  const handleCheckout = async () => {
    if (!isSignedIn) {
      router.push(`/account/${slug}`)
      return
    }
    setPlacing(true)
    setError(null)
    try {
      const order = await placeCustomerOrder({
        restaurantId: restaurant.id,
        orderType,
        tableNumber: orderType === 'dine_in' ? tableNumber : undefined,
        items: cart.map((l) => ({ menuItemId: l.menuItemId, quantity: l.quantity })),
        notes,
        giftCardCode: giftCardBalance ? giftCardCode.trim() : undefined,
        promoCode: promoDiscount ? promoCode.trim() : undefined,
      })
      router.push(`/order/confirmed?orderId=${order.id}&total=${order.total}&slug=${slug}`)
    } catch (e: any) {
      setError(e.message || 'Could not place order')
    } finally {
      setPlacing(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans pb-32">
      <CustomerPortalHeader
        slug={slug}
        restaurantName={restaurant.name}
        address={restaurant.address}
        phone={restaurant.phone}
        cartItemCount={itemCount}
        cartTotalFormatted={fmt(total)}
        onOpenCart={() => setCartOpen(true)}
      />

      {/* Hero Banner for Restaurant Website */}
      <section className="relative overflow-hidden border-b border-slate-800 bg-gradient-to-b from-slate-900 via-slate-950 to-slate-950 px-4 py-10 sm:py-14 sm:px-6">
        <div className="absolute top-0 right-1/4 size-96 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />
        
        <div className="mx-auto max-w-6xl text-center relative z-10">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3.5 py-1 text-xs font-semibold text-amber-400 uppercase tracking-wider mb-3">
            <Sparkles className="size-3.5" />
            Official Dining & Online Ordering
          </span>

          <h1 className="font-serif text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
            {restaurant.name}
          </h1>

          <p className="mt-2 text-sm sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed">
            Fresh ingredients, master craftsmanship, and delicious meals delivered directly to your table or doorstep.
          </p>

          {/* Quick info badges */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs font-medium text-slate-400">
            {restaurant.address && (
              <span className="inline-flex items-center gap-1.5 bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-800 text-slate-200">
                <MapPin className="size-3.5 text-amber-400" />
                {restaurant.address}
              </span>
            )}
            {restaurant.phone && (
              <span className="inline-flex items-center gap-1.5 bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-800 text-slate-200">
                <Phone className="size-3.5 text-amber-400" />
                {restaurant.phone}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 bg-emerald-500/10 px-3 py-1.5 rounded-lg border border-emerald-500/20 text-emerald-400 font-semibold">
              <span className="size-2 rounded-full bg-emerald-400 animate-pulse" />
              Accepting Orders
            </span>
          </div>

          {/* Realtime Search & Category Filters */}
          <div className="mt-8 mx-auto max-w-2xl space-y-4">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search dishes, desserts, beverages..."
                className="w-full rounded-xl border border-slate-700 bg-slate-900/90 pl-10 pr-4 py-3 text-sm text-white placeholder-slate-400 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500 shadow-lg"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center justify-center gap-2 overflow-x-auto pb-2 scrollbar-none">
              <button
                onClick={() => setSelectedCategory('all')}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold whitespace-nowrap transition-all ${
                  selectedCategory === 'all'
                    ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                    : 'bg-slate-900 text-slate-300 border border-slate-800 hover:border-slate-700 hover:text-white'
                }`}
              >
                All Categories ({menu.length})
              </button>
              {allCategoryNames.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold whitespace-nowrap transition-all ${
                    selectedCategory === cat
                      ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                      : 'bg-slate-900 text-slate-300 border border-slate-800 hover:border-slate-700 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Main Interactive Menu Grid */}
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {menu.length === 0 ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-12 text-center my-8">
            <Utensils className="mx-auto size-12 text-slate-600 mb-3" />
            <h3 className="font-serif text-lg font-bold text-white">Menu Updating</h3>
            <p className="text-sm text-slate-400 mt-1">
              This restaurant hasn&apos;t published online ordering items yet. Check back soon!
            </p>
          </div>
        ) : categories.length === 0 ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-12 text-center my-8">
            <Search className="mx-auto size-12 text-slate-600 mb-3" />
            <h3 className="font-serif text-lg font-bold text-white">No dishes matched &quot;{searchQuery}&quot;</h3>
            <p className="text-sm text-slate-400 mt-1">
              Try searching with another term or clear your filter.
            </p>
            <Button
              onClick={() => {
                setSearchQuery('')
                setSelectedCategory('all')
              }}
              variant="outline"
              className="mt-4 border-slate-700 text-slate-200"
            >
              Clear filters
            </Button>
          </div>
        ) : (
          <div className="space-y-12">
            {categories.map(([category, items]) => (
              <section key={category} className="scroll-mt-24">
                {/* High Contrast Category Heading */}
                <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-6">
                  <h2 className="font-serif text-2xl font-bold text-white tracking-tight flex items-center gap-2">
                    <span className="size-2 rounded-full bg-amber-400" />
                    {category}
                  </h2>
                  <span className="text-xs font-mono font-medium text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-full border border-amber-500/20">
                    {items.length} {items.length === 1 ? 'item' : 'items'}
                  </span>
                </div>

                {/* Dish Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                  {items.map((item) => {
                    const qtyInCart = getItemCartQty(item.id)
                    const isFav = favorites.has(item.id)

                    return (
                      <div
                        key={item.id}
                        className={`group relative flex flex-col justify-between rounded-2xl border p-5 transition-all duration-200 ${
                          qtyInCart > 0
                            ? 'border-amber-500/50 bg-slate-900 shadow-xl shadow-amber-500/5'
                            : 'border-slate-800 bg-slate-900/90 hover:border-slate-700 hover:bg-slate-900'
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <h3 className="font-bold text-white text-lg group-hover:text-amber-400 transition-colors">
                                {item.name}
                              </h3>
                              <span className="inline-block mt-0.5 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                                {item.category}
                              </span>
                            </div>

                            <button
                              onClick={() => handleFavorite(item.id)}
                              aria-label="Save favorite dish"
                              className={`rounded-full p-2 transition-colors ${
                                isFav
                                  ? 'text-rose-500 bg-rose-500/10'
                                  : 'text-slate-500 hover:text-rose-400 hover:bg-slate-800'
                              }`}
                            >
                              <Heart
                                className="size-4"
                                fill={isFav ? 'currentColor' : 'none'}
                              />
                            </button>
                          </div>

                          {item.description && (
                            <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                              {item.description}
                            </p>
                          )}
                        </div>

                        <div className="mt-5 pt-4 border-t border-slate-800/80 flex items-center justify-between gap-2">
                          <div>
                            <span className="font-mono font-extrabold text-amber-400 text-xl">
                              {fmt(item.price)}
                            </span>
                            {item.prepTime && (
                              <span className="ml-2 inline-flex items-center gap-1 text-[11px] text-slate-400">
                                <Clock className="size-3 text-slate-500" />
                                {item.prepTime} mins
                              </span>
                            )}
                          </div>

                          {qtyInCart > 0 ? (
                            <div className="flex items-center gap-2 rounded-xl bg-slate-950 p-1 border border-amber-500/40">
                              <button
                                onClick={() => changeQty(item.id, -1)}
                                className="size-7 flex items-center justify-center rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700"
                              >
                                <Minus className="size-3.5" />
                              </button>
                              <span className="w-6 text-center font-mono font-bold text-amber-400 text-sm">
                                {qtyInCart}
                              </span>
                              <button
                                onClick={() => changeQty(item.id, 1)}
                                className="size-7 flex items-center justify-center rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400 font-bold"
                              >
                                <Plus className="size-3.5" />
                              </button>
                            </div>
                          ) : (
                            <Button
                              onClick={() => addToCart(item)}
                              size="sm"
                              className="bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 shadow-md shadow-amber-500/10 px-4"
                            >
                              <Plus className="size-4 mr-1" /> Add to Order
                            </Button>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>

      {/* Floating Bottom Cart Bar */}
      {itemCount > 0 && !cartOpen && (
        <div className="fixed bottom-4 left-0 right-0 z-40 px-4">
          <button
            onClick={() => setCartOpen(true)}
            className="mx-auto flex w-full max-w-xl items-center justify-between rounded-2xl bg-amber-500 px-5 py-4 text-slate-950 font-bold shadow-2xl shadow-amber-500/30 hover:bg-amber-400 active:scale-[0.99] transition-all border border-amber-300/40"
          >
            <div className="flex items-center gap-3">
              <div className="flex size-8 items-center justify-center rounded-full bg-slate-950 text-amber-400 text-xs font-mono">
                {itemCount}
              </div>
              <span className="text-base font-bold">
                View Order & Checkout ({itemCount} {itemCount === 1 ? 'item' : 'items'})
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-lg font-extrabold">{fmt(total)}</span>
              <ChevronRight className="size-5" />
            </div>
          </button>
        </div>
      )}

      {/* Cart Drawer / Checkout Modal */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/80 backdrop-blur-sm p-0 sm:p-4">
          <div className="w-full max-w-lg rounded-t-2xl sm:rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-800 p-4 sm:p-5 bg-slate-950">
              <div className="flex items-center gap-2">
                <ShoppingBag className="size-5 text-amber-400" />
                <h2 className="font-serif text-lg font-bold text-white">Your Order Summary</h2>
              </div>
              <button
                onClick={() => setCartOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
              >
                <X className="size-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1">
              {cart.length === 0 ? (
                <div className="py-8 text-center text-slate-400">
                  <p className="text-sm">Your order cart is currently empty.</p>
                </div>
              ) : (
                <>
                  {/* Order Line Items */}
                  <div className="space-y-3">
                    {cart.map((l) => (
                      <div
                        key={l.menuItemId}
                        className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-800 bg-slate-950/60"
                      >
                        <div>
                          <p className="font-semibold text-white text-sm">{l.name}</p>
                          <p className="text-xs font-mono text-amber-400 mt-0.5">
                            {fmt(l.price)} each
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => changeQty(l.menuItemId, -1)}
                            className="size-7 flex items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"
                          >
                            <Minus className="size-3.5" />
                          </button>
                          <span className="w-6 text-center font-mono font-bold text-white text-sm">
                            {l.quantity}
                          </span>
                          <button
                            onClick={() => changeQty(l.menuItemId, 1)}
                            className="size-7 flex items-center justify-center rounded-lg bg-amber-500 text-slate-950 font-bold hover:bg-amber-400"
                          >
                            <Plus className="size-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Order Details & Type selection */}
                  <div className="space-y-4 pt-3 border-t border-slate-800">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                        Order Type
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {(['dine_in', 'pickup', 'delivery'] as const).map((type) => (
                          <button
                            key={type}
                            onClick={() => setOrderType(type)}
                            className={`rounded-xl border py-2 text-xs font-bold capitalize transition-all ${
                              orderType === type
                                ? 'border-amber-500 bg-amber-500/10 text-amber-400'
                                : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-white'
                            }`}
                          >
                            {type.replace('_', ' ')}
                          </button>
                        ))}
                      </div>
                    </div>

                    {orderType === 'dine_in' && (
                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1">
                          Table Number (optional)
                        </label>
                        <input
                          value={tableNumber}
                          onChange={(e) => setTableNumber(e.target.value)}
                          placeholder="e.g. Table #12"
                          className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">
                        Special Instructions or Allergies (optional)
                      </label>
                      <textarea
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="e.g. Extra spicy, sauce on the side..."
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none min-h-[60px]"
                      />
                    </div>

                    {/* Promo Code Box */}
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">
                        Promo Code
                      </label>
                      <div className="flex gap-2">
                        <input
                          value={promoCode}
                          onChange={(e) => {
                            setPromoCode(e.target.value)
                            setPromoDiscount(null)
                            setPromoError(null)
                          }}
                          placeholder="ENTER CODE"
                          className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm font-mono text-white placeholder-slate-500 uppercase focus:border-amber-500 focus:outline-none"
                        />
                        <Button
                          size="sm"
                          onClick={handleApplyPromo}
                          disabled={checkingPromo}
                          className="bg-slate-800 text-slate-200 hover:bg-slate-700 border border-slate-700"
                        >
                          {checkingPromo ? <Loader2 className="size-4 animate-spin mr-1" /> : null}
                          Apply
                        </Button>
                      </div>
                      {promoDiscount !== null && (
                        <p className="mt-1 text-xs text-emerald-400 font-semibold flex items-center gap-1">
                          <CheckCircle2 className="size-3.5" /> Code applied! -{fmt(promoDiscount)}
                        </p>
                      )}
                      {promoError && <p className="mt-1 text-xs text-rose-400">{promoError}</p>}
                    </div>

                    {/* Gift Card Box */}
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">
                        Gift Card Code
                      </label>
                      <div className="flex gap-2">
                        <input
                          value={giftCardCode}
                          onChange={(e) => {
                            setGiftCardCode(e.target.value)
                            setGiftCardBalance(null)
                          }}
                          placeholder="GC-123456"
                          className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm font-mono text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none"
                        />
                        <Button
                          size="sm"
                          onClick={handleCheckGiftCard}
                          disabled={checkingGiftCard}
                          className="bg-slate-800 text-slate-200 hover:bg-slate-700 border border-slate-700"
                        >
                          {checkingGiftCard ? <Loader2 className="size-4 animate-spin mr-1" /> : <Gift className="size-3.5 mr-1" />}
                          Apply
                        </Button>
                      </div>
                      {giftCardBalance !== null && (
                        <p className="mt-1 text-xs text-emerald-400 font-semibold flex items-center gap-1">
                          <CheckCircle2 className="size-3.5" /> Gift card: {fmt(giftCardBalance)} available ({fmt(giftCardApplied)} applied)
                        </p>
                      )}
                    </div>

                    {/* Price Breakdown */}
                    <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 space-y-2 text-sm text-slate-300">
                      <div className="flex justify-between">
                        <span>Subtotal</span>
                        <span className="font-mono text-white">{fmt(subtotal)}</span>
                      </div>
                      {promoDiscount !== null && (
                        <div className="flex justify-between text-emerald-400">
                          <span>Promo Discount</span>
                          <span className="font-mono">-{fmt(promoDiscount)}</span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span>Tax ({((restaurant.taxRate || 0) * 100).toFixed(1)}%)</span>
                        <span className="font-mono text-white">{fmt(tax)}</span>
                      </div>
                      {giftCardApplied > 0 && (
                        <div className="flex justify-between text-emerald-400">
                          <span>Gift Card Credit</span>
                          <span className="font-mono">-{fmt(giftCardApplied)}</span>
                        </div>
                      )}
                      <div className="flex justify-between border-t border-slate-800 pt-2 text-base font-bold text-white">
                        <span>Total Due</span>
                        <span className="font-mono text-amber-400 text-xl">{fmt(total)}</span>
                      </div>
                    </div>

                    {error && (
                      <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 p-3 rounded-lg">
                        {error}
                      </p>
                    )}

                    {!isSignedIn && (
                      <p className="text-xs text-amber-400 bg-amber-500/10 border border-amber-500/20 p-3 rounded-lg flex items-center gap-2">
                        <Info className="size-4 shrink-0" />
                        You will be redirected to sign in/up to confirm your order and earn loyalty points.
                      </p>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Modal Footer CTA */}
            {cart.length > 0 && (
              <div className="p-4 sm:p-5 border-t border-slate-800 bg-slate-950">
                <Button
                  onClick={handleCheckout}
                  disabled={placing}
                  className="w-full bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 py-3 text-base shadow-xl shadow-amber-500/20"
                >
                  {placing ? <Loader2 className="size-5 animate-spin mr-2" /> : null}
                  {isSignedIn ? `Place Order Now · ${fmt(total)}` : 'Sign In to Complete Order'}
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
