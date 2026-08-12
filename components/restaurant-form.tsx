'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card } from '@/components/ui/card'
import { createRestaurant } from '@/app/actions/admin'
import { connectWhatsAppAccount } from '@/app/actions/whatsapp'
import { MessageSquare, Sparkles, CheckCircle2, Building2 } from 'lucide-react'

export function RestaurantForm() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [enableWhatsApp, setEnableWhatsApp] = useState(true)
  const [waPhone, setWaPhone] = useState('')
  const [waDisplayName, setWaDisplayName] = useState('')

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const formData = new FormData(e.currentTarget)
    const name = (formData.get('name') as string) || ''
    const phone = (formData.get('phone') as string) || ''

    try {
      const createdRest = await createRestaurant({
        name,
        address: formData.get('address') as string,
        phone,
        email: formData.get('email') as string,
        cuisineType: formData.get('cuisineType') as string,
        timezone: formData.get('timezone') as string,
        maxCapacity: formData.get('maxCapacity')
          ? parseInt(formData.get('maxCapacity') as string)
          : undefined,
      })

      const restaurantId = createdRest?.id

      if (enableWhatsApp && restaurantId) {
        await connectWhatsAppAccount({
          restaurantId,
          phoneNumber: waPhone.trim() || phone || '+233241234567',
          displayName: waDisplayName.trim() || name || 'WhatsApp Business',
          whatsappBusinessAccountId: (formData.get('waBusinessId') as string) || undefined,
          phoneNumberId: (formData.get('waPhoneId') as string) || undefined,
          accessToken: (formData.get('waAccessToken') as string) || undefined,
        })
      }

      router.push('/admin/restaurants')
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create restaurant')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="max-w-2xl mx-auto p-6 md:p-8 bg-slate-900/90 border-slate-800 text-slate-100 shadow-xl rounded-2xl">
      <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-800">
        <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
          <Building2 className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-xl font-serif font-bold text-white">Create New Restaurant</h1>
          <p className="text-xs text-slate-400">Set up location details and communication channels</p>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-3.5 bg-red-950/80 border border-red-800/80 text-red-300 rounded-xl text-xs font-medium">
          {error}
        </div>
      )}

      <form onSubmit={onSubmit} className="space-y-6">
        <div className="space-y-4">
          <h2 className="text-xs uppercase tracking-wider text-amber-400 font-semibold">1. Basic Information</h2>

          <div>
            <Label htmlFor="name" className="text-slate-300 text-xs font-medium mb-1.5 block">Restaurant Name *</Label>
            <Input
              id="name"
              name="name"
              required
              placeholder="e.g. Luxe Bistro & Lounge"
              className="bg-slate-950/60 border-slate-800 text-white focus:border-amber-500 focus:ring-amber-500/20 text-sm"
              onChange={(e) => {
                if (!waDisplayName) setWaDisplayName(e.target.value)
              }}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="cuisineType" className="text-slate-300 text-xs font-medium mb-1.5 block">Cuisine Type</Label>
              <Input
                id="cuisineType"
                name="cuisineType"
                placeholder="French Fine Dining, Italian, etc."
                className="bg-slate-950/60 border-slate-800 text-white focus:border-amber-500 text-sm"
              />
            </div>
            <div>
              <Label htmlFor="maxCapacity" className="text-slate-300 text-xs font-medium mb-1.5 block">Max Capacity (Guests)</Label>
              <Input
                id="maxCapacity"
                name="maxCapacity"
                type="number"
                placeholder="120"
                className="bg-slate-950/60 border-slate-800 text-white focus:border-amber-500 text-sm"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="address" className="text-slate-300 text-xs font-medium mb-1.5 block">Address</Label>
            <Input
              id="address"
              name="address"
              placeholder="123 Ocean Avenue, Suite 100"
              className="bg-slate-950/60 border-slate-800 text-white focus:border-amber-500 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="phone" className="text-slate-300 text-xs font-medium mb-1.5 block">Phone Number</Label>
              <Input
                id="phone"
                name="phone"
                type="tel"
                placeholder="+1 (555) 234-5678"
                className="bg-slate-950/60 border-slate-800 text-white focus:border-amber-500 text-sm"
                onChange={(e) => {
                  if (!waPhone) setWaPhone(e.target.value)
                }}
              />
            </div>
            <div>
              <Label htmlFor="email" className="text-slate-300 text-xs font-medium mb-1.5 block">Email Address</Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="contact@luxebistro.com"
                className="bg-slate-950/60 border-slate-800 text-white focus:border-amber-500 text-sm"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="timezone" className="text-slate-300 text-xs font-medium mb-1.5 block">Timezone</Label>
            <select
              id="timezone"
              name="timezone"
              className="w-full px-3 py-2 border border-slate-800 rounded-lg bg-slate-950/60 text-white focus:outline-none focus:border-amber-500 text-sm"
            >
              <option value="UTC">UTC (Coordinated Universal Time)</option>
              <option value="America/New_York">Eastern Time (US & Canada)</option>
              <option value="America/Chicago">Central Time (US & Canada)</option>
              <option value="America/Denver">Mountain Time (US & Canada)</option>
              <option value="America/Los_Angeles">Pacific Time (US & Canada)</option>
              <option value="Europe/London">London (GMT / BST)</option>
            </select>
          </div>
        </div>

        {/* WhatsApp Setup Section */}
        <div className="pt-4 border-t border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-xs uppercase tracking-wider text-emerald-400 font-semibold">2. WhatsApp Business AI Concierge</h2>
                <p className="text-[11px] text-slate-400">Enable automated guest reservations and customer support</p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={enableWhatsApp}
                onChange={(e) => setEnableWhatsApp(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
            </label>
          </div>

          {enableWhatsApp ? (
            <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-500/20 space-y-4 animate-in fade-in duration-200">
              <div className="flex items-start gap-2 text-xs text-emerald-300">
                <Sparkles className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  Connect now to let guests message your restaurant directly on WhatsApp for instant 24/7 AI table bookings & menu inquiries.
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="waPhone" className="text-slate-300 text-xs font-medium mb-1 block">WhatsApp Phone Number</Label>
                  <Input
                    id="waPhone"
                    value={waPhone}
                    onChange={(e) => setWaPhone(e.target.value)}
                    placeholder="+1 (555) 234-5678"
                    className="bg-slate-950/80 border-slate-800 text-white text-sm"
                  />
                </div>
                <div>
                  <Label htmlFor="waDisplayName" className="text-slate-300 text-xs font-medium mb-1 block">Display Name on WhatsApp</Label>
                  <Input
                    id="waDisplayName"
                    value={waDisplayName}
                    onChange={(e) => setWaDisplayName(e.target.value)}
                    placeholder="Luxe Bistro Reservations"
                    className="bg-slate-950/80 border-slate-800 text-white text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                <div>
                  <Label htmlFor="waBusinessId" className="text-slate-400 text-[11px] font-medium mb-1 block">WABA Account ID (Optional)</Label>
                  <Input
                    id="waBusinessId"
                    name="waBusinessId"
                    placeholder="Auto-generated if empty"
                    className="bg-slate-950/80 border-slate-800 text-slate-300 text-xs font-mono"
                  />
                </div>
                <div>
                  <Label htmlFor="waPhoneId" className="text-slate-400 text-[11px] font-medium mb-1 block">Phone Number ID (Optional)</Label>
                  <Input
                    id="waPhoneId"
                    name="waPhoneId"
                    placeholder="Auto-generated if empty"
                    className="bg-slate-950/80 border-slate-800 text-slate-300 text-xs font-mono"
                  />
                </div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500 italic">
              You can skip WhatsApp setup for now and connect anytime later from the Restaurants page or Integrations menu.
            </p>
          )}
        </div>

        <div className="flex gap-3 pt-4 border-t border-slate-800">
          <Button
            type="submit"
            disabled={loading}
            className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs px-6 py-2.5 rounded-xl shadow-lg shadow-amber-500/20"
          >
            {loading ? 'Creating Restaurant...' : 'Create Restaurant'}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
            className="border-slate-800 text-slate-300 hover:bg-slate-800 text-xs rounded-xl"
          >
            Cancel
          </Button>
        </div>
      </form>
    </Card>
  )
}
