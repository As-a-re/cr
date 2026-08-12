'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Utensils, Calendar, User, MapPin, Phone, ShoppingBag } from 'lucide-react'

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
    <header className="sticky top-0 z-40 border-b border-[#3B2E28] bg-[#2B211C] text-[#F7F3ED] shadow-md">
      {/* Top micro banner for quick info */}
      {(address || phone) && (
        <div className="border-b border-[#3B2E28] bg-[#221A16] px-4 py-1.5 text-xs text-[#D5CCC1]">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-4">
              {address && (
                <span className="inline-flex items-center gap-1 text-[#F7F3ED]">
                  <MapPin className="size-3 text-[#D9A441]" />
                  <span className="truncate">{address}</span>
                </span>
              )}
              {phone && (
                <span className="inline-flex items-center gap-1 text-[#F7F3ED]">
                  <Phone className="size-3 text-[#D9A441]" />
                  <span>{phone}</span>
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 text-[#D5CCC1]">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#3F7D5A]/20 px-2.5 py-0.5 text-[11px] font-medium text-[#63B782] border border-[#3F7D5A]/40">
                <span className="size-1.5 rounded-full bg-[#63B782] animate-pulse" />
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
          <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#B85C3E] to-[#9E4A2E] shadow-md border border-[#D9A441]/30 text-white">
            <Utensils className="size-5 font-bold" />
          </div>
          <div>
            <h1 className="font-serif text-xl font-bold tracking-tight text-white group-hover:text-[#D9A441] transition-colors">
              {restaurantName}
            </h1>
            <p className="text-[10px] font-semibold text-[#D9A441] uppercase tracking-widest">
              Guest Portal
            </p>
          </div>
        </Link>

        {/* Navigation Tabs */}
        <nav className="hidden md:flex items-center gap-1 rounded-xl bg-[#221A16] p-1 border border-[#3B2E28]">
          <Link
            href={`/order/${slug}`}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all ${
              isMenu
                ? 'bg-[#B85C3E] text-white font-semibold shadow-xs'
                : 'text-[#D5CCC1] hover:text-white hover:bg-[#3B2E28]'
            }`}
          >
            <Utensils className="size-4" />
            Menu & Order
          </Link>
          <Link
            href={`/reserve/${slug}`}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all ${
              isReserve
                ? 'bg-[#B85C3E] text-white font-semibold shadow-xs'
                : 'text-[#D5CCC1] hover:text-white hover:bg-[#3B2E28]'
            }`}
          >
            <Calendar className="size-4" />
            Book a Table
          </Link>
          <Link
            href={`/account/${slug}`}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all ${
              isAccount
                ? 'bg-[#B85C3E] text-white font-semibold shadow-xs'
                : 'text-[#D5CCC1] hover:text-white hover:bg-[#3B2E28]'
            }`}
          >
            <User className="size-4" />
            My Account & VIP
            {loyaltyPoints !== undefined && loyaltyPoints > 0 && (
              <span className="ml-1 rounded-full bg-[#1A1310] px-2 py-0.5 text-[11px] font-mono text-[#D9A441] border border-[#D9A441]/30">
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
              className="relative flex items-center gap-2 rounded-xl bg-[#B85C3E] hover:bg-[#9E4A2E] px-3.5 py-2 text-sm font-bold text-white shadow-md active:scale-95 transition-all"
            >
              <ShoppingBag className="size-4" />
              <span className="hidden sm:inline">Cart</span>
              <span className="flex size-5 items-center justify-center rounded-full bg-[#2B211C] text-xs text-[#D9A441] font-mono font-bold">
                {cartItemCount}
              </span>
              {cartTotalFormatted && (
                <span className="hidden md:inline border-l border-white/20 pl-2 text-white">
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
                ? 'border-[#D9A441] bg-[#3B2E28] text-[#D9A441]'
                : 'border-[#3B2E28] bg-[#221A16] text-[#F7F3ED] hover:border-[#D9A441]/50 hover:text-white'
            }`}
          >
            <User className="size-4 text-[#D9A441]" />
            <span className="max-w-[100px] truncate sm:max-w-none">
              {customerName ? `Hi, ${customerName}` : 'Sign In'}
            </span>
          </Link>
        </div>
      </div>

      {/* Mobile nav tab row */}
      <div className="flex md:hidden border-t border-[#3B2E28] bg-[#221A16] px-2 py-1.5 justify-around text-xs">
        <Link
          href={`/order/${slug}`}
          className={`flex flex-1 items-center justify-center gap-1.5 py-1.5 rounded-lg font-medium transition-colors ${
            isMenu ? 'bg-[#B85C3E] text-white font-semibold' : 'text-[#D5CCC1]'
          }`}
        >
          <Utensils className="size-3.5" />
          Menu
        </Link>
        <Link
          href={`/reserve/${slug}`}
          className={`flex flex-1 items-center justify-center gap-1.5 py-1.5 rounded-lg font-medium transition-colors ${
            isReserve ? 'bg-[#B85C3E] text-white font-semibold' : 'text-[#D5CCC1]'
          }`}
        >
          <Calendar className="size-3.5" />
          Reserve
        </Link>
        <Link
          href={`/account/${slug}`}
          className={`flex flex-1 items-center justify-center gap-1.5 py-1.5 rounded-lg font-medium transition-colors ${
            isAccount ? 'bg-[#B85C3E] text-white font-semibold' : 'text-[#D5CCC1]'
          }`}
        >
          <User className="size-3.5" />
          Account
        </Link>
      </div>
    </header>
  )
}

