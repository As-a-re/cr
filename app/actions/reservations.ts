'use server'

import { createClient, createAdminClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { nanoid } from 'nanoid'
import { getOwnedRestaurantId } from '@/lib/action-helpers'

export async function getReservations(startDate?: Date, endDate?: Date) {
  const { restaurantId } = await getOwnedRestaurantId()
  const supabase = await createClient()

  let query = supabase
    .from('reservations')
    .select('*')
    .eq('restaurant_id', restaurantId)

  if (startDate && endDate) {
    query = query
      .gte('reservation_date', startDate.toISOString())
      .lte('reservation_date', endDate.toISOString())
  }

  const { data, error } = await query.order('reservation_date', { ascending: true })

  if (error || !data) return []

  return data.map((r) => ({
    ...r,
    restaurantId: r.restaurant_id,
    customerId: r.customer_id,
    tableId: r.table_id,
    reservationDate: r.reservation_date,
    partySize: r.party_size,
  }))
}

export async function getReservationById(id: string) {
  const { restaurantId } = await getOwnedRestaurantId()
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('reservations')
    .select('*')
    .eq('id', id)
    .eq('restaurant_id', restaurantId)
    .single()

  if (error || !data) return null

  return {
    ...data,
    restaurantId: data.restaurant_id,
    customerId: data.customer_id,
    tableId: data.table_id,
    reservationDate: data.reservation_date,
    partySize: data.party_size,
  }
}

/** Reservations joined with customer name/phone and table number — for display. */
export async function getReservationsWithCustomer(startDate?: Date, endDate?: Date) {
  const rows = await getReservations(startDate, endDate)
  if (!rows.length) return []

  const { restaurantId } = await getOwnedRestaurantId()
  const supabase = await createClient()

  const customerIds = Array.from(new Set(rows.map((r) => r.customerId).filter(Boolean)))

  const [customerRes, tableRes] = await Promise.all([
    customerIds.length
      ? supabase.from('customers').select('*').in('id', customerIds)
      : Promise.resolve({ data: [] }),
    supabase.from('restaurant_tables').select('*').eq('restaurant_id', restaurantId),
  ])

  const customerById = new Map((customerRes.data || []).map((c) => [c.id, c]))
  const tableById = new Map((tableRes.data || []).map((t) => [t.id, t]))

  return rows.map((r) => {
    const customer = customerById.get(r.customerId)
    const table = r.tableId ? tableById.get(r.tableId) : undefined
    return {
      ...r,
      customerName: customer ? `${customer.first_name} ${customer.last_name}` : 'Unknown Guest',
      customerPhone: customer?.phone ?? '',
      tableNumber: table?.table_number ?? null,
    }
  })
}

export async function createReservation(data: {
  customerId: string
  reservationDate: Date
  partySize: number
  tableId?: string
  notes?: string
}) {
  const { restaurantId } = await getOwnedRestaurantId()
  const supabase = await createClient()
  const id = nanoid()

  const { error } = await supabase.from('reservations').insert({
    id,
    restaurant_id: restaurantId,
    customer_id: data.customerId,
    reservation_date: data.reservationDate.toISOString(),
    party_size: data.partySize,
    table_id: data.tableId || null,
    notes: data.notes || null,
    status: 'confirmed',
  })

  if (error) throw new Error(error.message)

  revalidatePath('/reservations')
  return id
}

export async function updateReservation(
  id: string,
  data: Partial<{
    reservationDate: Date
    partySize: number
    tableId?: string
    status: string
    notes: string
  }>
) {
  const { restaurantId } = await getOwnedRestaurantId()
  const supabase = await createClient()

  const updateData: any = { updated_at: new Date().toISOString() }
  if (data.reservationDate !== undefined) updateData.reservation_date = data.reservationDate.toISOString()
  if (data.partySize !== undefined) updateData.party_size = data.partySize
  if (data.tableId !== undefined) updateData.table_id = data.tableId
  if (data.status !== undefined) updateData.status = data.status
  if (data.notes !== undefined) updateData.notes = data.notes

  const { error } = await supabase
    .from('reservations')
    .update(updateData)
    .eq('id', id)
    .eq('restaurant_id', restaurantId)

  if (error) throw new Error(error.message)

  revalidatePath('/reservations')
}

export async function cancelReservation(id: string) {
  const { restaurantId } = await getOwnedRestaurantId()
  const supabase = await createClient()

  const { error } = await supabase
    .from('reservations')
    .update({ status: 'cancelled', updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('restaurant_id', restaurantId)

  if (error) throw new Error(error.message)

  revalidatePath('/reservations')
}

export async function updateReservationStatus(id: string, status: string) {
  const { restaurantId } = await getOwnedRestaurantId()
  const supabase = await createClient()

  const { data: current } = await supabase
    .from('reservations')
    .select('*')
    .eq('id', id)
    .eq('restaurant_id', restaurantId)
    .single()

  const { error } = await supabase
    .from('reservations')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('restaurant_id', restaurantId)

  if (error) throw new Error(error.message)

  if (status === 'seated' && current?.table_id) {
    await supabase
      .from('restaurant_tables')
      .update({ status: 'occupied', updated_at: new Date().toISOString() })
      .eq('id', current.table_id)
  }
  if ((status === 'cancelled' || status === 'no-show') && current?.table_id) {
    await supabase
      .from('restaurant_tables')
      .update({ status: 'available', updated_at: new Date().toISOString() })
      .eq('id', current.table_id)
      .eq('status', 'reserved')
  }

  revalidatePath('/reservations')
  revalidatePath('/admin/floorplan')
}

export async function deleteReservation(id: string) {
  const { restaurantId } = await getOwnedRestaurantId()
  const supabase = await createClient()

  const { error } = await supabase
    .from('reservations')
    .delete()
    .eq('id', id)
    .eq('restaurant_id', restaurantId)

  if (error) throw new Error(error.message)

  revalidatePath('/reservations')
}

export async function getTables() {
  const { restaurantId } = await getOwnedRestaurantId()
  const supabase = await createClient()
  const adminSupabase = createAdminClient()

  let { data, error } = await supabase
    .from('restaurant_tables')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .order('table_number', { ascending: true })

  if (error || !data || data.length === 0) {
    const { data: adminData } = await adminSupabase
      .from('restaurant_tables')
      .select('*')
      .eq('restaurant_id', restaurantId)
      .order('table_number', { ascending: true })
    if (adminData && adminData.length > 0) data = adminData
  }

  if (!data) return []

  return data.map((t) => ({
    ...t,
    tableNumber: t.table_number,
    restaurantId: t.restaurant_id,
  }))
}

export async function createTable(data: { tableNumber: number; capacity: number; section?: string }, accessToken?: string) {
  const { restaurantId } = await getOwnedRestaurantId()
  const supabase = await createClient(accessToken)
  const adminSupabase = createAdminClient()
  const id = nanoid()

  const payload = {
    id,
    restaurant_id: restaurantId,
    table_number: data.tableNumber,
    capacity: data.capacity,
    section: data.section || null,
    status: 'available',
  }

  const { error } = await supabase.from('restaurant_tables').insert(payload)

  if (error) {
    const { error: adminErr } = await adminSupabase.from('restaurant_tables').insert(payload)
    if (adminErr) throw new Error(adminErr.message)
  }

  revalidatePath('/admin/floorplan')
  revalidatePath('/admin/pos')
  revalidatePath('/admin')
  return id
}

export async function updateTableStatus(tableId: string, status: string) {
  const { restaurantId } = await getOwnedRestaurantId()
  const supabase = await createClient()

  const { error } = await supabase
    .from('restaurant_tables')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', tableId)
    .eq('restaurant_id', restaurantId)

  if (error) throw new Error(error.message)

  revalidatePath('/admin/floorplan')
  revalidatePath('/admin/pos')
}

export async function updateTable(
  tableId: string,
  data: { tableNumber?: number; capacity?: number; section?: string; status?: string }
) {
  const { restaurantId } = await getOwnedRestaurantId()
  const supabase = await createClient()
  const adminSupabase = createAdminClient()

  const payload: any = { updated_at: new Date().toISOString() }
  if (data.tableNumber !== undefined) payload.table_number = data.tableNumber
  if (data.capacity !== undefined) payload.capacity = data.capacity
  if (data.section !== undefined) payload.section = data.section
  if (data.status !== undefined) payload.status = data.status

  const { error } = await supabase
    .from('restaurant_tables')
    .update(payload)
    .eq('id', tableId)
    .eq('restaurant_id', restaurantId)

  if (error) {
    const { error: adminErr } = await adminSupabase
      .from('restaurant_tables')
      .update(payload)
      .eq('id', tableId)
      .eq('restaurant_id', restaurantId)
    if (adminErr) throw new Error(adminErr.message)
  }

  revalidatePath('/admin/floorplan')
  revalidatePath('/admin/pos')
}

export async function deleteTable(tableId: string) {
  const { restaurantId } = await getOwnedRestaurantId()
  const supabase = await createClient()
  const adminSupabase = createAdminClient()

  const { error } = await supabase
    .from('restaurant_tables')
    .delete()
    .eq('id', tableId)
    .eq('restaurant_id', restaurantId)

  if (error) {
    const { error: adminErr } = await adminSupabase
      .from('restaurant_tables')
      .delete()
      .eq('id', tableId)
      .eq('restaurant_id', restaurantId)
    if (adminErr) throw new Error(adminErr.message)
  }

  revalidatePath('/admin/floorplan')
  revalidatePath('/admin/pos')
}

export async function getAvailableTables(date: Date, partySize: number) {
  const { restaurantId } = await getOwnedRestaurantId()
  const supabase = await createClient()

  const dayStart = new Date(date)
  dayStart.setHours(0, 0, 0, 0)
  const dayEnd = new Date(date)
  dayEnd.setHours(23, 59, 59, 999)

  const { data: bookedTables } = await supabase
    .from('reservations')
    .select('table_id')
    .eq('restaurant_id', restaurantId)
    .gte('reservation_date', dayStart.toISOString())
    .lte('reservation_date', dayEnd.toISOString())
    .eq('status', 'confirmed')

  const bookedIds = (bookedTables || []).map((t) => t.table_id).filter(Boolean)

  const { data: candidates } = await supabase
    .from('restaurant_tables')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .gte('capacity', partySize)

  const freeTables = (candidates || []).filter((t) => !bookedIds.includes(t.id))

  return freeTables.map((t) => ({
    ...t,
    tableNumber: t.table_number,
    restaurantId: t.restaurant_id,
  }))
}

// Waitlist operations
export async function getWaitlist() {
  const { restaurantId } = await getOwnedRestaurantId()
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('waitlist')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .eq('status', 'waiting')
    .order('position', { ascending: true })

  if (error || !data) return []

  return data.map((w) => ({
    ...w,
    restaurantId: w.restaurant_id,
    customerId: w.customer_id,
    partySize: w.party_size,
  }))
}

/** Active waitlist joined with customer name/phone — for display. */
export async function getWaitlistWithCustomer() {
  const { restaurantId } = await getOwnedRestaurantId()
  const supabase = await createClient()

  const { data: rows } = await supabase
    .from('waitlist')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .in('status', ['waiting', 'called'])
    .order('position', { ascending: true })

  if (!rows || !rows.length) return []

  const customerIds = Array.from(new Set(rows.map((r) => r.customer_id).filter(Boolean)))

  const { data: customerRows } = customerIds.length
    ? await supabase.from('customers').select('*').in('id', customerIds)
    : { data: [] }

  const customerById = new Map((customerRows || []).map((c) => [c.id, c]))

  return rows.map((r) => {
    const customer = customerById.get(r.customer_id)
    return {
      ...r,
      restaurantId: r.restaurant_id,
      customerId: r.customer_id,
      partySize: r.party_size,
      customerName: customer ? `${customer.first_name} ${customer.last_name}` : 'Walk-in Guest',
      phone: customer?.phone ?? '',
    }
  })
}

export async function addToWaitlist(customerId: string, partySize: number, notes?: string) {
  const { restaurantId } = await getOwnedRestaurantId()
  const supabase = await createClient()
  const id = nanoid()

  const { data: current } = await supabase
    .from('waitlist')
    .select('position')
    .eq('restaurant_id', restaurantId)
    .eq('status', 'waiting')

  const nextPosition = (current || []).reduce((max, row) => Math.max(max, row.position || 0), 0) + 1

  const { error } = await supabase.from('waitlist').insert({
    id,
    restaurant_id: restaurantId,
    customer_id: customerId,
    party_size: partySize,
    status: 'waiting',
    position: nextPosition,
    notes: notes || null,
  })

  if (error) throw new Error(error.message)

  revalidatePath('/waitlist')
  return id
}

/** Adds a walk-in guest to the waitlist, creating a minimal customer record for them if needed. */
export async function addWalkInToWaitlist(name: string, phone: string, partySize: number, notes?: string) {
  const { restaurantId } = await getOwnedRestaurantId()
  const supabase = await createClient()

  const [firstName, ...rest] = name.trim().split(' ')
  const lastName = rest.join(' ') || '—'

  let customerId: string | null = null

  if (phone) {
    const { data: existing } = await supabase
      .from('customers')
      .select('id')
      .eq('restaurant_id', restaurantId)
      .eq('phone', phone)
      .limit(1)

    if (existing && existing.length) {
      customerId = existing[0].id
    }
  }

  if (!customerId) {
    customerId = nanoid()
    await supabase.from('customers').insert({
      id: customerId,
      restaurant_id: restaurantId,
      first_name: firstName || name,
      last_name: lastName,
      phone: phone || 'N/A',
      status: 'active',
    })
  }

  return addToWaitlist(customerId, partySize, notes)
}

export async function callWaitlistCustomer(waitlistId: string) {
  const { restaurantId } = await getOwnedRestaurantId()
  const supabase = await createClient()

  const { error } = await supabase
    .from('waitlist')
    .update({ status: 'called', updated_at: new Date().toISOString() })
    .eq('id', waitlistId)
    .eq('restaurant_id', restaurantId)

  if (error) throw new Error(error.message)

  revalidatePath('/waitlist')
}

export async function seatWaitlistCustomer(waitlistId: string, tableId: string) {
  const { restaurantId } = await getOwnedRestaurantId()
  const supabase = await createClient()

  const { error: wErr } = await supabase
    .from('waitlist')
    .update({ status: 'seated', updated_at: new Date().toISOString() })
    .eq('id', waitlistId)
    .eq('restaurant_id', restaurantId)

  if (wErr) throw new Error(wErr.message)

  const { error: tErr } = await supabase
    .from('restaurant_tables')
    .update({ status: 'occupied', updated_at: new Date().toISOString() })
    .eq('id', tableId)
    .eq('restaurant_id', restaurantId)

  if (tErr) throw new Error(tErr.message)

  revalidatePath('/waitlist')
  revalidatePath('/admin/floorplan')
}

export async function removeFromWaitlist(waitlistId: string) {
  const { restaurantId } = await getOwnedRestaurantId()
  const supabase = await createClient()

  const { error } = await supabase
    .from('waitlist')
    .delete()
    .eq('id', waitlistId)
    .eq('restaurant_id', restaurantId)

  if (error) throw new Error(error.message)

  revalidatePath('/waitlist')
}
