'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Minus, ShoppingCart, X, Loader2, Heart, MapPin, Phone, Gift } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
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
  const [giftCardCode, setGiftCardCode] = useState('')
  const [giftCardBalance, setGiftCardBalance] = useState<number | null>(null)
  const [checkingGiftCard, setCheckingGiftCard] = useState(false)
  const [promoCode, setPromoCode] = useState('')
  const [promoDiscount, setPromoDiscount] = useState<number | null>(null)
  const [promoError, setPromoError] = useState<string | null>(null)
  const [checkingPromo, setCheckingPromo] = useState(false)

  const categories = useMemo(() => {
    const map = new Map<string, MenuItem[]>()
    for (const item of menu) {
      if (!map.has(item.category)) map.set(item.category, [])
      map.get(item.category)!.push(item)
    }
    return Array.from(map.entries())
  }, [menu])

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
    <div className="min-h-screen bg-background pb-28">
      <header className="border-b border-border bg-card px-4 py-6">
        <h1 className="text-2xl font-semibold text-foreground">{restaurant.name}</h1>
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
          {restaurant.address && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" /> {restaurant.address}
            </span>
          )}
          {restaurant.phone && (
            <span className="inline-flex items-center gap-1">
              <Phone className="size-3.5" /> {restaurant.phone}
            </span>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-6">
        {categories.length === 0 && (
          <p className="py-12 text-center text-muted-foreground">
            This restaurant hasn&apos;t published a menu for online ordering yet.
          </p>
        )}

        {categories.map(([category, items]) => (
          <section key={category} className="mb-8">
            <h2 className="mb-3 text-lg font-semibold text-foreground">{category}</h2>
            <div className="space-y-3">
              {items.map((item) => (
                <Card key={item.id} className="flex items-start justify-between gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium text-foreground">{item.name}</h3>
                      <button
                        onClick={() => handleFavorite(item.id)}
                        aria-label="Save favorite"
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Heart
                          className="size-4"
                          fill={favorites.has(item.id) ? 'currentColor' : 'none'}
                        />
                      </button>
                    </div>
                    {item.description && (
                      <p className="mt-0.5 text-sm text-muted-foreground">{item.description}</p>
                    )}
                    <p className="mt-1 text-sm font-medium text-foreground">{fmt(item.price)}</p>
                  </div>
                  <Button size="sm" onClick={() => addToCart(item)}>
                    <Plus className="size-4" /> Add
                  </Button>
                </Card>
              ))}
            </div>
          </section>
        ))}
      </main>

      {itemCount > 0 && !cartOpen && (
        <button
          onClick={() => setCartOpen(true)}
          className="fixed bottom-4 left-1/2 flex w-[min(28rem,calc(100%-2rem))] -translate-x-1/2 items-center justify-between rounded-lg bg-primary px-4 py-3 text-primary-foreground shadow-lg"
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <ShoppingCart className="size-4" /> {itemCount} item{itemCount > 1 ? 's' : ''}
          </span>
          <span className="font-semibold">{fmt(total)}</span>
        </button>
      )}

      {cartOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center">
          <Card className="max-h-[85vh] w-[min(28rem,100%)] overflow-y-auto rounded-b-none p-5 sm:rounded-lg">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-foreground">Your order</h2>
              <button onClick={() => setCartOpen(false)} className="text-muted-foreground">
                <X className="size-5" />
              </button>
            </div>

            {cart.length === 0 ? (
              <p className="text-sm text-muted-foreground">Your cart is empty.</p>
            ) : (
              <div className="space-y-3">
                {cart.map((l) => (
                  <div key={l.menuItemId} className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium text-foreground">{l.name}</p>
                      <p className="text-xs text-muted-foreground">{fmt(l.price)} each</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button size="icon-sm" variant="outline" onClick={() => changeQty(l.menuItemId, -1)}>
                        <Minus className="size-3.5" />
                      </Button>
                      <span className="w-5 text-center text-sm">{l.quantity}</span>
                      <Button size="icon-sm" variant="outline" onClick={() => changeQty(l.menuItemId, 1)}>
                        <Plus className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}

                <div className="border-t border-border pt-3">
                  <div className="mb-2">
                    <div className="flex gap-2">
                      {(['dine_in', 'pickup', 'delivery'] as const).map((type) => (
                        <button
                          key={type}
                          onClick={() => setOrderType(type)}
                          className={`rounded-md border px-2.5 py-1 text-xs font-medium capitalize ${
                            orderType === type
                              ? 'border-primary bg-primary text-primary-foreground'
                              : 'border-border text-muted-foreground'
                          }`}
                        >
                          {type.replace('_', ' ')}
                        </button>
                      ))}
                    </div>
                  </div>

                  {orderType === 'dine_in' && (
                    <input
                      value={tableNumber}
                      onChange={(e) => setTableNumber(e.target.value)}
                      placeholder="Table number (optional)"
                      className="mb-2 w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm"
                    />
                  )}

                  <Textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Special instructions (optional)"
                    className="mb-3 min-h-[60px] text-sm"
                  />

                  <div className="mb-3">
                    <div className="flex gap-2">
                      <input
                        value={promoCode}
                        onChange={(e) => {
                          setPromoCode(e.target.value)
                          setPromoDiscount(null)
                          setPromoError(null)
                        }}
                        placeholder="Promo code (optional)"
                        className="flex-1 rounded-md border border-input bg-background px-3 py-1.5 text-sm font-mono uppercase"
                      />
                      <Button size="sm" variant="outline" onClick={handleApplyPromo} disabled={checkingPromo}>
                        {checkingPromo ? <Loader2 className="size-3.5 animate-spin" /> : null}
                        Apply
                      </Button>
                    </div>
                    {promoDiscount !== null && (
                      <p className="mt-1 text-xs text-primary">Promo applied: -{fmt(promoDiscount)}</p>
                    )}
                    {promoError && <p className="mt-1 text-xs text-destructive">{promoError}</p>}
                  </div>

                  <div className="mb-3">
                    <div className="flex gap-2">
                      <input
                        value={giftCardCode}
                        onChange={(e) => {
                          setGiftCardCode(e.target.value)
                          setGiftCardBalance(null)
                        }}
                        placeholder="Gift card code (optional)"
                        className="flex-1 rounded-md border border-input bg-background px-3 py-1.5 text-sm font-mono"
                      />
                      <Button size="sm" variant="outline" onClick={handleCheckGiftCard} disabled={checkingGiftCard}>
                        {checkingGiftCard ? <Loader2 className="size-3.5 animate-spin" /> : <Gift className="size-3.5" />}
                        Apply
                      </Button>
                    </div>
                    {giftCardBalance !== null && (
                      <p className="mt-1 text-xs text-primary">
                        Gift card balance: {fmt(giftCardBalance)} — {fmt(giftCardApplied)} will be applied
                      </p>
                    )}
                  </div>

                  <div className="space-y-1 text-sm text-muted-foreground">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span>{fmt(subtotal)}</span>
                    </div>
                    {promoDiscount !== null && (
                      <div className="flex justify-between text-primary">
                        <span>Promo ({promoCode.trim().toUpperCase()})</span>
                        <span>-{fmt(promoDiscount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span>Tax</span>
                      <span>{fmt(tax)}</span>
                    </div>
                    {giftCardApplied > 0 && (
                      <div className="flex justify-between text-primary">
                        <span>Gift card</span>
                        <span>-{fmt(giftCardApplied)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-base font-semibold text-foreground">
                      <span>Total</span>
                      <span>{fmt(total)}</span>
                    </div>
                  </div>

                  {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
                  {!isSignedIn && (
                    <p className="mt-2 text-sm text-muted-foreground">
                      You&apos;ll need to sign in to place this order.
                    </p>
                  )}

                  <Button className="mt-3 w-full" onClick={handleCheckout} disabled={placing}>
                    {placing ? <Loader2 className="size-4 animate-spin" /> : null}
                    {isSignedIn ? 'Place order' : 'Sign in to order'}
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  )
}
