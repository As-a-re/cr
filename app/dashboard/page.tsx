'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { motion } from 'motion/react'
import { useSession, signOut } from '@/lib/auth-client'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { pageLoadVariants, pageLoadItemVariants } from '@/lib/animations'
import {
  LayoutDashboard,
  Users,
  Calendar,
  ShoppingCart,
  ChefHat,
  Utensils,
  LogOut,
  Settings,
  Plus,
  TrendingUp,
} from 'lucide-react'

export default function DashboardPage() {
  const router = useRouter()
  const { data: session, isPending } = useSession()
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isPending && !session?.user) {
      router.push('/sign-in')
    } else if (!isPending) {
      setLoading(false)
    }
  }, [session, isPending, router])

  if (loading || isPending) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-amber-500/20 mb-4">
            <div className="w-8 h-8 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
          </div>
          <p className="text-slate-400">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  const quickActions = [
    {
      title: 'New Customer',
      desc: 'Add a guest to your database',
      href: '/customers/new',
      icon: Plus,
      color: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    },
    {
      title: 'Create Order',
      desc: 'Start a new table order',
      href: '/admin/pos',
      icon: ShoppingCart,
      color: 'bg-green-500/10 text-green-400 border-green-500/20',
    },
    {
      title: 'New Reservation',
      desc: 'Book a table for a guest',
      href: '/reservations/new',
      icon: Calendar,
      color: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
    },
    {
      title: 'Floor Plan',
      desc: 'Manage table status',
      href: '/admin/floorplan',
      icon: LayoutDashboard,
      color: 'bg-orange-500/10 text-orange-400 border-orange-500/20',
    },
  ]

  const modules = [
    {
      title: 'Reservations',
      desc: 'Manage bookings & no-shows',
      href: '/reservations',
      icon: Calendar,
    },
    {
      title: 'Customers',
      desc: '360° guest profiles',
      href: '/customers',
      icon: Users,
    },
    {
      title: 'POS System',
      desc: 'Order entry & checkout',
      href: '/admin/pos',
      icon: ShoppingCart,
    },
    {
      title: 'Kitchen Display',
      desc: 'Live order tickets',
      href: '/admin/kds',
      icon: ChefHat,
    },
    {
      title: 'Menu',
      desc: 'Food costs & pricing',
      href: '/admin/menu',
      icon: Utensils,
    },
    {
      title: 'Reports',
      desc: 'Sales & performance',
      href: '/admin',
      icon: TrendingUp,
    },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/90 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-tr from-amber-500 to-orange-400 flex items-center justify-center font-bold text-slate-950">
              ⟡
            </div>
            <div>
              <h1 className="font-bold text-white">RestaurantOS</h1>
              <p className="text-xs text-slate-400">Management Dashboard</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              className="border-slate-800 text-slate-300 hover:bg-slate-800"
              onClick={() => router.push('/admin/settings')}
            >
              <Settings className="w-4 h-4 mr-2" />
              Settings
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="border-red-800/30 text-red-400 hover:bg-red-900/20"
              onClick={async () => {
                await signOut()
                router.push('/sign-in')
              }}
            >
              <LogOut className="w-4 h-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <motion.main 
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8"
        initial="hidden"
        animate="visible"
        variants={pageLoadVariants}
      >
        {/* Welcome Card */}
        <motion.div variants={pageLoadItemVariants}>
          <Card className="bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-amber-500/30 p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white">
                Welcome, {session?.user?.name || 'Manager'}!
              </h2>
              <p className="text-slate-400 mt-1">
                Ready to manage your restaurant operations
              </p>
            </div>
            <Link href="/onboarding/setup">
              <Button className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold gap-2">
                <Plus className="w-4 h-4" />
                Add Restaurant
              </Button>
            </Link>
          </div>
          </Card>
        </motion.div>

        {/* Quick Actions */}
        <motion.div className="space-y-4" variants={pageLoadItemVariants}>
          <h3 className="text-lg font-bold text-white">Quick Actions</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {quickActions.map((action) => {
              const Icon = action.icon
              return (
                <Link key={action.href} href={action.href}>
                  <Card className={`p-4 border transition-all hover:border-amber-500/40 cursor-pointer h-full ${action.color}`}>
                    <div className="flex items-start gap-3">
                      <Icon className="w-5 h-5 mt-0.5 flex-shrink-0" />
                      <div>
                        <h4 className="font-semibold text-sm">{action.title}</h4>
                        <p className="text-xs opacity-75 mt-0.5">{action.desc}</p>
                      </div>
                    </div>
                  </Card>
                </Link>
              )
            })}
          </div>
        </motion.div>

        {/* Modules Grid */}
        <motion.div className="space-y-4" variants={pageLoadItemVariants}>
          <h3 className="text-lg font-bold text-white">Modules</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {modules.map((module) => {
              const Icon = module.icon
              return (
                <Link key={module.href} href={module.href}>
                  <Card className="p-6 bg-slate-900/60 border-slate-800 hover:border-amber-500/40 transition-all cursor-pointer h-full flex flex-col">
                    <div className="flex items-start gap-3 mb-3">
                      <div className="p-2 rounded-lg bg-amber-500/10">
                        <Icon className="w-5 h-5 text-amber-400" />
                      </div>
                    </div>
                    <h3 className="font-semibold text-white mb-1">{module.title}</h3>
                    <p className="text-sm text-slate-400">{module.desc}</p>
                  </Card>
                </Link>
              )
            })}
          </div>
        </motion.div>

        {/* Stats Placeholder */}
        <motion.div variants={pageLoadItemVariants}>
        <Card className="bg-slate-900/60 border-slate-800 p-6">
          <h3 className="font-bold text-white mb-4">Today&apos;s Summary</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-amber-400">0</p>
              <p className="text-xs text-slate-400 mt-1">Orders Today</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-emerald-400">0</p>
              <p className="text-xs text-slate-400 mt-1">Reservations</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-sky-400">0</p>
              <p className="text-xs text-slate-400 mt-1">Customers</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-purple-400">$0</p>
              <p className="text-xs text-slate-400 mt-1">Revenue</p>
            </div>
          </div>
        </Card>
        </motion.div>
      </motion.main>
    </div>
  )
}
