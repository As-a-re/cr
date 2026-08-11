'use server'

import { createClient } from '@/lib/supabase/server'
import { nanoid } from 'nanoid'
import { getOwnedRestaurantId } from '@/lib/action-helpers'

/** Records a sensitive action for the compliance/audit trail. Never throws — logging failures shouldn't break the calling action. */
export async function recordAuditEvent(action: string, detail?: string) {
  try {
    const { restaurantId, userId } = await getOwnedRestaurantId()
    const supabase = await createClient()
    await supabase.from('audit_logs').insert({
      id: nanoid(),
      restaurant_id: restaurantId,
      actor_user_id: userId,
      action,
      detail: detail || null,
    })
  } catch {
    // Best-effort logging only.
  }
}

export async function getAuditLogs(limit: number = 50) {
  const { restaurantId } = await getOwnedRestaurantId()
  const supabase = await createClient()

  const { data: rows, error } = await supabase
    .from('audit_logs')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error || !rows || !rows.length) return []

  return rows.map((r) => ({
    ...r,
    restaurantId: r.restaurant_id,
    actorUserId: r.actor_user_id,
    actorName: r.actor_user_id ? 'Staff User' : 'System',
    createdAt: r.created_at,
  }))
}
