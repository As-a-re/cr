import Link from 'next/link'
import { Building2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { getRestaurants } from '@/app/actions/admin'
import { getWhatsAppConnection } from '@/app/actions/whatsapp'
import { QuickConnectWhatsAppButton } from '@/components/quick-connect-whatsapp-button'

export default async function RestaurantsPage() {
  const restaurants = await getRestaurants()

  const restaurantsWithWhatsApp = await Promise.all(
    restaurants.map(async (restaurant) => {
      const waConn = await getWhatsAppConnection(restaurant.id)
      return {
        ...restaurant,
        waConnected: waConn?.status === 'connected',
        waPhone: waConn?.phoneNumber,
      }
    })
  )

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
            <Building2 className="w-6 h-6 text-amber-400" /> Restaurants & Locations
          </h1>
          <p className="text-xs text-slate-400 mt-1">Manage locations, menus, staff, and WhatsApp Business AI channels.</p>
        </div>
        <Link href="/admin/restaurants/new">
          <Button className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-lg shadow-amber-500/20">
            + Add Restaurant
          </Button>
        </Link>
      </div>

      {restaurantsWithWhatsApp.length === 0 ? (
        <Card className="p-10 text-center bg-slate-900/80 border-slate-800/80 rounded-2xl space-y-3">
          <p className="text-base font-medium text-white">No restaurants yet</p>
          <p className="text-xs text-slate-400">Create your first restaurant to get started</p>
          <Link href="/admin/restaurants/new">
            <Button className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs">Create Restaurant</Button>
          </Link>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {restaurantsWithWhatsApp.map((restaurant) => (
            <Card key={restaurant.id} className="p-6 bg-slate-900/80 border-slate-800/80 rounded-2xl hover:border-amber-500/40 transition-all flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-base text-white mb-0.5">{restaurant.name}</h3>
                    <p className="text-xs text-amber-400 font-mono">{restaurant.cuisineType || 'General Dining'}</p>
                  </div>
                </div>

                <div className="space-y-1 text-xs text-slate-400">
                  {restaurant.address && (
                    <p className="truncate">
                      <span className="font-medium text-slate-300">Address:</span> {restaurant.address}
                    </p>
                  )}
                  {restaurant.phone && (
                    <p>
                      <span className="font-medium text-slate-300">Phone:</span> {restaurant.phone}
                    </p>
                  )}
                </div>

                {/* WhatsApp Status & Quick Connect Option */}
                <div className="pt-2">
                  <QuickConnectWhatsAppButton
                    restaurantId={restaurant.id}
                    restaurantName={restaurant.name}
                    defaultPhone={restaurant.phone || undefined}
                    isConnected={restaurant.waConnected}
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2 border-t border-slate-800/80">
                <Link href="/admin/menu" className="flex-1">
                  <Button variant="outline" className="w-full border-slate-700 text-slate-200 text-xs">
                    Manage Menu
                  </Button>
                </Link>
                <Link href="/admin/staff" className="flex-1">
                  <Button variant="outline" className="w-full border-slate-700 text-slate-200 text-xs">
                    Manage Staff
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

