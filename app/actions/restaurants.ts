'use server'

import { createClient } from '@/lib/supabase/server'
import { nanoid } from 'nanoid'

export async function createRestaurant(data: {
  name: string
  cuisineType?: string
  address?: string
  phone?: string
  email?: string
  timezone?: string
  operatingHours?: string
  maxCapacity?: number
}) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return { error: 'Unauthorized' }
    }

    if (!data.name?.trim()) {
      return { error: 'Restaurant name is required' }
    }

    const id = `rest_${nanoid()}`

    const { data: inserted, error } = await supabase
      .from('restaurants')
      .insert({
        id,
        owner_id: user.id,
        name: data.name.trim(),
        cuisine_type: data.cuisineType || null,
        address: data.address || null,
        phone: data.phone || null,
        email: data.email || null,
        timezone: data.timezone || 'UTC',
        operating_hours: data.operatingHours || null,
        max_capacity: data.maxCapacity || null,
      })
      .select()
      .single()

    if (error) {
      console.error('[v0] Error creating restaurant in Supabase:', error)
      return { error: error.message }
    }

    return { success: true, restaurant: inserted }
  } catch (error) {
    console.error('[v0] Error creating restaurant:', error)
    return { error: 'Failed to create restaurant' }
  }
}

export async function getRestaurants() {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    let data: any[] | null = null

    if (user) {
      const userRes = await supabase
        .from('restaurants')
        .select('*')
        .eq('owner_id', user.id)
      if (userRes.data && userRes.data.length > 0) {
        data = userRes.data
      }
    }

    if (!data || data.length === 0) {
      const fallback = await supabase
        .from('restaurants')
        .select('*')
        .order('created_at', { ascending: false })
      data = fallback.data || []
    }

    return { success: true, restaurants: data || [] }
  } catch (error) {
    console.error('[v0] Error fetching restaurants:', error)
    return { error: 'Failed to fetch restaurants' }
  }
}

export async function updateRestaurant(
  restaurantId: string,
  data: Partial<{
    name: string
    cuisineType: string
    address: string
    phone: string
    email: string
    timezone: string
    operatingHours: string
    maxCapacity: number
  }>
) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return { error: 'Unauthorized' }
    }

    const { data: updated, error } = await supabase
      .from('restaurants')
      .update({
        ...(data.name !== undefined && { name: data.name }),
        ...(data.cuisineType !== undefined && { cuisine_type: data.cuisineType }),
        ...(data.address !== undefined && { address: data.address }),
        ...(data.phone !== undefined && { phone: data.phone }),
        ...(data.email !== undefined && { email: data.email }),
        ...(data.timezone !== undefined && { timezone: data.timezone }),
        ...(data.operatingHours !== undefined && { operating_hours: data.operatingHours }),
        ...(data.maxCapacity !== undefined && { max_capacity: data.maxCapacity }),
        updated_at: new Date().toISOString(),
      })
      .eq('id', restaurantId)
      .eq('owner_id', user.id)
      .select()
      .single()

    if (error) {
      return { error: error.message }
    }

    return { success: true, restaurant: updated }
  } catch (error) {
    console.error('[v0] Error updating restaurant:', error)
    return { error: 'Failed to update restaurant' }
  }
}

export async function deleteRestaurant(restaurantId: string) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return { error: 'Unauthorized' }
    }

    const { error } = await supabase
      .from('restaurants')
      .delete()
      .eq('id', restaurantId)
      .eq('owner_id', user.id)

    if (error) {
      return { error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error('[v0] Error deleting restaurant:', error)
    return { error: 'Failed to delete restaurant' }
  }
}
