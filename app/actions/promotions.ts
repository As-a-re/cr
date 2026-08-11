'use server'

import { nanoid } from 'nanoid'
import { revalidatePath } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/server'
import { getOwnedRestaurantId } from '@/lib/action-helpers'

// ---------------------------------------------------------------------------
// Staff-side: manage promotions
// ---------------------------------------------------------------------------

export async function getPromotions(restaurantId?: string) {
  const rid = restaurantId ?? (await getOwnedRestaurantId()).restaurantId
  const admin = createAdminClient()
  const { data } = await admin
    .from('promotions')
    .select('*')
    .eq('restaurant_id', rid)
    .order('created_at', { ascending: false })

  return (data || []).map((p) => ({
    id: p.id,
    code: p.code,
    description: p.description,
    discountType: p.discount_type as 'percentage' | 'fixed',
    discountValue: Number(p.discount_value),
    minOrderAmount: Number(p.min_order_amount) || 0,
    usageLimit: p.usage_limit,
    usageCount: p.usage_count ?? 0,
    expiresAt: p.expires_at,
    isActive: p.is_active,
  }))
}

export async function createPromotion(data: {
  code: string
  description?: string
  discountType: 'percentage' | 'fixed'
  discountValue: number
  minOrderAmount?: number
  usageLimit?: number
  expiresAt?: string
}) {
  if (data.discountValue <= 0) throw new Error('Discount value must be greater than zero.')
  if (data.discountType === 'percentage' && data.discountValue > 100) {
    throw new Error('Percentage discount cannot exceed 100%.')
  }

  const { restaurantId } = await getOwnedRestaurantId()
  const admin = createAdminClient()

  const code = data.code.trim().toUpperCase()
  const { data: existing } = await admin
    .from('promotions')
    .select('id')
    .eq('restaurant_id', restaurantId)
    .eq('code', code)
    .maybeSingle()
  if (existing) throw new Error(`Code "${code}" is already in use.`)

  const id = nanoid()
  const { error } = await admin.from('promotions').insert({
    id,
    restaurant_id: restaurantId,
    code,
    description: data.description || null,
    discount_type: data.discountType,
    discount_value: data.discountValue,
    min_order_amount: data.minOrderAmount || 0,
    usage_limit: data.usageLimit || null,
    expires_at: data.expiresAt || null,
    is_active: true,
  })
  if (error) throw new Error(error.message)

  revalidatePath('/admin/promotions')
  return { id, code }
}

export async function togglePromotionActive(promotionId: string, isActive: boolean) {
  const { restaurantId } = await getOwnedRestaurantId()
  const admin = createAdminClient()
  await admin
    .from('promotions')
    .update({ is_active: isActive, updated_at: new Date().toISOString() })
    .eq('id', promotionId)
    .eq('restaurant_id', restaurantId)
  revalidatePath('/admin/promotions')
}

export async function deletePromotion(promotionId: string) {
  const { restaurantId } = await getOwnedRestaurantId()
  const admin = createAdminClient()
  await admin.from('promotions').delete().eq('id', promotionId).eq('restaurant_id', restaurantId)
  revalidatePath('/admin/promotions')
}

// ---------------------------------------------------------------------------
// Validation + application at checkout (used by both POS and the customer
// portal). Returns the discount amount, or throws with a guest-readable
// reason if the code can't be applied.
// ---------------------------------------------------------------------------

export async function validatePromotion(restaurantId: string, code: string, orderSubtotal: number) {
  const admin = createAdminClient()
  const { data: promo } = await admin
    .from('promotions')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .eq('code', code.trim().toUpperCase())
    .eq('is_active', true)
    .maybeSingle()

  if (!promo) throw new Error('That promo code is not valid.')

  const now = new Date()
  if (promo.starts_at && new Date(promo.starts_at) > now) throw new Error('This promo code is not active yet.')
  if (promo.expires_at && new Date(promo.expires_at) < now) throw new Error('This promo code has expired.')
  if (promo.usage_limit !== null && (promo.usage_count ?? 0) >= promo.usage_limit) {
    throw new Error('This promo code has reached its usage limit.')
  }
  if (Number(promo.min_order_amount) > orderSubtotal) {
    throw new Error(`This code requires a minimum order of $${Number(promo.min_order_amount).toFixed(2)}.`)
  }

  const discount =
    promo.discount_type === 'percentage'
      ? orderSubtotal * (Number(promo.discount_value) / 100)
      : Math.min(Number(promo.discount_value), orderSubtotal)

  return { id: promo.id, code: promo.code, discount: Number(discount.toFixed(2)) }
}

/** Records that a promo was used (increments usage_count). Called after an order is successfully placed. */
export async function recordPromotionUsage(promotionId: string) {
  const admin = createAdminClient()
  const { data } = await admin.from('promotions').select('usage_count').eq('id', promotionId).single()
  if (data) {
    await admin
      .from('promotions')
      .update({ usage_count: (data.usage_count ?? 0) + 1 })
      .eq('id', promotionId)
  }
}
