'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { nanoid } from 'nanoid'
import { recordAuditEvent } from './audit'
import { getOwnedRestaurantId } from '@/lib/action-helpers'

export async function getCustomers() {
  const { restaurantId } = await getOwnedRestaurantId()
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('customers')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .order('created_at', { ascending: false })

  if (error) throw new Error(`Failed to fetch customers: ${error.message}`)

  return (data || []).map((c) => ({
    ...c,
    restaurantId: c.restaurant_id,
    firstName: c.first_name,
    lastName: c.last_name,
    lifetimeValue: c.lifetime_value?.toString() ?? '0',
    totalVisits: c.total_visits ?? 0,
    lastVisit: c.last_visit,
    createdAt: c.created_at,
    churnRisk: c.churn_risk ?? 'unknown',
    churnScore: c.churn_score ?? 0,
    churnReason: c.churn_reason ?? null,
    churnUpdatedAt: c.churn_updated_at ?? null,
    loyaltyPoints: c.loyalty_points ?? 0,
  }))
}

export async function getCustomerById(id: string) {
  const { restaurantId } = await getOwnedRestaurantId()
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('customers')
    .select('*')
    .eq('id', id)
    .eq('restaurant_id', restaurantId)
    .single()

  if (error && error.code !== 'PGRST116') throw new Error(`Failed to fetch customer: ${error.message}`)
  if (!data) return null

  return {
    ...data,
    restaurantId: data.restaurant_id,
    firstName: data.first_name,
    lastName: data.last_name,
    lifetimeValue: data.lifetime_value?.toString() ?? '0',
    totalVisits: data.total_visits ?? 0,
    lastVisit: data.last_visit,
    createdAt: data.created_at,
    churnRisk: data.churn_risk ?? 'unknown',
    churnScore: data.churn_score ?? 0,
    churnReason: data.churn_reason ?? null,
    churnUpdatedAt: data.churn_updated_at ?? null,
    loyaltyPoints: data.loyalty_points ?? 0,
  }
}

export async function createCustomer(data: {
  firstName: string
  lastName: string
  email?: string
  phone: string
  status?: string
  birthday?: string
}) {
  const { restaurantId } = await getOwnedRestaurantId()
  const supabase = await createClient()
  const id = nanoid()

  const { error } = await supabase.from('customers').insert({
    id,
    restaurant_id: restaurantId,
    first_name: data.firstName,
    last_name: data.lastName,
    email: data.email || null,
    phone: data.phone,
    status: data.status || 'active',
    birthday: data.birthday || null,
  })

  if (error) throw new Error(`Failed to create customer: ${error.message}`)
  revalidatePath('/customers')
  return id
}

export async function updateCustomer(
  id: string,
  data: Partial<{
    firstName: string
    lastName: string
    email?: string
    phone: string
    status: string
    lifetimeValue: number
    totalVisits: number
    lastVisit: Date
  }>
) {
  const { restaurantId } = await getOwnedRestaurantId()
  const supabase = await createClient()

  const updateData: any = { updated_at: new Date().toISOString() }
  if (data.firstName !== undefined) updateData.first_name = data.firstName
  if (data.lastName !== undefined) updateData.last_name = data.lastName
  if (data.email !== undefined) updateData.email = data.email
  if (data.phone !== undefined) updateData.phone = data.phone
  if (data.status !== undefined) updateData.status = data.status
  if (data.lifetimeValue !== undefined) updateData.lifetime_value = data.lifetimeValue
  if (data.totalVisits !== undefined) updateData.total_visits = data.totalVisits
  if (data.lastVisit !== undefined) updateData.last_visit = data.lastVisit.toISOString()

  const { error } = await supabase
    .from('customers')
    .update(updateData)
    .eq('id', id)
    .eq('restaurant_id', restaurantId)

  if (error) throw new Error(error.message)

  revalidatePath('/customers')
}

export async function deleteCustomer(id: string) {
  const { restaurantId } = await getOwnedRestaurantId()
  const supabase = await createClient()

  const { data: target } = await supabase
    .from('customers')
    .select('*')
    .eq('id', id)
    .eq('restaurant_id', restaurantId)
    .single()

  const { error } = await supabase
    .from('customers')
    .delete()
    .eq('id', id)
    .eq('restaurant_id', restaurantId)

  if (error) throw new Error(error.message)

  if (target) {
    await recordAuditEvent('DELETE_CUSTOMER', `Deleted customer profile: ${target.first_name} ${target.last_name}`)
  }

  revalidatePath('/customers')
}

export async function addInteraction(
  customerId: string,
  interaction: {
    type: string
    notes?: string
  }
) {
  const { restaurantId } = await getOwnedRestaurantId()
  const supabase = await createClient()
  const id = nanoid()

  const { error } = await supabase.from('customer_interactions').insert({
    id,
    restaurant_id: restaurantId,
    customer_id: customerId,
    type: interaction.type,
    notes: interaction.notes || null,
  })

  if (error) throw new Error(error.message)

  revalidatePath(`/customers/${customerId}`)
}

export async function getCustomerInteractions(customerId: string) {
  const { restaurantId } = await getOwnedRestaurantId()
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('customer_interactions')
    .select('*')
    .eq('customer_id', customerId)
    .eq('restaurant_id', restaurantId)
    .order('created_at', { ascending: false })

  if (error || !data) return []

  return data.map((i) => ({
    ...i,
    restaurantId: i.restaurant_id,
    customerId: i.customer_id,
    createdAt: i.created_at,
  }))
}

/** Exports the full customer directory as CSV text. Logs the export for the audit trail. */
export async function exportCustomersCsv() {
  const customersList = await getCustomers()

  const header = ['First Name', 'Last Name', 'Email', 'Phone', 'Status', 'Lifetime Value', 'Total Visits', 'Last Visit']
  const escape = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`
  const lines = [
    header.join(','),
    ...customersList.map((c) =>
      [c.firstName, c.lastName, c.email, c.phone, c.status, c.lifetimeValue, c.totalVisits, c.lastVisit ? new Date(c.lastVisit).toISOString() : '']
        .map(escape)
        .join(',')
    ),
  ]

  await recordAuditEvent('EXPORT_CUSTOMER_DIRECTORY', `Exported ${customersList.length} customer record(s) as CSV`)

  return lines.join('\n')
}
