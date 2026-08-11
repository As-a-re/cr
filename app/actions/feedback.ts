'use server'

import { createClient } from '@/lib/supabase/server'
import { nanoid } from 'nanoid'
import { revalidatePath } from 'next/cache'
import { getOwnedRestaurantId } from '@/lib/action-helpers'

export async function getFeedback() {
  const { restaurantId } = await getOwnedRestaurantId()
  const supabase = await createClient()

  const { data: rows, error } = await supabase
    .from('feedback_entries')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .order('created_at', { ascending: false })

  if (error || !rows) return []

  const customerIds = rows.map((r) => r.customer_id).filter((id): id is string => Boolean(id))
  let customerById = new Map()

  if (customerIds.length) {
    const { data: customerRows } = await supabase
      .from('customers')
      .select('*')
      .in('id', customerIds)

    if (customerRows) {
      customerById = new Map(customerRows.map((c) => [c.id, c]))
    }
  }

  return rows.map((r) => {
    const customer = r.customer_id ? customerById.get(r.customer_id) : undefined
    return {
      ...r,
      restaurantId: r.restaurant_id,
      customerId: r.customer_id,
      guestName: r.guest_name,
      displayName: customer ? `${customer.first_name} ${customer.last_name}` : r.guest_name || 'Anonymous Guest',
      createdAt: r.created_at,
    }
  })
}

/** Staff-logged guest feedback — captured in person, by phone, or from a comment card. */
export async function logFeedback(data: {
  guestName?: string
  customerId?: string
  rating: number
  comment?: string
}) {
  const { restaurantId, userId } = await getOwnedRestaurantId()
  const supabase = await createClient()
  const id = nanoid()

  const { error } = await supabase.from('feedback_entries').insert({
    id,
    restaurant_id: restaurantId,
    customer_id: data.customerId || null,
    guest_name: data.guestName || null,
    rating: Math.max(1, Math.min(5, Math.round(data.rating))),
    comment: data.comment || null,
    status: data.rating <= 3 ? 'needs_response' : 'new',
    logged_by_user_id: userId,
  })

  if (error) throw new Error(error.message)

  revalidatePath('/admin/feedback')
  return id
}

export async function updateFeedbackStatus(id: string, status: string) {
  const { restaurantId } = await getOwnedRestaurantId()
  const supabase = await createClient()

  const { error } = await supabase
    .from('feedback_entries')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('restaurant_id', restaurantId)

  if (error) throw new Error(error.message)

  revalidatePath('/admin/feedback')
}
