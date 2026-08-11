'use server'

import { nanoid } from 'nanoid'
import { revalidatePath } from 'next/cache'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { getOwnedRestaurantId } from '@/lib/action-helpers'

async function getSessionUserId(): Promise<string> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not signed in')
  return user.id
}

// ---------------------------------------------------------------------------
// Scheduling (admin/manager builds the shift calendar)
// ---------------------------------------------------------------------------

export async function createShift(data: { userId: string; role?: string; startsAt: string; endsAt: string; notes?: string }) {
  const { restaurantId } = await getOwnedRestaurantId()
  const admin = createAdminClient()
  const id = nanoid()
  const { error } = await admin.from('shifts').insert({
    id,
    restaurant_id: restaurantId,
    user_id: data.userId,
    role: data.role || null,
    starts_at: data.startsAt,
    ends_at: data.endsAt,
    notes: data.notes || null,
  })
  if (error) throw new Error(error.message)
  revalidatePath('/admin/schedule')
  return { id }
}

export async function deleteShift(shiftId: string) {
  const { restaurantId } = await getOwnedRestaurantId()
  const admin = createAdminClient()
  await admin.from('shifts').delete().eq('id', shiftId).eq('restaurant_id', restaurantId)
  revalidatePath('/admin/schedule')
}

export async function getShifts(startDate: string, endDate: string) {
  const { restaurantId } = await getOwnedRestaurantId()
  const admin = createAdminClient()

  const { data: shifts } = await admin
    .from('shifts')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .gte('starts_at', startDate)
    .lte('starts_at', endDate)
    .order('starts_at', { ascending: true })

  if (!shifts || !shifts.length) return []

  const userIds = Array.from(new Set(shifts.map((s) => s.user_id)))
  const { data: profiles } = await admin.from('profiles').select('id, name').in('id', userIds)
  const nameById = new Map((profiles || []).map((p) => [p.id, p.name]))

  return shifts.map((s) => ({
    id: s.id,
    userId: s.user_id,
    staffName: nameById.get(s.user_id) || 'Unnamed Staff',
    role: s.role,
    startsAt: s.starts_at,
    endsAt: s.ends_at,
    notes: s.notes,
  }))
}

// ---------------------------------------------------------------------------
// Clock in/out (self-service, for the signed-in staff member)
// ---------------------------------------------------------------------------

export async function getMyClockStatus() {
  const userId = await getSessionUserId()
  const admin = createAdminClient()

  const { data } = await admin
    .from('time_entries')
    .select('*')
    .eq('user_id', userId)
    .is('clock_out', null)
    .order('clock_in', { ascending: false })
    .limit(1)
    .maybeSingle()

  return data ? { id: data.id, clockIn: data.clock_in } : null
}

export async function clockIn() {
  const { restaurantId } = await getOwnedRestaurantId()
  const userId = await getSessionUserId()
  const admin = createAdminClient()

  const existing = await getMyClockStatus()
  if (existing) throw new Error('You are already clocked in.')

  const id = nanoid()
  const { error } = await admin.from('time_entries').insert({
    id,
    restaurant_id: restaurantId,
    user_id: userId,
    clock_in: new Date().toISOString(),
  })
  if (error) throw new Error(error.message)
  revalidatePath('/admin/schedule')
  return { id }
}

export async function clockOut() {
  const userId = await getSessionUserId()
  const admin = createAdminClient()

  const existing = await getMyClockStatus()
  if (!existing) throw new Error('You are not currently clocked in.')

  await admin.from('time_entries').update({ clock_out: new Date().toISOString() }).eq('id', existing.id)
  revalidatePath('/admin/schedule')
}

/** My own upcoming shifts + recent time entries, for a personal schedule view. */
export async function getMySchedule() {
  const userId = await getSessionUserId()
  const admin = createAdminClient()
  const now = new Date().toISOString()

  const { data: shifts } = await admin
    .from('shifts')
    .select('*')
    .eq('user_id', userId)
    .gte('starts_at', now)
    .order('starts_at', { ascending: true })
    .limit(10)

  const { data: entries } = await admin
    .from('time_entries')
    .select('*')
    .eq('user_id', userId)
    .order('clock_in', { ascending: false })
    .limit(10)

  return {
    upcomingShifts: (shifts || []).map((s) => ({ id: s.id, startsAt: s.starts_at, endsAt: s.ends_at, role: s.role })),
    recentEntries: (entries || []).map((e) => ({ id: e.id, clockIn: e.clock_in, clockOut: e.clock_out })),
  }
}

// ---------------------------------------------------------------------------
// Admin: timesheet summary (hours worked + labor cost, if hourly rates are set)
// ---------------------------------------------------------------------------

export async function getTimesheetSummary(days: number = 14) {
  const { restaurantId } = await getOwnedRestaurantId()
  const admin = createAdminClient()
  const since = new Date(Date.now() - days * 86400000)

  const { data: entries } = await admin
    .from('time_entries')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .gte('clock_in', since.toISOString())
    .not('clock_out', 'is', null)

  const { data: staffAssignments } = await admin
    .from('staff_assignments')
    .select('user_id, hourly_rate')
    .eq('restaurant_id', restaurantId)

  const rateByUser = new Map((staffAssignments || []).map((s) => [s.user_id, s.hourly_rate ? Number(s.hourly_rate) : null]))

  const userIds = Array.from(new Set((entries || []).map((e) => e.user_id)))
  const { data: profiles } = userIds.length
    ? await admin.from('profiles').select('id, name').in('id', userIds)
    : { data: [] }
  const nameById = new Map((profiles || []).map((p) => [p.id, p.name]))

  const byUser = new Map<string, { hours: number }>()
  for (const e of entries || []) {
    const hours = (new Date(e.clock_out as string).getTime() - new Date(e.clock_in).getTime()) / 3600000
    const entry = byUser.get(e.user_id) || { hours: 0 }
    entry.hours += hours
    byUser.set(e.user_id, entry)
  }

  const rows = Array.from(byUser.entries()).map(([userId, v]) => {
    const rate = rateByUser.get(userId) ?? null
    return {
      userId,
      name: nameById.get(userId) || 'Unnamed Staff',
      hours: Number(v.hours.toFixed(1)),
      hourlyRate: rate,
      estimatedCost: rate !== null ? Number((v.hours * rate).toFixed(2)) : null,
    }
  })

  rows.sort((a, b) => b.hours - a.hours)

  const totalHours = rows.reduce((s, r) => s + r.hours, 0)
  const totalCost = rows.reduce((s, r) => s + (r.estimatedCost ?? 0), 0)
  const hasAnyRate = rows.some((r) => r.hourlyRate !== null)

  return { rows, totalHours: Number(totalHours.toFixed(1)), totalCost: hasAnyRate ? Number(totalCost.toFixed(2)) : null }
}
