'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from '@/lib/auth-client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card } from '@/components/ui/card'
import { AlertCircle, Check, ArrowRight } from 'lucide-react'
import { createRestaurant } from '@/app/actions/admin'

export default function RestaurantSetupPage() {
  const router = useRouter()
  const { data: session, isPending } = useSession()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const [formData, setFormData] = useState({
    name: '',
    cuisineType: '',
    address: '',
    phone: '',
    email: '',
    timezone: 'UTC',
  })

  useEffect(() => {
    if (!isPending && !session?.user) {
      router.push('/sign-up')
    }
  }, [session, isPending, router])

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      // Validation
      if (!formData.name.trim()) {
        setError('Restaurant name is required')
        setLoading(false)
        return
      }

      if (!formData.phone.trim()) {
        setError('Phone number is required')
        setLoading(false)
        return
      }

      const result = await createRestaurant({
        name: formData.name.trim(),
        cuisineType: formData.cuisineType.trim() || 'General',
        address: formData.address.trim(),
        phone: formData.phone.trim(),
        email: formData.email.trim() || undefined,
        timezone: formData.timezone,
      }, session?.access_token)

      if (!result?.id) {
        throw new Error('Restaurant creation did not complete successfully.')
      }

      setSuccess(true)
      setTimeout(() => {
        router.push(`/onboarding/menu?restaurantId=${result.id}`)
      }, 1500)
    } catch (err) {
      setError('Failed to create restaurant. Please try again.')
      setLoading(false)
    }
  }

  if (isPending) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-amber-500/20 mb-4">
            <div className="w-8 h-8 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
          </div>
          <p className="text-slate-400">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex flex-col">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/90 backdrop-blur-md">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-tr from-amber-500 to-orange-400 flex items-center justify-center font-bold text-slate-950">
              ⟡
            </div>
            <span className="font-bold text-white">RestaurantOS Setup</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 flex flex-col justify-center">
        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center font-bold text-sm">
                  1
                </div>
                <span className="text-sm font-semibold text-white">Restaurant Info</span>
              </div>
            </div>
            <div className="flex-1 border-t border-slate-700 mx-4" />
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-slate-700 text-slate-400 flex items-center justify-center font-bold text-sm">
                  2
                </div>
                <span className="text-sm text-slate-400">Menu Setup</span>
              </div>
            </div>
            <div className="flex-1 border-t border-slate-700 mx-4" />
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-slate-700 text-slate-400 flex items-center justify-center font-bold text-sm">
                  3
                </div>
                <span className="text-sm text-slate-400">Complete</span>
              </div>
            </div>
          </div>
        </div>

        {/* Form Card */}
        <Card className="bg-slate-900/60 border border-slate-800 p-8 max-w-2xl mx-auto w-full">
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-white mb-2">
              Create Your Restaurant
            </h1>
            <p className="text-slate-400">
              Let&apos;s set up your restaurant profile. You can edit this anytime.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Restaurant Name */}
            <div className="space-y-2">
              <Label htmlFor="name" className="text-slate-200">
                Restaurant Name *
              </Label>
              <Input
                id="name"
                name="name"
                placeholder="e.g., The Olive Garden, Chez Marcel"
                value={formData.name}
                onChange={handleChange}
                disabled={loading}
                className="bg-white border-slate-300 text-black placeholder:text-slate-400"
              />
              <p className="text-xs text-slate-400">
                The name of your restaurant as it appears to customers
              </p>
            </div>

            {/* Cuisine Type */}
            <div className="space-y-2">
              <Label htmlFor="cuisineType" className="text-slate-200">
                Cuisine Type
              </Label>
              <Input
                id="cuisineType"
                name="cuisineType"
                placeholder="e.g., Italian, French, Sushi"
                value={formData.cuisineType}
                onChange={handleChange}
                disabled={loading}
                className="bg-white border-slate-300 text-black placeholder:text-slate-400"
              />
            </div>

            {/* Address */}
            <div className="space-y-2">
              <Label htmlFor="address" className="text-slate-200">
                Address
              </Label>
              <Input
                id="address"
                name="address"
                placeholder="123 Main Street, City, State 12345"
                value={formData.address}
                onChange={handleChange}
                disabled={loading}
                className="bg-white border-slate-300 text-black placeholder:text-slate-400"
              />
            </div>

            <div className="grid grid-cols-2 gap-6">
              {/* Phone */}
              <div className="space-y-2">
                <Label htmlFor="phone" className="text-slate-200">
                  Phone Number *
                </Label>
                <Input
                  id="phone"
                  name="phone"
                  type="tel"
                  placeholder="(555) 123-4567"
                  value={formData.phone}
                  onChange={handleChange}
                  disabled={loading}
                  className="bg-white border-slate-300 text-black placeholder:text-slate-400"
                />
              </div>

              {/* Email */}
              <div className="space-y-2">
                <Label htmlFor="email" className="text-slate-200">
                  Email Address
                </Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="info@restaurant.com"
                  value={formData.email}
                  onChange={handleChange}
                  disabled={loading}
                  className="bg-white border-slate-300 text-black placeholder:text-slate-400"
                />
              </div>
            </div>

            {/* Timezone */}
            <div className="space-y-2">
              <Label htmlFor="timezone" className="text-slate-200">
                Timezone
              </Label>
              <select
                id="timezone"
                name="timezone"
                value={formData.timezone}
                onChange={handleChange}
                disabled={loading}
                className="w-full bg-white border border-slate-300 text-black rounded-md px-3 py-2 focus:border-amber-500/50 focus:outline-none"
              >
                <option value="UTC">UTC</option>
                <option value="EST">EST (Eastern)</option>
                <option value="CST">CST (Central)</option>
                <option value="MST">MST (Mountain)</option>
                <option value="PST">PST (Pacific)</option>
              </select>
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-red-300">{error}</p>
              </div>
            )}

            {/* Success Message */}
            {success && (
              <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-4 flex items-start gap-3">
                <Check className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-emerald-300">
                  Restaurant created! Proceeding to menu setup...
                </p>
              </div>
            )}

            {/* Buttons */}
            <div className="flex gap-3 pt-4">
              <Button
                type="submit"
                disabled={loading}
                className="flex-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold py-2.5 gap-2"
              >
                {loading ? 'Creating...' : 'Continue to Menu Setup'}
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>

            {/* Skip Option */}
            <p className="text-center text-sm text-slate-400">
              Want to explore first?{' '}
              <button
                type="button"
                onClick={() => router.push('/dashboard')}
                className="text-amber-400 hover:text-amber-300 font-medium"
              >
                Go to Dashboard
              </button>
            </p>
          </form>
        </Card>
      </main>
    </div>
  )
}
