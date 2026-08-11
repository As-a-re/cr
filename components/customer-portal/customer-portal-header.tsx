'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Utensils, Calendar, User, MapPin, Phone, ShoppingBag, ChevronRight } from 'lucide-react'

type HeaderProps = {
  slug: string
  restaurantName: string
  address?: string | null
  phone?: string | null
  cartItemCount?: number
  cartTotalFormatted?: string
  onOpenCart?: () => void
  customerName?: string | null
  loyaltyPoints?: number
}

export function CustomerPortalHeader({
  slug,
  restaurantName,
  address,
  phone,
  cartItemCount = 0,
  cartTotalFormatted,
  onOpenCart,
  customerName,
  loyaltyPoints,
}: HeaderProps) {
  const pathname = usePathname()

  const isMenu = pathname.startsWith(`/order/${slug}`)
  const isReserve = pathname.startsWith(`/reserve/${slug}`)
  const isAccount = pathname.startsWith(`/account/${slug}`)

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/95 backdrop-blur-md">
      {/* Top micro banner for quick info */}
      {(address || phone) && (
        <div className="border-b border-slate-900 bg-slate-900/60 px-4 py-1.5 text-xs text-slate-400">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-4">
              {address && (
                <span className="inline-flex items-center gap-1 text-slate-300">
                  <MapPin className="size-3 text-amber-400" />
                  <span className="truncate">{address}</span>
                </span>
              )}
              {phone && (
                <span className="inline-flex items-center gap-1 text-slate-300">
                  <Phone className="size-3 text-amber-400" />
                  <span>{phone}</span>
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 text-slate-400">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-400 border border-emerald-500/20">
                <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Open for Orders & Reservations
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Main Navbar */}
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        {/* Brand / Restaurant Name */}
        <Link
          href={`/order/${slug}`}
          className="group flex items-center gap-3 transition-opacity hover:opacity-90"
        >
          <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 shadow-md shadow-amber-500/10 border border-amber-400/30">
            <Utensils className="size-5 text-slate-950 font-bold" />
          </div>
          <div>
            <h1 className="font-serif text-xl font-bold tracking-tight text-white group-hover:text-amber-400 transition-colors">
              {restaurantName}
            </h1>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-widest text-[10px]">
              Customer Portal
            </p>
          </div>
        </Link>

        {/* Navigation Tabs */}
        <nav className="hidden md:flex items-center gap-1 rounded-xl bg-slate-900/90 p-1 border border-slate-800">
          <Link
            href={`/order/${slug}`}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all ${
              isMenu
                ? 'bg-amber-500 text-slate-950 font-semibold shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Utensils className="size-4" />
            Menu & Order
          </Link>
          <Link
            href={`/reserve/${slug}`}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all ${
              isReserve
                ? 'bg-amber-500 text-slate-950 font-semibold shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Calendar className="size-4" />
            Book a Table
          </Link>
          <Link
            href={`/account/${slug}`}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all ${
              isAccount
                ? 'bg-amber-500 text-slate-950 font-semibold shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <User className="size-4" />
            My Account & VIP
            {loyaltyPoints !== undefined && loyaltyPoints > 0 && (
              <span className="ml-1 rounded-full bg-slate-950/40 px-2 py-0.5 text-[11px] font-mono text-amber-300 border border-amber-400/30">
                {loyaltyPoints} pts
              </span>
            )}
          </Link>
        </nav>

        {/* Right side controls */}
        <div className="flex items-center gap-2">
          {/* Cart trigger button if items added */}
          {onOpenCart && cartItemCount > 0 && (
            <button
              onClick={onOpenCart}
              className="relative flex items-center gap-2 rounded-xl bg-amber-500 px-3.5 py-2 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/20 hover:bg-amber-400 active:scale-95 transition-all"
            >
              <ShoppingBag className="size-4" />
              <span className="hidden sm:inline">Cart</span>
              <span className="flex size-5 items-center justify-center rounded-full bg-slate-950 text-xs text-amber-400 font-mono">
                {cartItemCount}
              </span>
              {cartTotalFormatted && (
                <span className="hidden md:inline border-l border-slate-950/20 pl-2 text-slate-950">
                  {cartTotalFormatted}
                </span>
              )}
            </button>
          )}

          {/* Account button for mobile / quick user indicator */}
          <Link
            href={`/account/${slug}`}
            className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-all ${
              isAccount
                ? 'border-amber-500/50 bg-amber-500/10 text-amber-400'
                : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700 hover:text-white'
            }`}
          >
            <User className="size-4 text-amber-400" />
            <span className="max-w-[100px] truncate sm:max-w-none">
              {customerName ? `Hi, ${customerName}` : 'Sign In'}
            </span>
          </Link>
        </div>
      </div>

      {/* Mobile nav tab row */}
      <div className="flex md:hidden border-t border-slate-900 bg-slate-950 px-2 py-1.5 justify-around text-xs">
        <Link
          href={`/order/${slug}`}
          className={`flex flex-1 items-center justify-center gap-1.5 py-1.5 rounded-lg font-medium transition-colors ${
            isMenu ? 'bg-amber-500/15 text-amber-400 font-semibold border border-amber-500/30' : 'text-slate-400'
          }`}
        >
          <Utensils className="size-3.5" />
          Menu
        </Link>
        <Link
          href={`/reserve/${slug}`}
          className={`flex flex-1 items-center justify-center gap-1.5 py-1.5 rounded-lg font-medium transition-colors ${
            isReserve ? 'bg-amber-500/15 text-amber-400 font-semibold border border-amber-500/30' : 'text-slate-400'
          }`}
        >
          <Calendar className="size-3.5" />
          Reserve
        </Link>
        <Link
          href={`/account/${slug}`}
          className={`flex flex-1 items-center justify-center gap-1.5 py-1.5 rounded-lg font-medium transition-colors ${
            isAccount ? 'bg-amber-500/15 text-amber-400 font-semibold border border-amber-500/30' : 'text-slate-400'
          }`}
        >
          <User className="size-3.5" />
          Account
        </Link>
      </div>
    </header>
  )
}
