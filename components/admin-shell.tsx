'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard,
  Grid,
  ShoppingBag,
  ChefHat,
  CalendarCheck,
  Users,
  UtensilsCrossed,
  Package,
  Megaphone,
  BarChart3,
  UserCheck,
  CalendarClock,
  Building2,
  Star,
  Settings,
  Sparkles,
  Bell,
  Search,
  ChevronDown,
  HelpCircle,
  Menu as MenuIcon,
  X,
  Award,
  Gift,
  Percent,
  DollarSign,
  Clock,
  Layers,
  MessageSquare,
  Share2,
  Radio,
  ShieldCheck,
  Lock,
  ListOrdered,
  FileText,
  Home,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useCRM } from '@/lib/crm-store'
import { getDashboardContext } from '@/app/actions/dashboard-context'
import { getSwitchableRestaurants, setActiveRestaurant } from '@/app/actions/restaurant-switcher'
import { AIAssistantModal } from './ai-assistant-modal'

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { activeRole, setActiveRole, notifications, clearNotifications } = useCRM()
  const [restaurantName, setRestaurantName] = useState<string | null>(null)
  const [restaurantId, setRestaurantId] = useState<string | null>(null)
  const [switchableRestaurants, setSwitchableRestaurants] = useState<
    Awaited<ReturnType<typeof getSwitchableRestaurants>>
  >([])
  const [switcherOpen, setSwitcherOpen] = useState(false)
  const [switching, setSwitching] = useState(false)

  useEffect(() => {
    getDashboardContext().then((ctx) => {
      setRestaurantName(ctx.restaurant?.name ?? 'Set up your restaurant')
      setRestaurantId(ctx.restaurant?.id ?? null)
    })
    getSwitchableRestaurants().then(setSwitchableRestaurants).catch(() => {})
  }, [])

  const handleSwitchRestaurant = async (id: string) => {
    if (id === restaurantId) {
      setSwitcherOpen(false)
      return
    }
    setSwitching(true)
    try {
      await setActiveRestaurant(id)
      router.refresh()
      const ctx = await getDashboardContext()
      setRestaurantName(ctx.restaurant?.name ?? null)
      setRestaurantId(ctx.restaurant?.id ?? null)
    } finally {
      setSwitching(false)
      setSwitcherOpen(false)
    }
  }

  const [aiModalOpen, setAiModalOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  const handleRoleSwitch = (role: 'Manager' | 'Server' | 'Chef' | 'Host' | 'Admin') => {
    setActiveRole(role)
    if (role === 'Host') router.push('/admin/floorplan')
    else if (role === 'Server') router.push('/admin/pos')
    else if (role === 'Chef') router.push('/admin/kds')
    else if (role === 'Manager' || role === 'Admin') router.push('/admin')
  }

  const navSections = [
    {
      title: 'Floor & Kitchen',
      sectionIcon: UtensilsCrossed,
      items: [
        { label: 'Root Portal', href: '/', icon: Home },
        { label: 'Executive Overview', href: '/admin', icon: LayoutDashboard },
        { label: 'All Locations', href: '/admin/locations', icon: Building2 },
        { label: 'Visual Floor Plan', href: '/admin/floorplan', icon: Grid, badge: 'Live' },
        { label: 'Touch POS Terminal', href: '/admin/pos', icon: ShoppingBag, badge: 'Touch' },
        { label: 'Kitchen KDS', href: '/admin/kds', icon: ChefHat, badge: 'Live' },
        { label: 'Kitchen Intelligence', href: '/admin/kitchen-intelligence', icon: Clock },
        { label: 'Order Tracking', href: '/admin/orders', icon: ListOrdered },
      ],
    },
    {
      title: 'Guests & Bookings',
      sectionIcon: Users,
      items: [
        { label: 'WhatsApp Inbox', href: '/admin/whatsapp', icon: MessageSquare, badge: 'API' },
        { label: 'Reservations', href: '/reservations', icon: CalendarCheck },
        { label: 'Waitlist Queue', href: '/waitlist', icon: Users },
        { label: '360° Customers', href: '/customers', icon: Users },
        { label: 'Loyalty Program', href: '/admin/loyalty', icon: Award },
        { label: 'Gift Cards', href: '/admin/gift-cards', icon: Gift },
        { label: 'Promotions', href: '/admin/promotions', icon: Percent },
        { label: 'Customer Segments', href: '/admin/segmentation', icon: Layers },
        { label: 'Feedback Inbox', href: '/admin/feedback', icon: MessageSquare },
        { label: 'Reviews', href: '/admin/reviews', icon: Star },
      ],
    },
    {
      title: 'Inventory & Menu',
      sectionIcon: Package,
      items: [
        { label: 'Menu Engineering', href: '/admin/menu', icon: UtensilsCrossed },
        { label: 'Inventory Dashboard', href: '/admin/inventory', icon: Package },
        { label: 'Supplier Orders', href: '/admin/inventory/suppliers', icon: Share2 },
        { label: 'Waste Tracker', href: '/admin/inventory/waste', icon: FileText },
      ],
    },
    {
      title: 'Marketing & Staff',
      sectionIcon: Megaphone,
      items: [
        { label: 'Campaigns & SMS', href: '/admin/marketing', icon: Megaphone, badge: 'Smart' },
        { label: 'Social Monitor', href: '/admin/marketing/social', icon: Radio },
        { label: 'Staff Roster', href: '/admin/staff', icon: UserCheck },
        { label: 'Schedule & Time Clock', href: '/admin/schedule', icon: CalendarClock },
        { label: 'Staff Performance', href: '/admin/staff/performance', icon: BarChart3 },
      ],
    },
    {
      title: 'System & Admin',
      sectionIcon: Settings,
      items: [
        { label: 'Analytics & Forecast', href: '/admin/analytics', icon: BarChart3 },
        { label: 'Financial Overview', href: '/admin/finance', icon: DollarSign },
        { label: 'Integration Hub', href: '/admin/integrations', icon: Share2 },
        { label: 'User Roles & Access', href: '/admin/roles', icon: ShieldCheck },
        { label: 'Data Privacy & Audit', href: '/admin/privacy', icon: Lock },
        { label: 'Settings', href: '/admin/settings', icon: Settings },
      ],
    }
  ]

  const [openSections, setOpenSections] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {}
    navSections.forEach((sec, i) => {
      const hasActive = sec.items.some((item) => item.href === pathname)
      initial[sec.title] = hasActive || i === 0
    })
    return initial
  })

  useEffect(() => {
    navSections.forEach((sec) => {
      if (sec.items.some((item) => item.href === pathname)) {
        setOpenSections((prev) => ({ ...prev, [sec.title]: true }))
      }
    })
  }, [pathname])

  const toggleSection = (title: string) => {
    setOpenSections((prev) => ({ ...prev, [title]: !prev[title] }))
  }

  return (
    <div className="flex h-screen bg-[#F7F3ED] text-[#292421] overflow-hidden font-sans">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex w-64 border-r border-[#3B2E28] bg-[#2B211C] text-[#F7F3ED] flex-col z-20">
        {/* Brand Header */}
        <div className="p-5 border-b border-[#3B2E28] flex items-center justify-between">
          <Link href="/admin" className="flex items-center gap-3 group">
            <div className="w-9 h-9 rounded-xl bg-[#B85C3E] flex items-center justify-center font-serif font-bold text-white text-xl shadow-lg shadow-[#B85C3E]/30 group-hover:scale-105 transition-transform">
              L
            </div>
            <div>
              <h1 className="font-serif font-bold text-base tracking-tight text-white group-hover:text-[#D9A441] transition-colors">
                Luxe CRM
              </h1>
              <p className="text-xs uppercase tracking-widest text-[#D9A441] font-semibold">
                Operations Platform
              </p>
            </div>
          </Link>
        </div>

        {/* Restaurant Name (real, from your account) — becomes a switcher when you own more than one */}
        <div className="px-4 py-3 border-b border-[#3B2E28] bg-[#221A16] relative">
          {switchableRestaurants.length > 1 ? (
            <>
              <button
                onClick={() => setSwitcherOpen((o) => !o)}
                disabled={switching}
                className="flex items-center justify-between w-full bg-[#3B2E28] border border-[#4A3B33] rounded-lg px-2.5 py-1.5 text-xs text-[#F7F3ED] hover:border-[#D9A441]/60 transition-colors disabled:opacity-60"
              >
                <span className="truncate font-medium">{restaurantName || 'Loading…'}</span>
                <ChevronDown className={`w-3.5 h-3.5 text-[#D5CCC1] shrink-0 ml-1 transition-transform ${switcherOpen ? 'rotate-180' : ''}`} />
              </button>
              {switcherOpen && (
                <div className="absolute left-4 right-4 top-full mt-1 z-30 bg-[#2B211C] border border-[#4A3B33] rounded-lg shadow-xl overflow-hidden">
                  {switchableRestaurants.map((r) => (
                    <button
                      key={r.id}
                      onClick={() => handleSwitchRestaurant(r.id)}
                      className={`w-full text-left px-3 py-2 text-xs truncate hover:bg-[#3B2E28] transition-colors ${
                        r.id === restaurantId ? 'text-[#D9A441] font-semibold' : 'text-[#F7F3ED]'
                      }`}
                    >
                      {r.name}
                    </button>
                  ))}
                  <Link
                    href="/admin/restaurants/new"
                    onClick={() => setSwitcherOpen(false)}
                    className="block w-full text-left px-3 py-2 text-xs text-[#D5CCC1] border-t border-[#3B2E28] hover:bg-[#3B2E28] hover:text-white transition-colors"
                  >
                    + Add restaurant
                  </Link>
                </div>
              )}
            </>
          ) : (
            <Link
              href="/admin/restaurants"
              className="flex items-center justify-between w-full bg-[#3B2E28] border border-[#4A3B33] rounded-lg px-2.5 py-1.5 text-xs text-[#F7F3ED] hover:border-[#D9A441]/60 transition-colors"
            >
              <span className="truncate font-medium">{restaurantName || 'Loading…'}</span>
              <ChevronDown className="w-3.5 h-3.5 text-[#D5CCC1] shrink-0 ml-1" />
            </Link>
          )}
        </div>

        {/* Navigation Items grouped by dropdown sections */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
          {navSections.map((sec, idx) => {
            const SecIcon = sec.sectionIcon
            const isOpen = !!openSections[sec.title]
            const hasActiveItem = sec.items.some((item) => item.href === pathname)

            return (
              <div key={idx} className="space-y-1">
                {/* Main Section Heading Dropdown Button */}
                <button
                  onClick={() => toggleSection(sec.title)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all border ${
                    hasActiveItem
                      ? 'bg-[#3B2E28] border-[#B85C3E]/60 text-white shadow-xs'
                      : 'bg-[#221A16]/80 hover:bg-[#3B2E28]/80 border-[#3B2E28] text-[#F7F3ED]'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <SecIcon className={`w-4 h-4 ${hasActiveItem ? 'text-[#B85C3E]' : 'text-[#D9A441]'}`} />
                    <span className="tracking-wide font-medium">{sec.title}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#1A1310] text-[#D5CCC1] font-normal">
                      {sec.items.length}
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-[#D5CCC1] transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#D9A441]' : ''
                      }`}
                    />
                  </div>
                </button>

                {/* Sub-items list dropdown */}
                {isOpen && (
                  <div className="border-l-2 border-[#3B2E28] ml-3 pl-2 py-1 space-y-1 animate-in fade-in duration-150">
                    {sec.items.map((item) => {
                      const Icon = item.icon
                      const isActive = pathname === item.href
                      return (
                        <Link key={item.href} href={item.href}>
                          <button
                            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                              isActive
                                ? 'bg-[#B85C3E] text-white font-semibold shadow-xs'
                                : 'text-[#D5CCC1] hover:text-white hover:bg-[#3B2E28]'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-[#D5CCC1]'}`} />
                              <span className="truncate">{item.label}</span>
                            </div>
                            {item.badge && (
                              <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-full bg-[#3F7D5A]/30 text-[#63B782] border border-[#3F7D5A]/50">
                                {item.badge}
                              </span>
                            )}
                          </button>
                        </Link>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-[#3B2E28] bg-[#221A16] space-y-2">
          <Button
            onClick={() => setAiModalOpen(true)}
            className="w-full bg-[#B85C3E] hover:bg-[#9E4A2E] text-white font-semibold text-xs py-2 shadow-md flex items-center justify-center gap-2"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#D9A441]" />
            <span>Operations Center</span>
          </Button>

          <Link href="/onboarding/setup">
            <Button variant="ghost" className="w-full text-xs text-[#D5CCC1] hover:text-white hover:bg-[#3B2E28] justify-start gap-2 h-8">
              <HelpCircle className="w-3.5 h-3.5" /> Setup Wizard
            </Button>
          </Link>
        </div>
      </aside>

      {/* Main Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header Bar */}
        <header className="h-16 border-b border-[#E3DACD] bg-white/90 backdrop-blur-xl px-4 lg:px-8 flex items-center justify-between gap-4 z-10 sticky top-0 shadow-xs">
          {/* Mobile Toggle */}
          <div className="flex items-center gap-3 lg:hidden">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="text-[#292421] hover:bg-[#EFE9DF]"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <MenuIcon className="w-5 h-5" />}
            </Button>
            <span className="font-serif font-bold text-[#B85C3E] text-lg">Luxe CRM</span>
          </div>

          {/* Quick Search */}
          <div className="hidden md:flex items-center flex-1 max-w-md relative">
            <Search className="w-4 h-4 text-[#776F68] absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              placeholder="Search customers, reservations, orders, menu..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#F7F3ED] border border-[#E3DACD] rounded-xl pl-9 pr-4 py-1.5 text-xs text-[#292421] placeholder-[#776F68] focus:border-[#B85C3E] outline-none transition-all"
            />
          </div>

          {/* Right Action Bar */}
          <div className="flex items-center gap-3">
            {/* Role Switcher */}
            <div className="hidden sm:flex items-center gap-1 bg-[#EFE9DF] p-1 rounded-xl border border-[#E3DACD] text-xs">
              {(['Manager', 'Host', 'Server', 'Chef', 'Admin'] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => handleRoleSwitch(r)}
                  className={`px-2.5 py-1 rounded-lg transition-colors font-medium text-xs ${
                    activeRole === r
                      ? 'bg-[#B85C3E] text-white font-bold shadow-xs'
                      : 'text-[#776F68] hover:text-[#292421]'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>

            {/* Assistant Floating Button */}
            <Button
              onClick={() => setAiModalOpen(true)}
              size="sm"
              className="bg-[#D9A441]/15 hover:bg-[#D9A441]/25 text-[#2B211C] border border-[#D9A441]/40 text-xs gap-1.5 font-semibold"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#B85C3E]" />
              <span className="hidden sm:inline">Assistant</span>
            </Button>

            {/* Notifications Dropdown */}
            <div className="relative">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setNotifOpen(!notifOpen)}
                className="relative text-[#292421] hover:bg-[#EFE9DF]"
              >
                <Bell className="w-4 h-4" />
                {notifications.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#B85C3E] ring-4 ring-white animate-pulse" />
                )}
              </Button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-[#E3DACD] rounded-2xl shadow-2xl p-4 z-50 animate-in fade-in duration-150 text-[#292421]">
                  <div className="flex justify-between items-center mb-3 pb-2 border-b border-[#E3DACD]">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#292421]">Live Operations Alerts</h3>
                    {notifications.length > 0 && (
                      <button onClick={clearNotifications} className="text-xs text-[#B85C3E] hover:underline font-semibold">
                        Clear all
                      </button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-xs text-[#776F68] text-center py-4">All systems clear. No new alerts.</p>
                  ) : (
                    <div className="space-y-2.5 max-h-64 overflow-y-auto">
                      {notifications.map((n) => (
                        <div key={n.id} className="p-2.5 bg-[#F7F3ED] border border-[#E3DACD] rounded-xl text-xs space-y-1">
                          <div className="flex justify-between items-center">
                            <span className="font-bold text-[#292421]">{n.title}</span>
                            <span className="text-xs text-[#776F68]">{n.time}</span>
                          </div>
                          <p className="text-xs text-[#776F68] leading-tight">{n.message}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* User Profile Avatar */}
            <div className="flex items-center gap-2 pl-2 border-l border-[#E3DACD]">
              <div className="w-8 h-8 rounded-full bg-[#B85C3E] flex items-center justify-center font-bold text-white text-xs">
                {activeRole[0]}
              </div>
              <div className="hidden xl:block text-left">
                <p className="text-xs font-bold text-[#292421] leading-tight">Executive CRM</p>
                <p className="text-xs text-[#776F68] font-mono">{activeRole} Mode</p>
              </div>
            </div>
          </div>
        </header>

        {/* Mobile Menu Overlay */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-40 bg-[#2B211C] text-[#F7F3ED] pt-20 p-6 flex flex-col gap-3 overflow-y-auto">
            {navSections.map((sec, idx) => {
              const SecIcon = sec.sectionIcon
              const isOpen = !!openSections[sec.title]
              const hasActiveItem = sec.items.some((item) => item.href === pathname)

              return (
                <div key={idx} className="space-y-2">
                  <button
                    onClick={() => toggleSection(sec.title)}
                    className={`w-full flex items-center justify-between p-3 rounded-xl text-sm font-semibold border ${
                      hasActiveItem
                        ? 'bg-[#3B2E28] border-[#B85C3E] text-white'
                        : 'bg-[#221A16] border-[#3B2E28] text-[#F7F3ED]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <SecIcon className="w-5 h-5 text-[#D9A441]" />
                      <span>{sec.title}</span>
                    </div>
                    <ChevronDown className={`w-4 h-4 text-[#D5CCC1] transition-transform ${isOpen ? 'rotate-180 text-[#D9A441]' : ''}`} />
                  </button>

                  {isOpen && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-3 border-l-2 border-[#3B2E28]">
                      {sec.items.map((item) => {
                        const Icon = item.icon
                        const isActive = pathname === item.href
                        return (
                          <Link key={item.href} href={item.href} onClick={() => setMobileMenuOpen(false)}>
                            <button
                              className={`w-full flex items-center justify-between p-2.5 rounded-xl text-xs font-medium ${
                                isActive ? 'bg-[#B85C3E] text-white font-bold' : 'text-[#D5CCC1] bg-[#3B2E28]/60 border border-[#4A3B33]'
                              }`}
                            >
                              <div className="flex items-center gap-2.5">
                                <Icon className="w-4 h-4 text-[#D9A441]" />
                                <span>{item.label}</span>
                              </div>
                            </button>
                          </Link>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}

        {/* Main Route View */}
        <main className="flex-1 overflow-y-auto bg-[#F7F3ED] p-4 lg:p-8 custom-scrollbar">
          {children}
        </main>
      </div>

      {/* Global AI Assistant Modal */}
      <AIAssistantModal isOpen={aiModalOpen} onClose={() => setAiModalOpen(false)} />
    </div>
  )
}
