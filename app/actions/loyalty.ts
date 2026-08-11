'use server'

import { nanoid } from 'nanoid'
import { revalidatePath } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/server'
import { getOwnedRestaurantId } from '@/lib/action-helpers'
import { getCurrentCustomer } from '@/lib/customer-auth'

// ---------------------------------------------------------------------------
// Staff-side: manage the rewards catalog
// ---------------------------------------------------------------------------

export async function getRewards(restaurantId?: string) {
  const rid = restaurantId ?? (await getOwnedRestaurantId()).restaurantId
  const admin = createAdminClient()
  const { data } = await admin
    .from('loyalty_rewards')
    .select('*')
    .eq('restaurant_id', rid)
    .order('points_cost', { ascending: true })

  return (data || []).map((r) => ({
    id: r.id,
    name: r.name,
    description: r.description,
    pointsCost: r.points_cost,
    isActive: r.is_active,
  }))
}

export async function createReward(data: { name: string; description?: string; pointsCost: number }) {
  const { restaurantId } = await getOwnedRestaurantId()
  const admin = createAdminClient()
  const id = nanoid()
  const { error } = await admin.from('loyalty_rewards').insert({
    id,
    restaurant_id: restaurantId,
    name: data.name,
    description: data.description || null,
    points_cost: data.pointsCost,
    is_active: true,
  })
  if (error) throw new Error(error.message)
  revalidatePath('/admin/loyalty')
  return { id }
}

export async function toggleRewardActive(rewardId: string, isActive: boolean) {
  const { restaurantId } = await getOwnedRestaurantId()
  const admin = createAdminClient()
  await admin
    .from('loyalty_rewards')
    .update({ is_active: isActive, updated_at: new Date().toISOString() })
    .eq('id', rewardId)
    .eq('restaurant_id', restaurantId)
  revalidatePath('/admin/loyalty')
}

export async function deleteReward(rewardId: string) {
  const { restaurantId } = await getOwnedRestaurantId()
  const admin = createAdminClient()
  await admin.from('loyalty_rewards').delete().eq('id', rewardId).eq('restaurant_id', restaurantId)
  revalidatePath('/admin/loyalty')
}

/** Staff view of redemption activity — who's redeeming what. */
export async function getRedemptions(restaurantId?: string) {
  const rid = restaurantId ?? (await getOwnedRestaurantId()).restaurantId
  const admin = createAdminClient()

  const { data } = await admin
    .from('loyalty_redemptions')
    .select('*, customers(first_name, last_name)')
    .eq('restaurant_id', rid)
    .order('created_at', { ascending: false })
    .limit(50)

  return (data || []).map((r: any) => ({
    id: r.id,
    customerName: r.customers ? `${r.customers.first_name} ${r.customers.last_name}` : 'Guest',
    rewardName: r.reward_name,
    pointsSpent: r.points_spent,
    status: r.status,
    createdAt: r.created_at,
  }))
}

export async function updateRedemptionStatus(redemptionId: string, status: 'redeemed' | 'fulfilled' | 'cancelled') {
  const { restaurantId } = await getOwnedRestaurantId()
  const admin = createAdminClient()

  if (status === 'cancelled') {
    // Refund the points if a staff member cancels a redemption (e.g. reward was out of stock).
    const { data: redemption } = await admin
      .from('loyalty_redemptions')
      .select('*')
      .eq('id', redemptionId)
      .eq('restaurant_id', restaurantId)
      .single()

    if (redemption && redemption.status !== 'cancelled') {
      const { data: customer } = await admin
        .from('customers')
        .select('loyalty_points')
        .eq('id', redemption.customer_id)
        .single()
      if (customer) {
        await admin
          .from('customers')
          .update({ loyalty_points: (customer.loyalty_points ?? 0) + redemption.points_spent })
          .eq('id', redemption.customer_id)
      }
    }
  }

  await admin
    .from('loyalty_redemptions')
    .update({ status })
    .eq('id', redemptionId)
    .eq('restaurant_id', restaurantId)

  revalidatePath('/admin/loyalty')
}

// ---------------------------------------------------------------------------
// Customer portal: browse + redeem rewards with points
// ---------------------------------------------------------------------------

export async function getAvailableRewards(restaurantId: string) {
  const admin = createAdminClient()
  const { data } = await admin
    .from('loyalty_rewards')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .eq('is_active', true)
    .order('points_cost', { ascending: true })

  return (data || []).map((r) => ({
    id: r.id,
    name: r.name,
    description: r.description,
    pointsCost: r.points_cost,
  }))
}

export async function redeemReward(restaurantId: string, rewardId: string) {
  const customer = await getCurrentCustomer(restaurantId)
  if (!customer) throw new Error('Please sign in to redeem rewards.')

  const admin = createAdminClient()
  const { data: reward } = await admin
    .from('loyalty_rewards')
    .select('*')
    .eq('id', rewardId)
    .eq('restaurant_id', restaurantId)
    .eq('is_active', true)
    .single()

  if (!reward) throw new Error('This reward is no longer available.')

  const currentPoints = customer.loyalty_points ?? 0
  if (currentPoints < reward.points_cost) {
    throw new Error(`You need ${reward.points_cost - currentPoints} more points for this reward.`)
  }

  await admin
    .from('customers')
    .update({ loyalty_points: currentPoints - reward.points_cost })
    .eq('id', customer.id)

  const redemptionId = nanoid()
  await admin.from('loyalty_redemptions').insert({
    id: redemptionId,
    restaurant_id: restaurantId,
    customer_id: customer.id,
    reward_id: reward.id,
    reward_name: reward.name,
    points_spent: reward.points_cost,
    status: 'redeemed',
  })

  revalidatePath('/account')
  revalidatePath('/admin/loyalty')

  return { id: redemptionId, remainingPoints: currentPoints - reward.points_cost }
}

/** A customer's own redemption history, for their account page. */
export async function getMyRedemptions(restaurantId: string) {
  const customer = await getCurrentCustomer(restaurantId)
  if (!customer) return []

  const admin = createAdminClient()
  const { data } = await admin
    .from('loyalty_redemptions')
    .select('*')
    .eq('customer_id', customer.id)
    .order('created_at', { ascending: false })
    .limit(20)

  return (data || []).map((r) => ({
    id: r.id,
    rewardName: r.reward_name,
    pointsSpent: r.points_spent,
    status: r.status,
    createdAt: r.created_at,
  }))
}
