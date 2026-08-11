import { createClient as createServerClient } from '@/lib/supabase/server'

export const mutations = {
  // Staff mutations
  async createStaff(data: {
    id: string
    name: string
    email: string
    phone?: string
    role_id?: string
    department_id?: string
    hire_date?: string
  }) {
    const supabase = await createServerClient()
    return supabase.from('staff').insert([data]).select()
  },

  async updateStaff(id: string, data: Partial<typeof mutations.createStaff>) {
    const supabase = await createServerClient()
    return supabase.from('staff').update(data).eq('id', id).select()
  },

  async deleteStaff(id: string) {
    const supabase = await createServerClient()
    return supabase.from('staff').delete().eq('id', id)
  },

  // Customer mutations
  async createCustomer(data: {
    name: string
    email?: string
    phone?: string
    preferred_cuisine?: string
    dietary_restrictions?: string[]
  }) {
    const supabase = await createServerClient()
    return supabase.from('customers').insert([data]).select()
  },

  async updateCustomer(id: string, data: Partial<typeof mutations.createCustomer>) {
    const supabase = await createServerClient()
    return supabase.from('customers').update(data).eq('id', id).select()
  },

  async deleteCustomer(id: string) {
    const supabase = await createServerClient()
    return supabase.from('customers').delete().eq('id', id)
  },

  // Order mutations
  async createOrder(data: {
    customer_id?: string
    total_amount: number
    tax_amount?: number
    discount_amount?: number
    payment_method?: string
    special_notes?: string
  }) {
    const supabase = await createServerClient()
    return supabase.from('orders').insert([data]).select()
  },

  async updateOrder(id: string, data: Partial<typeof mutations.createOrder>) {
    const supabase = await createServerClient()
    return supabase.from('orders').update(data).eq('id', id).select()
  },

  async deleteOrder(id: string) {
    const supabase = await createServerClient()
    return supabase.from('orders').delete().eq('id', id)
  },

  // Order Items mutations
  async addOrderItem(data: {
    order_id: string
    menu_item_id: string
    quantity: number
    unit_price: number
    special_instructions?: string
  }) {
    const supabase = await createServerClient()
    return supabase.from('order_items').insert([data]).select()
  },

  async updateOrderItem(id: string, data: Partial<typeof mutations.addOrderItem>) {
    const supabase = await createServerClient()
    return supabase.from('order_items').update(data).eq('id', id).select()
  },

  async deleteOrderItem(id: string) {
    const supabase = await createServerClient()
    return supabase.from('order_items').delete().eq('id', id)
  },

  // Reservation mutations
  async createReservation(data: {
    customer_id: string
    reservation_date: string
    party_size: number
    special_requests?: string
  }) {
    const supabase = await createServerClient()
    return supabase.from('reservations').insert([data]).select()
  },

  async updateReservation(id: string, data: Partial<typeof mutations.createReservation>) {
    const supabase = await createServerClient()
    return supabase.from('reservations').update(data).eq('id', id).select()
  },

  async deleteReservation(id: string) {
    const supabase = await createServerClient()
    return supabase.from('reservations').delete().eq('id', id)
  },

  // Menu mutations
  async createMenuItem(data: {
    name: string
    description?: string
    category_id: string
    price: number
    cost?: number
    image_url?: string
    allergens?: string[]
  }) {
    const supabase = await createServerClient()
    return supabase.from('menu_items').insert([data]).select()
  },

  async updateMenuItem(id: string, data: Partial<typeof mutations.createMenuItem>) {
    const supabase = await createServerClient()
    return supabase.from('menu_items').update(data).eq('id', id).select()
  },

  async deleteMenuItem(id: string) {
    const supabase = await createServerClient()
    return supabase.from('menu_items').delete().eq('id', id)
  },

  // Waitlist mutations
  async addToWaitlist(data: {
    customer_id: string
    party_size: number
    phone_number: string
    wait_time_estimate?: number
  }) {
    const supabase = await createServerClient()
    return supabase.from('waitlist').insert([data]).select()
  },

  async removeFromWaitlist(id: string) {
    const supabase = await createServerClient()
    return supabase.from('waitlist').delete().eq('id', id)
  },

  async updateWaitlistStatus(id: string, status: string) {
    const supabase = await createServerClient()
    return supabase.from('waitlist').update({ status }).eq('id', id).select()
  },

  // Loyalty mutations
  async addLoyaltyTransaction(data: {
    customer_id: string
    order_id?: string
    points_earned?: number
    points_redeemed?: number
    transaction_type: string
  }) {
    const supabase = await createServerClient()
    return supabase.from('loyalty_transactions').insert([data]).select()
  },

  // Department mutations
  async createDepartment(data: {
    name: string
    description?: string
  }) {
    const supabase = await createServerClient()
    return supabase.from('departments').insert([data]).select()
  },

  async updateDepartment(id: string, data: Partial<typeof mutations.createDepartment>) {
    const supabase = await createServerClient()
    return supabase.from('departments').update(data).eq('id', id).select()
  },

  // Role mutations
  async createRole(data: {
    name: string
    description?: string
    department_id: string
    permissions?: Record<string, any>
  }) {
    const supabase = await createServerClient()
    return supabase.from('roles').insert([data]).select()
  },

  async updateRole(id: string, data: Partial<typeof mutations.createRole>) {
    const supabase = await createServerClient()
    return supabase.from('roles').update(data).eq('id', id).select()
  },
}
