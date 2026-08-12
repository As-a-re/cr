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
    <div className="min-h-screen bg-[#F7F3ED] text-[#292421] font-sans selection:bg-[#D9A441]/30">
      {/* Top Header Bar */}
      <header className="border-b border-[#E3DACD] bg-white/95 backdrop-blur-md sticky top-0 z-50 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#B85C3E] flex items-center justify-center font-bold text-white text-xl font-serif shadow-md shadow-[#B85C3E]/20">
              L
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-serif font-bold text-lg text-[#292421] tracking-wide">Culinary Pulse</span>
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-[#D9A441]/20 text-[#2B211C] border border-[#D9A441]/40">
                  Luxe Platform v2.5
                </span>
              </div>
              <p className="text-xs text-[#776F68] font-mono">Restaurant Operations & Predictive Intelligence</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Button
              onClick={() => setAiModalOpen(true)}
              size="sm"
              className="bg-[#D9A441]/15 hover:bg-[#D9A441]/25 text-[#2B211C] border border-[#D9A441]/40 text-xs font-semibold gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#B85C3E]" />
              <span className="hidden sm:inline">Operations Copilot</span>
            </Button>

            <Link href="/sign-in">
              <Button variant="outline" size="sm" className="border-[#E3DACD] text-[#292421] text-xs hover:bg-[#EFE9DF] gap-1">
                <LogIn className="w-3.5 h-3.5" /> Sign In
              </Button>
            </Link>

            <Link href="/onboarding/setup">
              <Button size="sm" className="bg-[#B85C3E] hover:bg-[#A04E33] text-white font-bold text-xs gap-1.5 shadow-md shadow-[#B85C3E]/20">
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
          className="p-8 sm:p-10 rounded-3xl bg-[#2B211C] text-[#F7F3ED] border border-[#3B2E28] shadow-2xl relative overflow-hidden flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-8"
        >
          {/* Ambient Background Glows */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-[#D9A441]/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-[#B85C3E]/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 space-y-4 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#D9A441]/20 border border-[#D9A441]/40 text-[#D9A441] text-xs font-mono font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-[#D9A441] animate-pulse" />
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
              className="text-sm sm:text-base text-[#D5CCC1] leading-relaxed font-normal"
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
                className="bg-[#B85C3E] hover:bg-[#9E4A2E] text-white font-bold text-xs py-3 px-5 shadow-lg shadow-[#B85C3E]/30 gap-2"
              >
                <LayoutDashboard className="w-4 h-4" /> Enter Manager Console
              </Button>
              <Button
                onClick={() => handleLaunchRole('Host')}
                variant="outline"
                className="border-[#4A3B33] text-[#F7F3ED] text-xs py-3 px-4 hover:bg-[#3B2E28] gap-2 bg-[#3B2E28]"
              >
                <Grid className="w-4 h-4 text-[#D9A441]" /> Host Floor Plan
              </Button>
              <Button
                onClick={() => handleLaunchRole('Server')}
                variant="outline"
                className="border-[#4A3B33] text-[#F7F3ED] text-xs py-3 px-4 hover:bg-[#3B2E28] gap-2 bg-[#3B2E28]"
              >
                <ShoppingBag className="w-4 h-4 text-[#63B782]" /> Touch POS
              </Button>
            </div>
          </div>

          {/* Platform Overview Card */}
          <div className="bg-[#221A16] border border-[#3B2E28] p-6 rounded-2xl shadow-xl space-y-4 shrink-0 max-w-sm relative z-10">
            <div className="flex items-center justify-between border-b border-[#3B2E28] pb-3">
              <span className="text-xs font-serif font-bold text-[#D9A441] flex items-center gap-2">
                <Zap className="w-4 h-4" /> Built On
              </span>
            </div>

            <div className="space-y-3 text-xs font-mono">
              <div className="flex justify-between items-center text-[#F7F3ED]">
                <span>Data Storage</span>
                <span className="text-[#D9A441] font-bold">PostgreSQL</span>
              </div>
              <div className="flex justify-between items-center text-[#F7F3ED]">
                <span>Authentication</span>
                <span className="text-[#63B782] font-bold">Secure Sign-In</span>
              </div>
              <div className="flex justify-between items-center text-[#F7F3ED]">
                <span>Payments</span>
                <span className="text-[#D9A441] font-bold">Paystack</span>
              </div>
              <div className="flex justify-between items-center text-[#F7F3ED]">
                <span>Get Started</span>
                <span className="bg-[#B85C3E] text-white px-2 py-0.5 rounded text-xs font-bold">
                  Create an Account
                </span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* User Roles & System Access Section */}
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-2 border-b border-[#E3DACD] pb-4">
            <div>
              <h2 className="text-2xl font-serif font-bold text-[#292421] flex items-center gap-2">
                <Users className="w-6 h-6 text-[#B85C3E]" /> System Users & Role Workspaces
              </h2>
              <p className="text-xs text-[#776F68] mt-1">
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
                  className="p-6 rounded-2xl bg-white border border-[#E3DACD] hover:border-[#B85C3E]/50 transition-all space-y-4 group relative overflow-hidden flex flex-col justify-between shadow-xs"
                >
                  <div className="space-y-3">
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-3">
                        <div className="p-3 rounded-xl bg-[#F7F3ED] border border-[#E3DACD] text-[#B85C3E]">
                          <Icon className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="font-serif font-bold text-lg text-[#292421] group-hover:text-[#B85C3E] transition-colors">
                            {r.title}
                          </h3>
                          <p className="text-xs font-mono text-[#776F68]">Access: {r.access}</p>
                        </div>
                      </div>
                      <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-full bg-[#EFE9DF] text-[#292421] border border-[#E3DACD]">
                        {r.badge}
                      </span>
                    </div>

                    <p className="text-xs text-[#776F68] leading-relaxed">{r.desc}</p>
                  </div>

                  <Button
                    onClick={() => handleLaunchRole(r.role)}
                    className="w-full bg-[#B85C3E] hover:bg-[#9E4A2E] text-white font-bold text-xs py-2.5 gap-2 transition-all mt-2 shadow-xs"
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
        <Card className="p-6 bg-white border-[#E3DACD] rounded-2xl space-y-4 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E3DACD] pb-4">
            <div>
              <h3 className="font-serif font-bold text-lg text-[#292421] flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-[#3F7D5A]" /> Your Data, Persisted Securely
              </h3>
              <p className="text-xs text-[#776F68] mt-1">
                Every reservation, order, and customer profile your team creates is saved directly to your restaurant's
                database — not local demo storage. Sign in to see your live numbers.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link href="/sign-up">
                <Button className="bg-[#B85C3E] hover:bg-[#9E4A2E] text-white font-bold text-xs gap-1.5 h-9">
                  Create Your Account
                </Button>
              </Link>
              <Link href="/sign-in">
                <Button variant="outline" className="border-[#E3DACD] text-[#292421] hover:bg-[#EFE9DF] text-xs gap-1.5 h-9">
                  Sign In
                </Button>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-mono">
            <div className="p-3 bg-[#F7F3ED] rounded-xl border border-[#E3DACD]">
              <span className="text-[#776F68] block">Customer CRM</span>
              <strong className="text-[#292421] text-base">Live DB</strong>
            </div>
            <div className="p-3 bg-[#F7F3ED] rounded-xl border border-[#E3DACD]">
              <span className="text-[#776F68] block">Reservations</span>
              <strong className="text-[#3F7D5A] text-base">Live DB</strong>
            </div>
            <div className="p-3 bg-[#F7F3ED] rounded-xl border border-[#E3DACD]">
              <span className="text-[#776F68] block">Orders & POS</span>
              <strong className="text-[#B85C3E] text-base">Live DB</strong>
            </div>
            <div className="p-3 bg-[#F7F3ED] rounded-xl border border-[#E3DACD]">
              <span className="text-[#776F68] block">Payments</span>
              <strong className="text-[#D9A441] text-base">Paystack</strong>
            </div>
          </div>
        </Card>

        {/* All Available Application Modules */}
        <div className="space-y-4">
          <h2 className="font-serif font-bold text-xl text-[#292421] flex items-center gap-2">
            <Zap className="w-5 h-5 text-[#B85C3E]" /> Complete Platform Modules Directory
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
                  <Card className="p-5 bg-white border-[#E3DACD] rounded-2xl hover:border-[#B85C3E]/60 transition-all cursor-pointer h-full flex flex-col justify-between group shadow-xs">
                    <div className="space-y-2">
                      <div className="w-9 h-9 rounded-xl bg-[#F7F3ED] border border-[#E3DACD] flex items-center justify-center text-[#B85C3E] group-hover:border-[#B85C3E]/40">
                        <Icon className="w-5 h-5" />
                      </div>
                      <h3 className="font-bold text-base text-[#292421] group-hover:text-[#B85C3E] transition-colors">
                        {m.title}
                      </h3>
                      <p className="text-xs text-[#776F68] leading-snug">{m.desc}</p>
                    </div>
                    <div className="pt-4 flex items-center gap-1 text-xs font-bold text-[#B85C3E]">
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
