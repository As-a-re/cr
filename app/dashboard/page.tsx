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
      <div className="min-h-screen bg-[#F7F3ED] flex items-center justify-center">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#B85C3E]/10 mb-4">
            <div className="w-8 h-8 border-2 border-[#B85C3E]/30 border-t-[#B85C3E] rounded-full animate-spin" />
          </div>
          <p className="text-[#776F68]">Loading dashboard...</p>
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
      color: 'bg-[#F7F3ED] text-[#292421] border-[#E3DACD]',
    },
    {
      title: 'Create Order',
      desc: 'Start a new table order',
      href: '/admin/pos',
      icon: ShoppingCart,
      color: 'bg-[#F7F3ED] text-[#292421] border-[#E3DACD]',
    },
    {
      title: 'New Reservation',
      desc: 'Book a table for a guest',
      href: '/reservations/new',
      icon: Calendar,
      color: 'bg-[#F7F3ED] text-[#292421] border-[#E3DACD]',
    },
    {
      title: 'Floor Plan',
      desc: 'Manage table status',
      href: '/admin/floorplan',
      icon: LayoutDashboard,
      color: 'bg-[#F7F3ED] text-[#292421] border-[#E3DACD]',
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
    <div className="min-h-screen bg-[#F7F3ED] text-[#292421]">
      {/* Header */}
      <header className="border-b border-[#E3DACD] bg-white sticky top-0 z-50 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#B85C3E] flex items-center justify-center font-bold text-white">
              ⟡
            </div>
            <div>
              <h1 className="font-bold text-[#292421]">RestaurantOS</h1>
              <p className="text-xs text-[#776F68]">Management Dashboard</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              className="border-[#E3DACD] text-[#292421] hover:bg-[#EFE9DF]"
              onClick={() => router.push('/admin/settings')}
            >
              <Settings className="w-4 h-4 mr-2 text-[#776F68]" />
              Settings
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="border-[#C6534B]/30 text-[#C6534B] hover:bg-[#C6534B]/10"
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
          <Card className="bg-[#2B211C] text-[#F7F3ED] border border-[#3B2E28] p-6 sm:p-8 shadow-md">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold text-white">
                  Welcome, {session?.user?.name || 'Manager'}!
                </h2>
                <p className="text-[#D5CCC1] mt-1">
                  Ready to manage your restaurant operations
                </p>
              </div>
              <Link href="/onboarding/setup">
                <Button className="bg-[#B85C3E] hover:bg-[#9E4A2E] text-white font-bold gap-2">
                  <Plus className="w-4 h-4" />
                  Add Restaurant
                </Button>
              </Link>
            </div>
          </Card>
        </motion.div>

        {/* Quick Actions */}
        <motion.div className="space-y-4" variants={pageLoadItemVariants}>
          <h3 className="text-lg font-bold text-[#292421]">Quick Actions</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {quickActions.map((action) => {
              const Icon = action.icon
              return (
                <Link key={action.href} href={action.href}>
                  <Card className={`p-4 border transition-all hover:border-[#B85C3E]/50 cursor-pointer h-full bg-white ${action.color}`}>
                    <div className="flex items-start gap-3">
                      <Icon className="w-5 h-5 mt-0.5 flex-shrink-0 text-[#B85C3E]" />
                      <div>
                        <h4 className="font-semibold text-sm text-[#292421]">{action.title}</h4>
                        <p className="text-xs text-[#776F68] mt-0.5">{action.desc}</p>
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
          <h3 className="text-lg font-bold text-[#292421]">Modules</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {modules.map((module) => {
              const Icon = module.icon
              return (
                <Link key={module.href} href={module.href}>
                  <Card className="p-6 bg-white border-[#E3DACD] hover:border-[#B85C3E]/50 transition-all cursor-pointer h-full flex flex-col shadow-xs">
                    <div className="flex items-start gap-3 mb-3">
                      <div className="p-2 rounded-lg bg-[#F7F3ED] text-[#B85C3E]">
                        <Icon className="w-5 h-5" />
                      </div>
                    </div>
                    <h3 className="font-semibold text-[#292421] mb-1">{module.title}</h3>
                    <p className="text-sm text-[#776F68]">{module.desc}</p>
                  </Card>
                </Link>
              )
            })}
          </div>
        </motion.div>

        {/* Stats Placeholder */}
        <motion.div variants={pageLoadItemVariants}>
          <Card className="bg-white border-[#E3DACD] p-6 shadow-xs">
            <h3 className="font-bold text-[#292421] mb-4">Today&apos;s Summary</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-3 bg-[#F7F3ED] rounded-xl border border-[#E3DACD]">
                <p className="text-2xl font-bold text-[#B85C3E]">0</p>
                <p className="text-xs text-[#776F68] mt-1">Orders Today</p>
              </div>
              <div className="text-center p-3 bg-[#F7F3ED] rounded-xl border border-[#E3DACD]">
                <p className="text-2xl font-bold text-[#3F7D5A]">0</p>
                <p className="text-xs text-[#776F68] mt-1">Reservations</p>
              </div>
              <div className="text-center p-3 bg-[#F7F3ED] rounded-xl border border-[#E3DACD]">
                <p className="text-2xl font-bold text-[#D9A441]">0</p>
                <p className="text-xs text-[#776F68] mt-1">Customers</p>
              </div>
              <div className="text-center p-3 bg-[#F7F3ED] rounded-xl border border-[#E3DACD]">
                <p className="text-2xl font-bold text-[#2B211C]">$0</p>
                <p className="text-xs text-[#776F68] mt-1">Revenue</p>
              </div>
            </div>
          </Card>
        </motion.div>
      </motion.main>
    </div>
  )
}
