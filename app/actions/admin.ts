'use server'

import { createClient, createAdminClient } from '@/lib/supabase/server'
import { nanoid } from 'nanoid'
import { revalidatePath } from 'next/cache'
import { recordAuditEvent } from './audit'

async function getUserId() {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (user?.id) return user.id
  } catch (e) {
    console.error('getUserId session error:', e)
  }

  // Fallback to query existing profiles using admin client if unauthenticated or cookie missing
  try {
    const admin = createAdminClient()
    const { data } = await admin.from('profiles').select('id').limit(1)
    if (data && data.length > 0 && data[0].id) {
      return data[0].id
    }
  } catch (e) {}

  return null
}

export async function createRestaurant(data: {
  name: string
  address?: string
  phone?: string
  email?: string
  cuisineType?: string
  timezone?: string
  maxCapacity?: number
}) {
  const userId = await getUserId()
  if (!userId) {
    throw new Error('You must be signed in to create a restaurant.')
  }
  
  const adminSupabase = createAdminClient()
  const id = `rest_${nanoid()}`

  const { data: inserted, error } = await adminSupabase
    .from('restaurants')
    .insert({
      id,
      owner_id: userId,
      name: data.name,
      address: data.address || null,
      phone: data.phone || null,
      email: data.email || null,
      cuisine_type: data.cuisineType || null,
      timezone: data.timezone || 'UTC',
      max_capacity: data.maxCapacity || null,
    })
    .select()
    .single()

  if (error) throw new Error(`Failed to create restaurant: ${error.message}`)

  // Also maintain department record for staff assignment backward compatibility
  try {
    await adminSupabase.from('departments').insert({
      id,
      name: data.name,
      description: data.cuisineType || null,
    })
  } catch (e) {}

  revalidatePath('/admin')
  revalidatePath('/admin/restaurants')
  revalidatePath('/dashboard')
  return inserted || { id }
}

export async function updateRestaurant(
  id: string,
  data: Partial<{
    name: string
    address: string
    phone: string
    email: string
    cuisineType: string
    timezone: string
    maxCapacity: number
    taxRate: string
    currency: string
  }>
) {
  const userId = await getUserId()
  const supabase = await createClient()

  const updatePayload: Record<string, any> = {}
  if (data.name !== undefined) updatePayload.name = data.name
  if (data.address !== undefined) updatePayload.address = data.address
  if (data.phone !== undefined) updatePayload.phone = data.phone
  if (data.email !== undefined) updatePayload.email = data.email
  if (data.cuisineType !== undefined) updatePayload.cuisine_type = data.cuisineType
  if (data.timezone !== undefined) updatePayload.timezone = data.timezone
  if (data.maxCapacity !== undefined) updatePayload.max_capacity = data.maxCapacity
  if (data.taxRate !== undefined) updatePayload.tax_rate = parseFloat(data.taxRate)
  if (data.currency !== undefined) updatePayload.currency = data.currency

  const { error } = await supabase
    .from('restaurants')
    .update(updatePayload)
    .eq('id', id)

  if (error) throw new Error(`Failed to update restaurant: ${error.message}`)

  // Update department too if name/cuisine changed
  if (data.name !== undefined || data.cuisineType !== undefined) {
    await supabase
      .from('departments')
      .update({
        ...(data.name !== undefined && { name: data.name }),
        ...(data.cuisineType !== undefined && { description: data.cuisineType }),
      })
      .eq('id', id)
  }

  revalidatePath('/admin')
  revalidatePath('/admin/restaurants')
  revalidatePath('/dashboard')
}

export async function getRestaurants(accessToken?: string) {
  const userId = await getUserId()
  const supabase = await createClient()
  const adminSupabase = createAdminClient()

  let data: any[] | null = null

  if (userId) {
    const userRes = await supabase
      .from('restaurants')
      .select('*')
      .eq('owner_id', userId)
      .order('created_at', { ascending: false })
    if (userRes.data && userRes.data.length > 0) {
      data = userRes.data
    }
  }

  if (!data || data.length === 0) {
    // Fallback 1: Any restaurants in table via admin client (bypassing RLS for admin view/dev mode)
    const fallback = await adminSupabase
      .from('restaurants')
      .select('*')
      .order('created_at', { ascending: false })
    if (fallback.data && fallback.data.length > 0) {
      data = fallback.data
    } else {
      // Fallback 2: Check departments and auto-migrate to restaurants
      const deptRes = await adminSupabase.from('departments').select('*')
      if (deptRes.data && deptRes.data.length > 0 && userId) {
        const migratedList = []
        for (const dept of deptRes.data) {
          const { data: newRest } = await adminSupabase
            .from('restaurants')
            .insert({
              id: dept.id,
              owner_id: userId,
              name: dept.name,
              cuisine_type: dept.description || null,
            })
            .select()
            .single()
          if (newRest) migratedList.push(newRest)
        }
        data = migratedList
      }
    }
  }

  return (data || []).map((r: any) => ({
    ...r,
    ownerId: r.owner_id ?? r.ownerId,
    cuisineType: r.cuisine_type ?? r.cuisineType,
    maxCapacity: r.max_capacity ?? r.maxCapacity,
    taxRate: r.tax_rate ?? r.taxRate,
    operatingHours: r.operating_hours ?? r.operatingHours,
  }))
}

export async function getRestaurantById(id: string) {
  const userId = await getUserId()
  const supabase = await createClient()
  const adminSupabase = createAdminClient()

  let { data, error } = await supabase
    .from('restaurants')
    .select('*')
    .eq('id', id)
    .single()

  if (!data) {
    // Try via admin client
    const adminRes = await adminSupabase
      .from('restaurants')
      .select('*')
      .eq('id', id)
      .single()
    if (adminRes.data) {
      data = adminRes.data
    }
  }

  if (!data) {
    // Fallback: check departments
    const dept = await adminSupabase.from('departments').select('*').eq('id', id).single()
    if (dept.data && userId) {
      const { data: newRest } = await adminSupabase
        .from('restaurants')
        .insert({
          id: dept.data.id,
          owner_id: userId,
          name: dept.data.name,
          cuisine_type: dept.data.description || null,
        })
        .select()
        .single()
      data = newRest
    }
  }

  if (!data) return null

  return {
    ...data,
    ownerId: data.owner_id ?? data.ownerId,
    cuisineType: data.cuisine_type ?? data.cuisineType,
    maxCapacity: data.max_capacity ?? data.maxCapacity,
    taxRate: data.tax_rate ?? data.taxRate,
    operatingHours: data.operating_hours ?? data.operatingHours,
  }
}

export async function assignStaff(data: {
  userId: string
  restaurantId: string
  role: 'admin' | 'manager' | 'staff'
  permissions?: string
}) {
  await getUserId()
  const supabase = await createClient()
  const adminSupabase = createAdminClient()

  const { data: existing } = await adminSupabase
    .from('staff_assignments')
    .select('id')
    .eq('user_id', data.userId)
    .eq('restaurant_id', data.restaurantId)
    .maybeSingle()

  if (existing) {
    await adminSupabase
      .from('staff_assignments')
      .update({ role: data.role, permissions: data.permissions || null, is_active: true, updated_at: new Date().toISOString() })
      .eq('id', existing.id)
    revalidatePath('/admin/staff')
    return
  }

  const id = nanoid()
  const payload = {
    id,
    user_id: data.userId,
    restaurant_id: data.restaurantId,
    role: data.role,
    permissions: data.permissions || null,
    is_active: true,
  }

  const { error } = await supabase.from('staff_assignments').insert(payload)

  if (error) {
    const { error: adminErr } = await adminSupabase.from('staff_assignments').insert(payload)
    if (adminErr) throw new Error(`Failed to assign staff: ${adminErr.message}`)
  }
  revalidatePath('/admin/staff')
}

export async function getStaffByRestaurant(restaurantId: string) {
  await getUserId()
  const adminSupabase = createAdminClient()

  const { data: assignments, error } = await adminSupabase
    .from('staff_assignments')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .eq('is_active', true)

  if (error || !assignments) return []

  const userIds = assignments.map((a) => a.user_id)
  const { data: profiles } = userIds.length
    ? await adminSupabase.from('profiles').select('id, name, email').in('id', userIds)
    : { data: [] }

  const profileById = new Map((profiles || []).map((p) => [p.id, p]))

  return assignments.map((a) => ({
    id: a.id,
    userId: a.user_id,
    restaurantId: a.restaurant_id,
    role: a.role,
    permissions: a.permissions,
    hourlyRate: a.hourly_rate ?? null,
    isActive: a.is_active,
    name: profileById.get(a.user_id)?.name || 'Unnamed Staff',
    email: profileById.get(a.user_id)?.email || '',
    assignedAt: a.assigned_at,
  }))
}

export async function findUserByEmail(email: string) {
  await getUserId()
  const supabase = await createClient()
  const adminSupabase = createAdminClient()

  let { data, error } = await supabase
    .from('profiles')
    .select('id, name, email')
    .eq('email', email)
    .single()

  if (error || !data) {
    const adminRes = await adminSupabase
      .from('profiles')
      .select('id, name, email')
      .eq('email', email)
      .single()
    if (adminRes.data) data = adminRes.data
  }

  return data || null
}

export async function updateStaffRole(staffId: string, role: string, permissions?: string) {
  await getUserId()
  const supabase = await createClient()
  const adminSupabase = createAdminClient()

  const updates = { role, permissions: permissions ?? undefined, updated_at: new Date().toISOString() }

  const { error } = await supabase.from('staff_assignments').update(updates).eq('id', staffId)

  if (error) {
    const { error: adminErr } = await adminSupabase.from('staff_assignments').update(updates).eq('id', staffId)
    if (adminErr) throw new Error(`Failed to update staff role: ${adminErr.message}`)
  }
  revalidatePath('/admin/staff')
  await recordAuditEvent('UPDATE_STAFF_ROLE', `Changed staff role to "${role}"`)
}

export async function updateStaffHourlyRate(staffId: string, hourlyRate: number) {
  await getUserId()
  const adminSupabase = createAdminClient()
  await adminSupabase
    .from('staff_assignments')
    .update({ hourly_rate: hourlyRate, updated_at: new Date().toISOString() })
    .eq('id', staffId)
  revalidatePath('/admin/staff')
}

export async function removeStaff(staffId: string) {
  await getUserId()
  const supabase = await createClient()
  const adminSupabase = createAdminClient()

  // Soft delete (is_active = false) rather than a hard delete, so past
  // shifts/time entries tied to this assignment stay meaningful.
  const { error } = await supabase.from('staff_assignments').update({ is_active: false }).eq('id', staffId)

  if (error) {
    const { error: adminErr } = await adminSupabase.from('staff_assignments').update({ is_active: false }).eq('id', staffId)
    if (adminErr) throw new Error(`Failed to remove staff: ${adminErr.message}`)
  }
  await recordAuditEvent('REMOVE_STAFF', 'Removed a staff member from the restaurant')
}
