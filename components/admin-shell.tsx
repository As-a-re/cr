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
      items: [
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
      items: [
        { label: 'Menu Engineering', href: '/admin/menu', icon: UtensilsCrossed },
        { label: 'Inventory Dashboard', href: '/admin/inventory', icon: Package },
        { label: 'Supplier Orders', href: '/admin/inventory/suppliers', icon: Share2 },
        { label: 'Waste Tracker', href: '/admin/inventory/waste', icon: FileText },
      ],
    },
    {
      title: 'Marketing & Staff',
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

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 overflow-hidden font-sans">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex w-64 border-r border-slate-800/80 bg-slate-900/60 backdrop-blur-xl flex-col z-20">
        {/* Brand Header */}
        <div className="p-5 border-b border-slate-800/80 flex items-center justify-between">
          <Link href="/admin" className="flex items-center gap-3 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500 to-amber-300 flex items-center justify-center font-serif font-bold text-slate-950 text-xl shadow-lg shadow-amber-500/20 group-hover:scale-105 transition-transform">
              L
            </div>
            <div>
              <h1 className="font-serif font-bold text-base tracking-tight text-white group-hover:text-amber-400 transition-colors">
                Luxe CRM
              </h1>
              <p className="text-xs uppercase tracking-widest text-slate-400 font-semibold">
                Operations Platform
              </p>
            </div>
          </Link>
        </div>

        {/* Restaurant Name (real, from your account) — becomes a switcher when you own more than one */}
        <div className="px-4 py-3 border-b border-slate-800/60 bg-slate-950/40 relative">
          {switchableRestaurants.length > 1 ? (
            <>
              <button
                onClick={() => setSwitcherOpen((o) => !o)}
                disabled={switching}
                className="flex items-center justify-between w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-300 hover:border-amber-500/50 transition-colors disabled:opacity-60"
              >
                <span className="truncate font-medium">{restaurantName || 'Loading…'}</span>
                <ChevronDown className={`w-3.5 h-3.5 text-slate-400 shrink-0 ml-1 transition-transform ${switcherOpen ? 'rotate-180' : ''}`} />
              </button>
              {switcherOpen && (
                <div className="absolute left-4 right-4 top-full mt-1 z-30 bg-slate-900 border border-slate-800 rounded-lg shadow-xl overflow-hidden">
                  {switchableRestaurants.map((r) => (
                    <button
                      key={r.id}
                      onClick={() => handleSwitchRestaurant(r.id)}
                      className={`w-full text-left px-3 py-2 text-xs truncate hover:bg-slate-800 transition-colors ${
                        r.id === restaurantId ? 'text-amber-400 font-semibold' : 'text-slate-300'
                      }`}
                    >
                      {r.name}
                    </button>
                  ))}
                  <Link
                    href="/admin/restaurants/new"
                    onClick={() => setSwitcherOpen(false)}
                    className="block w-full text-left px-3 py-2 text-xs text-slate-400 border-t border-slate-800 hover:bg-slate-800 hover:text-white transition-colors"
                  >
                    + Add restaurant
                  </Link>
                </div>
              )}
            </>
          ) : (
            <Link
              href="/admin/restaurants"
              className="flex items-center justify-between w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-300 hover:border-amber-500/50 transition-colors"
            >
              <span className="truncate font-medium">{restaurantName || 'Loading…'}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-1" />
            </Link>
          )}
        </div>

        {/* Navigation Items grouped by sections */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-4 custom-scrollbar">
          {navSections.map((sec, idx) => (
            <div key={idx} className="space-y-1">
              <p className="px-3 text-xs font-bold uppercase tracking-wider text-slate-400 font-mono">
                {sec.title}
              </p>
              {sec.items.map((item) => {
                const Icon = item.icon
                const isActive = pathname === item.href
                return (
                  <Link key={item.href} href={item.href}>
                    <button
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                        isActive
                          ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30 shadow-sm font-semibold'
                          : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon className={`w-4 h-4 ${isActive ? 'text-amber-400' : 'text-slate-400'}`} />
                        <span>{item.label}</span>
                      </div>
                      {item.badge && (
                        <span className="text-xs font-mono font-bold px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  </Link>
                )
              })}
            </div>
          ))}
        </nav>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-slate-800/80 bg-slate-950/60 space-y-2">
          <Button
            onClick={() => setAiModalOpen(true)}
            className="w-full bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-amber-500/20 hover:from-amber-500/30 hover:to-orange-500/30 text-amber-300 border border-amber-500/40 font-semibold text-xs py-2 shadow-lg shadow-amber-500/10 flex items-center justify-center gap-2"
          >
            <Sparkles className="w-3.5 h-3.5 animate-pulse text-amber-400" />
            <span>Operations Center</span>
          </Button>

          <Link href="/onboarding/setup">
            <Button variant="ghost" className="w-full text-xs text-slate-400 hover:text-slate-200 justify-start gap-2 h-8">
              <HelpCircle className="w-3.5 h-3.5" /> Setup Wizard
            </Button>
          </Link>
        </div>
      </aside>

      {/* Main Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header Bar */}
        <header className="h-16 border-b border-slate-800/80 bg-slate-900/60 backdrop-blur-xl px-4 lg:px-8 flex items-center justify-between gap-4 z-10 sticky top-0">
          {/* Mobile Toggle */}
          <div className="flex items-center gap-3 lg:hidden">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="text-slate-300 hover:text-white"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <MenuIcon className="w-5 h-5" />}
            </Button>
            <span className="font-serif font-bold text-amber-400 text-lg">Luxe CRM</span>
          </div>

          {/* Quick Search */}
          <div className="hidden md:flex items-center flex-1 max-w-md relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              placeholder="Search customers, reservations, orders, menu..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-950/80 border border-slate-800/80 rounded-xl pl-9 pr-4 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:border-amber-500 outline-none transition-all"
            />
          </div>

          {/* Right Action Bar */}
          <div className="flex items-center gap-3">
            {/* Role Switcher */}
            <div className="hidden sm:flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
              {(['Manager', 'Host', 'Server', 'Chef', 'Admin'] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => handleRoleSwitch(r)}
                  className={`px-2.5 py-1 rounded-lg transition-colors font-medium text-xs ${
                    activeRole === r
                      ? 'bg-amber-500 text-slate-950 font-bold shadow'
                      : 'text-slate-400 hover:text-slate-200'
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
              className="bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs gap-1.5 font-semibold"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Assistant</span>
            </Button>

            {/* Notifications Dropdown */}
            <div className="relative">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setNotifOpen(!notifOpen)}
                className="relative text-slate-300 hover:text-white"
              >
                <Bell className="w-4 h-4" />
                {notifications.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-500 ring-4 ring-slate-950 animate-pulse" />
                )}
              </Button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-4 z-50 animate-in fade-in duration-150">
                  <div className="flex justify-between items-center mb-3 pb-2 border-b border-slate-800">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-white">Live Operations Alerts</h3>
                    {notifications.length > 0 && (
                      <button onClick={clearNotifications} className="text-xs text-amber-400 hover:underline">
                        Clear all
                      </button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-4">All systems clear. No new alerts.</p>
                  ) : (
                    <div className="space-y-2.5 max-h-64 overflow-y-auto">
                      {notifications.map((n) => (
                        <div key={n.id} className="p-2.5 bg-slate-950 border border-slate-800/80 rounded-xl text-xs space-y-1">
                          <div className="flex justify-between items-center">
                            <span className="font-bold text-slate-200">{n.title}</span>
                            <span className="text-xs text-slate-400">{n.time}</span>
                          </div>
                          <p className="text-xs text-slate-400 leading-tight">{n.message}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* User Profile Avatar */}
            <div className="flex items-center gap-2 pl-2 border-l border-slate-800">
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-amber-500 to-orange-400 flex items-center justify-center font-bold text-slate-950 text-xs">
                {activeRole[0]}
              </div>
              <div className="hidden xl:block text-left">
                <p className="text-xs font-bold text-white leading-tight">Executive CRM</p>
                <p className="text-xs text-slate-400 font-mono">{activeRole} Mode</p>
              </div>
            </div>
          </div>
        </header>

        {/* Mobile Menu Overlay */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-40 bg-slate-950/95 backdrop-blur-md pt-20 p-6 flex flex-col gap-6 overflow-y-auto">
            {navSections.map((sec, idx) => (
              <div key={idx} className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-amber-400 font-mono">
                  {sec.title}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {sec.items.map((item) => {
                    const Icon = item.icon
                    const isActive = pathname === item.href
                    return (
                      <Link key={item.href} href={item.href} onClick={() => setMobileMenuOpen(false)}>
                        <button
                          className={`w-full flex items-center justify-between p-3 rounded-xl text-sm font-medium ${
                            isActive ? 'bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30' : 'text-slate-300 bg-slate-900/60 border border-slate-800'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <Icon className="w-5 h-5 text-amber-400" />
                            <span>{item.label}</span>
                          </div>
                        </button>
                      </Link>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Main Route View */}
        <main className="flex-1 overflow-y-auto bg-slate-950 p-4 lg:p-8 custom-scrollbar">
          {children}
        </main>
      </div>

      {/* Global AI Assistant Modal */}
      <AIAssistantModal isOpen={aiModalOpen} onClose={() => setAiModalOpen(false)} />
    </div>
  )
}
