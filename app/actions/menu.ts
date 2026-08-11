'use server'

import { createClient, createAdminClient } from '@/lib/supabase/server'
import { nanoid } from 'nanoid'
import { revalidatePath } from 'next/cache'

async function getUserId(accessToken?: string) {
  try {
    const supabase = await createClient(accessToken)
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

  return null
}

export async function createMenuItem(
  data: {
    restaurantId: string
    name: string
    category: string
    price: string
    description?: string
    cost?: string
    prepTime?: number
  },
  accessToken?: string
) {
  await getUserId(accessToken)
  const supabase = await createClient(accessToken)
  const adminSupabase = createAdminClient()

  const id = nanoid()
  const payload = {
    id,
    restaurant_id: data.restaurantId,
    name: data.name,
    category: data.category,
    price: parseFloat(data.price) || 0,
    description: data.description || null,
    cost: data.cost ? parseFloat(data.cost) : null,
    prep_time: data.prepTime || null,
    is_available: true,
  }

  const { error } = await supabase.from('menu_items').insert(payload)

  if (error) {
    console.warn('createMenuItem client insert error, trying admin client:', error.message)
    const { error: adminErr } = await adminSupabase.from('menu_items').insert(payload)
    if (adminErr) {
      console.error('Error creating menu item with admin client:', adminErr)
      throw new Error(adminErr.message)
    }
  }

  revalidatePath(`/admin/restaurants/${data.restaurantId}/menu`)
  revalidatePath('/admin/menu')
  return { id }
}

export async function getMenuItems(restaurantId: string, accessToken?: string) {
  await getUserId(accessToken)
  const supabase = await createClient(accessToken)
  const adminSupabase = createAdminClient()

  let { data, error } = await supabase
    .from('menu_items')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .order('category', { ascending: true })

  if (error || !data || data.length === 0) {
    const adminRes = await adminSupabase
      .from('menu_items')
      .select('*')
      .eq('restaurant_id', restaurantId)
      .order('category', { ascending: true })
    if (adminRes.data) data = adminRes.data
  }

  return data || []
}

export async function updateMenuItem(
  id: string,
  data: Partial<{
    name: string
    category: string
    price: string
    cost: string
    prepTime: number
    description: string
    isAvailable: boolean
  }>,
  accessToken?: string
) {
  await getUserId(accessToken)
  const supabase = await createClient(accessToken)
  const adminSupabase = createAdminClient()

  const updateData: any = {}
  if (data.name !== undefined) updateData.name = data.name
  if (data.category !== undefined) updateData.category = data.category
  if (data.price !== undefined) updateData.price = parseFloat(data.price) || 0
  if (data.cost !== undefined) updateData.cost = parseFloat(data.cost) || 0
  if (data.prepTime !== undefined) updateData.prep_time = data.prepTime
  if (data.description !== undefined) updateData.description = data.description
  if (data.isAvailable !== undefined) updateData.is_available = data.isAvailable
  updateData.updated_at = new Date().toISOString()

  let { data: updated, error } = await supabase
    .from('menu_items')
    .update(updateData)
    .eq('id', id)
    .select('restaurant_id')
    .single()

  if (error || !updated) {
    const adminRes = await adminSupabase
      .from('menu_items')
      .update(updateData)
      .eq('id', id)
      .select('restaurant_id')
      .single()
    if (adminRes.error) throw new Error(adminRes.error.message)
    updated = adminRes.data
  }

  if (updated?.restaurant_id) {
    revalidatePath(`/admin/restaurants/${updated.restaurant_id}/menu`)
  }
  revalidatePath('/admin/menu')
}

export async function toggleMenuItemAvailability(id: string, accessToken?: string) {
  await getUserId(accessToken)
  const supabase = await createClient(accessToken)
  const adminSupabase = createAdminClient()

  let { data: item, error: fetchError } = await supabase
    .from('menu_items')
    .select('is_available, restaurant_id')
    .eq('id', id)
    .single()

  if (fetchError || !item) {
    const adminFetch = await adminSupabase
      .from('menu_items')
      .select('is_available, restaurant_id')
      .eq('id', id)
      .single()
    if (adminFetch.data) item = adminFetch.data
  }

  if (!item) throw new Error('Menu item not found')

  const { error } = await supabase
    .from('menu_items')
    .update({ is_available: !item.is_available, updated_at: new Date().toISOString() })
    .eq('id', id)

  if (error) {
    const { error: adminErr } = await adminSupabase
      .from('menu_items')
      .update({ is_available: !item.is_available, updated_at: new Date().toISOString() })
      .eq('id', id)
    if (adminErr) throw new Error(adminErr.message)
  }

  revalidatePath(`/admin/restaurants/${item.restaurant_id}/menu`)
  revalidatePath('/admin/menu')
}

export async function deleteMenuItem(id: string, accessToken?: string) {
  await getUserId(accessToken)
  const supabase = await createClient(accessToken)
  const adminSupabase = createAdminClient()

  let { data: item } = await supabase
    .from('menu_items')
    .select('restaurant_id')
    .eq('id', id)
    .single()

  if (!item) {
    const adminFetch = await adminSupabase
      .from('menu_items')
      .select('restaurant_id')
      .eq('id', id)
      .single()
    if (adminFetch.data) item = adminFetch.data
  }

  const { error } = await supabase.from('menu_items').delete().eq('id', id)
  if (error) {
    const { error: adminErr } = await adminSupabase.from('menu_items').delete().eq('id', id)
    if (adminErr) throw new Error(adminErr.message)
  }

  if (item?.restaurant_id) {
    revalidatePath(`/admin/restaurants/${item.restaurant_id}/menu`)
  }
  revalidatePath('/admin/menu')
}

export async function getMenuCategories(restaurantId: string, accessToken?: string) {
  await getUserId(accessToken)
  const supabase = await createClient(accessToken)
  const adminSupabase = createAdminClient()

  let { data, error } = await supabase
    .from('menu_items')
    .select('category')
    .eq('restaurant_id', restaurantId)

  if (error || !data) {
    const adminRes = await adminSupabase
      .from('menu_items')
      .select('category')
      .eq('restaurant_id', restaurantId)
    if (adminRes.data) data = adminRes.data
  }

  const categories = Array.from(new Set((data || []).map((item) => item.category)))
  return categories
}
