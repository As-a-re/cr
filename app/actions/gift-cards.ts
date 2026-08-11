'use server'

import { nanoid } from 'nanoid'
import { randomBytes } from 'crypto'
import { revalidatePath } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/server'
import { getOwnedRestaurantId } from '@/lib/action-helpers'
import { getCurrentCustomer } from '@/lib/customer-auth'

function generateCode() {
  // 4 groups of 4 uppercase alphanumeric chars, e.g. AB12-CD34-EF56-GH78
  const raw = randomBytes(8).toString('hex').toUpperCase()
  return raw.match(/.{1,4}/g)!.join('-')
}

// ---------------------------------------------------------------------------
// Staff-side: issue + manage gift cards
// ---------------------------------------------------------------------------

export async function issueGiftCard(data: {
  amount: number
  recipientName?: string
  recipientEmail?: string
  message?: string
}) {
  if (data.amount <= 0) throw new Error('Amount must be greater than zero.')
  const { restaurantId } = await getOwnedRestaurantId()
  const admin = createAdminClient()

  const id = nanoid()
  const code = generateCode()

  const { error } = await admin.from('gift_cards').insert({
    id,
    restaurant_id: restaurantId,
    code,
    initial_balance: data.amount,
    balance: data.amount,
    recipient_name: data.recipientName || null,
    recipient_email: data.recipientEmail || null,
    message: data.message || null,
    is_active: true,
  })
  if (error) throw new Error(error.message)

  await admin.from('gift_card_transactions').insert({
    id: nanoid(),
    gift_card_id: id,
    restaurant_id: restaurantId,
    amount: data.amount,
    type: 'issue',
  })

  revalidatePath('/admin/gift-cards')
  return { id, code }
}

export async function getGiftCards(restaurantId?: string) {
  const rid = restaurantId ?? (await getOwnedRestaurantId()).restaurantId
  const admin = createAdminClient()
  const { data } = await admin
    .from('gift_cards')
    .select('*')
    .eq('restaurant_id', rid)
    .order('created_at', { ascending: false })

  return (data || []).map((g) => ({
    id: g.id,
    code: g.code,
    initialBalance: Number(g.initial_balance),
    balance: Number(g.balance),
    recipientName: g.recipient_name,
    recipientEmail: g.recipient_email,
    isActive: g.is_active,
    createdAt: g.created_at,
  }))
}

/** Looks up a gift card by code, scoped to a restaurant — used before redeeming, by staff or the portal. */
export async function checkGiftCardBalance(restaurantId: string, code: string) {
  const admin = createAdminClient()
  const { data } = await admin
    .from('gift_cards')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .eq('code', code.trim().toUpperCase())
    .eq('is_active', true)
    .maybeSingle()

  if (!data) return null
  return { id: data.id, code: data.code, balance: Number(data.balance) }
}

/** Redeems an amount from a gift card (used at POS checkout or portal checkout). */
export async function redeemGiftCard(restaurantId: string, code: string, amount: number, orderId?: string) {
  if (amount <= 0) throw new Error('Redemption amount must be greater than zero.')
  const admin = createAdminClient()

  const { data: card } = await admin
    .from('gift_cards')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .eq('code', code.trim().toUpperCase())
    .eq('is_active', true)
    .maybeSingle()

  if (!card) throw new Error('Gift card not found or inactive.')
  if (Number(card.balance) < amount) {
    throw new Error(`Gift card only has $${Number(card.balance).toFixed(2)} remaining.`)
  }

  const newBalance = Number(card.balance) - amount
  await admin
    .from('gift_cards')
    .update({ balance: newBalance, updated_at: new Date().toISOString() })
    .eq('id', card.id)

  await admin.from('gift_card_transactions').insert({
    id: nanoid(),
    gift_card_id: card.id,
    restaurant_id: restaurantId,
    amount: -amount,
    type: 'redeem',
    order_id: orderId || null,
  })

  revalidatePath('/admin/gift-cards')
  return { newBalance }
}

/** Staff variants that resolve the restaurant from the session instead of taking it as a param. */
export async function staffCheckGiftCardBalance(code: string) {
  const { restaurantId } = await getOwnedRestaurantId()
  return checkGiftCardBalance(restaurantId, code)
}

export async function staffRedeemGiftCard(code: string, amount: number) {
  const { restaurantId } = await getOwnedRestaurantId()
  return redeemGiftCard(restaurantId, code, amount)
}

// ---------------------------------------------------------------------------
// Customer portal: check own balance (no staff auth needed — the code itself
// is the credential, same as a physical gift card)
// ---------------------------------------------------------------------------

export async function portalCheckGiftCard(restaurantId: string, code: string) {
  return checkGiftCardBalance(restaurantId, code)
}
