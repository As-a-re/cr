'use server'

import { createClient, createAdminClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY
const PAYSTACK_API_URL = 'https://api.paystack.co'

async function getSupabaseUser() {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (user?.id) return user.id
  } catch (e) {}

  try {
    const admin = createAdminClient()
    const { data } = await admin.from('profiles').select('id').limit(1)
    if (data && data.length > 0 && data[0].id) return data[0].id
  } catch (e) {}

  return '00000000-0000-0000-0000-000000000000'
}

async function getOrder(orderId: string) {
  const supabase = await createClient()
  const { data: order, error } = await supabase
    .from('orders')
    .select('*')
    .eq('id', orderId)
    .single()

  if (error || !order) throw new Error('Order not found')
  return order
}

function getPaystackHeaders() {
  if (!PAYSTACK_SECRET_KEY) return null
  return {
    Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
    'Content-Type': 'application/json',
  }
}

/**
 * Initializes a Paystack payment for one-time payments.
 * Returns { configured: false } when PAYSTACK_SECRET_KEY isn't set.
 */
export async function initializePaystackPayment(orderId: string, customerEmail: string) {
  await getSupabaseUser()
  const order = await getOrder(orderId)

  const headers = getPaystackHeaders()
  if (!headers) {
    return { configured: false as const }
  }

  const response = await fetch(`${PAYSTACK_API_URL}/transaction/initialize`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      email: customerEmail,
      amount: Math.round(order.total_amount * 100), // Convert to kobo
      metadata: {
        orderId,
      },
    }),
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.message || 'Failed to initialize payment')
  }

  const supabase = await createClient()
  await supabase.from('payments').insert({
    order_id: orderId,
    amount: order.total_amount,
    status: 'pending',
    paystack_reference: data.data.reference,
    paystack_access_code: data.data.access_code,
    paystack_authorization_url: data.data.authorization_url,
  })

  return {
    configured: true as const,
    authorizationUrl: data.data.authorization_url,
    accessCode: data.data.access_code,
    reference: data.data.reference,
  }
}

export async function verifyPaystackPayment(reference: string, orderId: string) {
  await getSupabaseUser()
  const order = await getOrder(orderId)

  const headers = getPaystackHeaders()
  if (!headers) {
    throw new Error('Paystack not configured')
  }

  const response = await fetch(`${PAYSTACK_API_URL}/transaction/verify/${reference}`, {
    method: 'GET',
    headers,
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.message || 'Failed to verify payment')
  }

  const supabase = await createClient()

  if (data.data.status === 'success') {
    await supabase
      .from('orders')
      .update({
        payment_status: 'paid',
        payment_method: 'paystack',
        status: 'completed',
        updated_at: new Date().toISOString(),
      })
      .eq('id', orderId)

    await supabase
      .from('payments')
      .update({
        status: 'completed',
        updated_at: new Date().toISOString(),
      })
      .eq('paystack_reference', reference)
  }

  revalidatePath('/admin/orders')
  revalidatePath('/admin/pos')

  return { success: data.data.status === 'success', status: data.data.status }
}

/** Marks an order paid without Paystack (cash, comp, or other offline tender). */
export async function markPaidOffline(orderId: string, paymentMethod: 'cash' | 'comp' | 'other') {
  await getSupabaseUser()
  await getOrder(orderId)

  const supabase = await createClient()
  await supabase
    .from('orders')
    .update({
      payment_status: 'paid',
      payment_method: paymentMethod,
      status: 'completed',
      updated_at: new Date().toISOString(),
    })
    .eq('id', orderId)

  revalidatePath('/admin/orders')
  revalidatePath('/admin/pos')
  return { success: true }
}

export async function createSubscription(customerId: string, planId: string, customerEmail: string) {
  await getSupabaseUser()

  const supabase = await createClient()
  const { data: plan, error: planError } = await supabase
    .from('payment_plans')
    .select('*')
    .eq('id', planId)
    .single()

  if (planError || !plan) {
    throw new Error('Payment plan not found')
  }

  const headers = getPaystackHeaders()
  if (!headers) {
    throw new Error('Paystack not configured')
  }

  const response = await fetch(`${PAYSTACK_API_URL}/plan`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      name: plan.name,
      description: plan.description,
      amount: Math.round(plan.price * 100),
      interval: plan.interval,
      plan_code: `PLAN_${planId}`,
    }),
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.message || 'Failed to create subscription plan')
  }

  await supabase.from('subscriptions').insert({
    customer_id: customerId,
    plan_id: planId,
    status: 'pending',
  })

  return { success: true, planCode: data.data.plan_code }
}

export async function getPaymentStatus(orderId: string) {
  await getSupabaseUser()
  const order = await getOrder(orderId)

  const supabase = await createClient()
  const { data: payment } = await supabase
    .from('payments')
    .select('*')
    .eq('order_id', orderId)
    .single()

  return {
    orderId: order.id,
    total: order.total_amount,
    paymentStatus: order.payment_status,
    paymentMethod: order.payment_method,
    paystackReference: payment?.paystack_reference,
  }
}
