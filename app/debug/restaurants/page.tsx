"use client"

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useSession } from '@/lib/auth-client'
import { getRestaurants } from '@/app/actions/admin'

export default function DebugRestaurantsPage() {
  const { data: session, isPending } = useSession()
  const [restaurants, setRestaurants] = useState<any[] | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    ;(async () => {
      try {
        const list = await getRestaurants(session?.access_token)
        if (mounted) setRestaurants(list)
      } catch (e) {
        console.error('Failed to load restaurants', e)
        if (mounted) setRestaurants([])
      } finally {
        if (mounted) setLoading(false)
      }
    })()
    return () => {
      mounted = false
    }
  }, [session])

  if (isPending || loading) return <div className="p-6 text-sm text-slate-400">Loading…</div>

  return (
    <div className="max-w-4xl mx-auto p-6">
      <Card className="p-6 mb-4">
        <h2 className="text-lg font-bold">Restaurants for current user</h2>
        <p className="text-sm text-slate-400">Shows restaurants returned for your signed-in session</p>
      </Card>

      {restaurants && restaurants.length > 0 ? (
        restaurants.map((r) => (
          <Card key={r.id} className="p-4 mb-3">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-bold text-white">{r.name}</h3>
                <p className="text-xs text-slate-400">ID: {r.id}</p>
                <p className="text-xs text-slate-400">Owner: {r.owner_id}</p>
                <p className="text-xs text-slate-400">Address: {r.address}</p>
              </div>
              <div className="flex flex-col gap-2">
                <Link href="/admin">
                  <Button size="sm">Open Admin</Button>
                </Link>
                <Link href={`/admin/restaurants/${r.id}`}>
                  <Button size="sm" variant="outline">Manage</Button>
                </Link>
              </div>
            </div>
          </Card>
        ))
      ) : (
        <Card className="p-6 text-center">
          <p className="text-sm text-slate-400">No restaurants found for this account.</p>
          <div className="mt-4">
            <Link href="/onboarding/setup">
              <Button className="bg-amber-500">Create Restaurant</Button>
            </Link>
          </div>
        </Card>
      )}
    </div>
  )
}
