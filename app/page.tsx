'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { motion } from 'motion/react'
import { useSession } from '@/lib/auth-client'
import { slideInTextVariants, pageLoadVariants, pageLoadItemVariants } from '@/lib/animations'
import {
  UtensilsCrossed,
  LayoutDashboard,
  Grid,
  ShoppingBag,
  ChefHat,
  Users,
  CalendarCheck,
  Megaphone,
  TrendingUp,
  Settings,
  Sparkles,
  ArrowRight,
  Shield,
  CreditCard,
  Zap,
  UserCheck,
  Lock,
  RotateCcw,
  Trash2,
  CheckCircle2,
  HelpCircle,
  LogIn,
  UserPlus,
  BarChart3,
  Award,
  Layers,
  MessageSquare,
  Package,
  FileText,
  Plug,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useCRM } from '@/lib/crm-store'
import { AIAssistantModal } from '@/components/ai-assistant-modal'

export default function RootPortalPage() {
  const router = useRouter()
  const { data: session } = useSession()
  const [isRedirecting, setIsRedirecting] = useState(false)
  const { activeRole, setActiveRole } = useCRM()
  const [aiModalOpen, setAiModalOpen] = useState(false)

  useEffect(() => {
    if (session?.user && !isRedirecting) {
      setIsRedirecting(true)
      router.push('/dashboard')
    }
  }, [session, router, isRedirecting])

  if (isRedirecting || session?.user) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-amber-500/20 mb-4">
            <div className="w-8 h-8 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
          </div>
          <p className="text-slate-400">Redirecting...</p>
        </div>
      </div>
    )
  }

  const handleLaunchRole = (role: 'Manager' | 'Server' | 'Chef' | 'Host' | 'Admin') => {
    setActiveRole(role)
    router.push('/sign-in')
  }

  const userRolesList = [
    {
      title: 'Executive Manager / Owner',
      role: 'Manager' as const,
      badge: 'Admin Access',
      access: 'Sign-In / Executive PIN',
      desc: 'Real-time sales telemetry, revenue forecasting, staff labor ratios, marketing campaigns, menu margin engineering.',
      icon: LayoutDashboard,
      color: 'from-amber-500/20 to-orange-500/20 border-amber-500/40 text-amber-300',
      action: 'Launch Executive Manager Portal',
    },
    {
      title: 'Host & Maitre D’ Station',
      role: 'Host' as const,
      badge: 'Floor Access',
      access: 'Host Terminal PIN',
      desc: 'Visual 2D floor plan layout, table status, reservation no-show risk prediction, walk-in waitlist SMS queue.',
      icon: Grid,
      color: 'from-sky-500/20 to-blue-500/20 border-sky-500/40 text-sky-300',
      action: 'Launch Visual Floor Plan',
    },
    {
      title: 'Floor Server & Sommelier',
      role: 'Server' as const,
      badge: 'POS Terminal',
      access: 'Server Handheld PIN',
      desc: 'Touch POS order entry, guest preference & allergy alerts, Sommelier wine upsell assistant, split bill receipting.',
      icon: ShoppingBag,
      color: 'from-emerald-500/20 to-teal-500/20 border-emerald-500/40 text-emerald-300',
      action: 'Launch Touch POS Terminal',
    },
    {
      title: 'Kitchen Chef & Line Expo',
      role: 'Chef' as const,
      badge: 'Kitchen Display',
      access: 'Kitchen KDS Display',
      desc: 'Live order ticket line, item preparation bump timers, special allergy flags, kitchen ingredient waste log.',
      icon: ChefHat,
      color: 'from-purple-500/20 to-pink-500/20 border-purple-500/40 text-purple-300',
      action: 'Launch Kitchen KDS View',
    },
  ]

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-amber-500/30">
      {/* Top Header Bar */}
      <header className="border-b border-slate-800/80 bg-slate-900/90 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-400 flex items-center justify-center font-bold text-slate-950 text-xl font-serif shadow-lg shadow-amber-500/20">
              L
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-serif font-bold text-lg text-white tracking-wide">Culinary Pulse</span>
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  Luxe Platform v2.5
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono">Restaurant Operations & Predictive Intelligence</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Button
              onClick={() => setAiModalOpen(true)}
              size="sm"
              className="bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-semibold gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Operations Copilot</span>
            </Button>

            <Link href="/sign-in">
              <Button variant="outline" size="sm" className="border-slate-800 text-slate-300 text-xs hover:bg-slate-800 gap-1">
                <LogIn className="w-3.5 h-3.5" /> Sign In
              </Button>
            </Link>

            <Link href="/onboarding/setup">
              <Button size="sm" className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs gap-1.5 shadow-lg shadow-amber-500/20">
                Setup Wizard
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Portal Body */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
        {/* Luminous Hero Section */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="p-8 sm:p-10 rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900/95 to-amber-950/40 border border-amber-500/30 shadow-2xl relative overflow-hidden flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-8"
        >
          {/* Ambient Background Glows */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-orange-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 space-y-4 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 text-xs font-mono font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
              <span>Full-Stack Operations & Real-Time Data Sync</span>
            </div>
            <motion.h1 
              className="text-3xl sm:text-5xl font-serif font-bold text-white leading-tight tracking-tight"
              initial="hidden"
              animate="visible"
              variants={slideInTextVariants}
            >
              Integrated Restaurant Operations & Predictive CRM
            </motion.h1>
            <motion.p 
              className="text-sm sm:text-base text-slate-300 leading-relaxed font-normal"
              initial="hidden"
              animate="visible"
              variants={slideInTextVariants}
              transition={{ delay: 0.2 }}
            >
              A unified system built for luxury hospitality. Purpose-built views for Managers, Hosts, Servers, Chefs, and AI Operations Copilots. Seamlessly handles live user data with zero mock restrictions.
            </motion.p>

            <div className="flex flex-wrap items-center gap-3 pt-3">
              <Button
                onClick={() => handleLaunchRole('Manager')}
                className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs py-3 px-5 shadow-lg shadow-amber-500/20 gap-2"
              >
                <LayoutDashboard className="w-4 h-4" /> Enter Manager Console
              </Button>
              <Button
                onClick={() => handleLaunchRole('Host')}
                variant="outline"
                className="border-slate-700 text-slate-200 text-xs py-3 px-4 hover:border-amber-500/50 gap-2 bg-slate-900/80"
              >
                <Grid className="w-4 h-4 text-sky-400" /> Host Floor Plan
              </Button>
              <Button
                onClick={() => handleLaunchRole('Server')}
                variant="outline"
                className="border-slate-700 text-slate-200 text-xs py-3 px-4 hover:border-amber-500/50 gap-2 bg-slate-900/80"
              >
                <ShoppingBag className="w-4 h-4 text-emerald-400" /> Touch POS
              </Button>
            </div>
          </div>

          {/* Platform Overview Card */}
          <div className="bg-slate-950/90 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-4 shrink-0 max-w-sm relative z-10">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <span className="text-xs font-serif font-bold text-amber-400 flex items-center gap-2">
                <Zap className="w-4 h-4" /> Built On
              </span>
            </div>

            <div className="space-y-3 text-xs font-mono">
              <div className="flex justify-between items-center text-slate-300">
                <span>Data Storage</span>
                <span className="text-amber-400 font-bold">PostgreSQL</span>
              </div>
              <div className="flex justify-between items-center text-slate-300">
                <span>Authentication</span>
                <span className="text-emerald-400 font-bold">Secure Sign-In</span>
              </div>
              <div className="flex justify-between items-center text-slate-300">
                <span>Payments</span>
                <span className="text-sky-400 font-bold">Paystack</span>
              </div>
              <div className="flex justify-between items-center text-slate-300">
                <span>Get Started</span>
                <span className="bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded text-xs font-bold">
                  Create an Account
                </span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* User Roles & System Access Section */}
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-2 border-b border-slate-800 pb-4">
            <div>
              <h2 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
                <Users className="w-6 h-6 text-amber-400" /> System Users & Role Workspaces
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Select your operational role below to enter the dedicated interface tailored for your shift responsibilities.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {userRolesList.map((r) => {
              const Icon = r.icon
              return (
                <Card
                  key={r.role}
                  className={`p-6 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-amber-500/40 transition-all space-y-4 group relative overflow-hidden flex flex-col justify-between`}
                >
                  <div className="space-y-3">
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-3">
                        <div className={`p-3 rounded-xl bg-gradient-to-br ${r.color} border shadow-inner`}>
                          <Icon className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="font-serif font-bold text-lg text-orange-500 group-hover:text-orange-300 transition-colors">
                            {r.title}
                          </h3>
                          <p className="text-xs font-mono text-slate-400">Access: {r.access}</p>
                        </div>
                      </div>
                      <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                        {r.badge}
                      </span>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">{r.desc}</p>
                  </div>

                  <Button
                    onClick={() => handleLaunchRole(r.role)}
                    className="w-full bg-amber-500/10 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-500/30 font-bold text-xs py-2.5 gap-2 transition-all mt-2"
                  >
                    <span>{r.action}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                </Card>
              )
            })}
          </div>
        </div>

        {/* Data & Security Summary */}
        <Card className="p-6 bg-slate-900/80 border-slate-800 rounded-2xl space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <h3 className="font-serif font-bold text-lg text-white flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-400" /> Your Data, Persisted Securely
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Every reservation, order, and customer profile your team creates is saved directly to your restaurant's
                database — not local demo storage. Sign in to see your live numbers.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link href="/sign-up">
                <Button className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs gap-1.5 h-9">
                  Create Your Account
                </Button>
              </Link>
              <Link href="/sign-in">
                <Button variant="outline" className="border-slate-800 text-slate-300 hover:bg-slate-800 text-xs gap-1.5 h-9">
                  Sign In
                </Button>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-mono">
            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800/80">
              <span className="text-slate-400 block">Customer CRM</span>
              <strong className="text-white text-base">Live DB</strong>
            </div>
            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800/80">
              <span className="text-slate-400 block">Reservations</span>
              <strong className="text-emerald-400 text-base">Live DB</strong>
            </div>
            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800/80">
              <span className="text-slate-400 block">Orders & POS</span>
              <strong className="text-sky-400 text-base">Live DB</strong>
            </div>
            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800/80">
              <span className="text-slate-400 block">Payments</span>
              <strong className="text-amber-400 text-base">Paystack</strong>
            </div>
          </div>
        </Card>

        {/* All Available Application Modules */}
        <div className="space-y-4">
          <h2 className="font-serif font-bold text-xl text-white flex items-center gap-2">
            <Zap className="w-5 h-5 text-amber-400" /> Complete Platform Modules Directory
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { title: 'Executive Overview', href: '/admin', desc: 'KPI cards, floor status, recent bookings, and AI notifications.', icon: LayoutDashboard },
              { title: 'Visual Floor Plan', href: '/admin/floorplan', desc: 'Drag-free table seating, section managers, cover counts, and quick seating.', icon: Grid },
              { title: 'Touch POS Terminal', href: '/admin/pos', desc: 'Rapid menu catalog, item customization, Sommelier wine pairings, receipt printing.', icon: ShoppingBag },
              { title: 'Kitchen Display System (KDS)', href: '/admin/kds', desc: 'Live line order tickets, prep timers, bump bar, allergy flags.', icon: ChefHat },
              { title: 'Reservations Manager', href: '/reservations', desc: 'No-show probability forecasting, automated SMS confirmations, seating.', icon: CalendarCheck },
              { title: '360° Customer Profiles', href: '/customers', desc: 'Lifetime spend, dietary restrictions, favorite dishes, sentiment score.', icon: Users },
              { title: 'Walk-In Waitlist', href: '/waitlist', desc: 'Quoted wait times, position queue, SMS call notification.', icon: Users },
              { title: 'Menu Engineering', href: '/admin/menu', desc: 'Food cost margins, allergen tags, popular badges, price adjustments.', icon: UtensilsCrossed },
              { title: 'Loyalty Program', href: '/admin/loyalty', desc: 'Automated point accruals, tier advancement, reward perks.', icon: Award },
              { title: 'Customer Segments', href: '/admin/segmentation', desc: 'Rule-based filters, high CLV VIPs, win-back promotions.', icon: Layers },
              { title: 'Feedback Inbox', href: '/admin/feedback', desc: 'Post-visit SMS survey responses, server ratings, manager follow-ups.', icon: MessageSquare },
              { title: 'Inventory Dashboard', href: '/admin/inventory', desc: 'Stock alerts, supplier orders, food waste tracking.', icon: Package },
              { title: 'Marketing Campaigns', href: '/admin/marketing', desc: 'Targeted SMS & Email campaigns with AI copywriter.', icon: Megaphone },
              { title: 'Staff Roster & Performance', href: '/admin/staff', desc: 'Shift scheduling, turn rates, check averages, leaderboard.', icon: UserCheck },
              { title: 'Integrations Hub', href: '/admin/integrations', desc: 'Toast POS, Square, OpenTable, DoorDash, QuickBooks sync.', icon: Plug },
              { title: 'User Roles & Access', href: '/admin/roles', desc: 'Granular role-based permissions matrix for staff.', icon: Shield },
              { title: 'Data Privacy & Audit Log', href: '/admin/privacy', desc: 'Security activity logs, export rights, GDPR tools.', icon: Lock },
              { title: 'System Settings', href: '/admin/settings', desc: 'Operating hours, tax rates, printer IP setup, location picker.', icon: Settings },
            ].map((m, idx) => {
              const Icon = m.icon
              return (
                <Link key={idx} href={m.href}>
                  <Card className="p-5 bg-slate-900/80 border-slate-800 rounded-2xl hover:border-amber-500/50 transition-all cursor-pointer h-full flex flex-col justify-between group">
                    <div className="space-y-2">
                      <div className="w-9 h-9 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center text-amber-400 group-hover:border-amber-500/40">
                        <Icon className="w-5 h-5" />
                      </div>
                      <h3 className="font-bold text-base text-orange-500 group-hover:text-orange-300 transition-colors">
                        {m.title}
                      </h3>
                      <p className="text-xs text-slate-400 leading-snug">{m.desc}</p>
                    </div>
                    <div className="pt-4 flex items-center gap-1 text-xs font-bold text-amber-400">
                      <span>Launch Screen</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </Card>
                </Link>
              )
            })}
          </div>
        </div>
      </main>

      {/* Global Operations AI Copilot Modal */}
      <AIAssistantModal isOpen={aiModalOpen} onClose={() => setAiModalOpen(false)} />
    </div>
  )
}
