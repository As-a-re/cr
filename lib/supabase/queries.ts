import { createClient as createServerClient } from '@/lib/supabase/server'

export const queries = {
  // Staff queries
  async getStaffByDepartment(departmentId: string) {
    const supabase = await createServerClient()
    return supabase.from('staff').select('*').eq('department_id', departmentId)
  },

  async getStaffById(id: string) {
    const supabase = await createServerClient()
    return supabase.from('staff').select('*').eq('id', id).single()
  },

  async getAllStaff() {
    const supabase = await createServerClient()
    return supabase.from('staff').select('*').order('created_at', { ascending: false })
  },

  // Department queries
  async getAllDepartments() {
    const supabase = await createServerClient()
    return supabase.from('departments').select('*').order('name', { ascending: true })
  },

  async getDepartmentById(id: string) {
    const supabase = await createServerClient()
    return supabase.from('departments').select('*').eq('id', id).single()
  },

  // Role queries
  async getRolesByDepartment(departmentId: string) {
    const supabase = await createServerClient()
    return supabase.from('roles').select('*').eq('department_id', departmentId)
  },

  async getAllRoles() {
    const supabase = await createServerClient()
    return supabase.from('roles').select('*, departments(name)').order('created_at', { ascending: false })
  },

  // Customer queries
  async getAllCustomers() {
    const supabase = await createServerClient()
    return supabase.from('customers').select('*').order('created_at', { ascending: false })
  },

  async getCustomerById(id: string) {
    const supabase = await createServerClient()
    return supabase.from('customers').select('*').eq('id', id).single()
  },

  // Reservation queries
  async getReservationsByCustomer(customerId: string) {
    const supabase = await createServerClient()
    return supabase.from('reservations').select('*').eq('customer_id', customerId).order('reservation_date', { ascending: false })
  },

  async getAllReservations() {
    const supabase = await createServerClient()
    return supabase.from('reservations').select('*, customers(name, phone)').order('reservation_date', { ascending: false })
  },

  // Order queries
  async getAllOrders() {
    const supabase = await createServerClient()
    return supabase
      .from('orders')
      .select('*, customers(name, email), order_items(*, menu_items(name, price))')
      .order('created_at', { ascending: false })
  },

  async getOrderById(id: string) {
    const supabase = await createServerClient()
    return supabase.from('orders').select('*, customers(*), order_items(*, menu_items(*))').eq('id', id).single()
  },

  async getOrdersByCustomer(customerId: string) {
    const supabase = await createServerClient()
    return supabase.from('orders').select('*').eq('customer_id', customerId).order('created_at', { ascending: false })
  },

  // Menu queries
  async getAllMenuItems() {
    const supabase = await createServerClient()
    return supabase
      .from('menu_items')
      .select('*, menu_categories(name)')
      .order('created_at', { ascending: false })
  },

  async getMenuItemsByCategory(categoryId: string) {
    const supabase = await createServerClient()
    return supabase.from('menu_items').select('*').eq('category_id', categoryId).order('created_at', { ascending: false })
  },

  async getAllMenuCategories() {
    const supabase = await createServerClient()
    return supabase.from('menu_categories').select('*').order('display_order', { ascending: true })
  },

  // Payment queries
  async getPaymentsByOrder(orderId: string) {
    const supabase = await createServerClient()
    return supabase.from('payments').select('*').eq('order_id', orderId)
  },

  async getAllPayments() {
    const supabase = await createServerClient()
    return supabase.from('payments').select('*, orders(id, total_amount)').order('created_at', { ascending: false })
  },

  // Loyalty queries
  async getLoyaltyTransactionsByCustomer(customerId: string) {
    const supabase = await createServerClient()
    return supabase
      .from('loyalty_transactions')
      .select('*')
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false })
  },

  // Analytics queries
  async getAnalyticsByDate(date: string) {
    const supabase = await createServerClient()
    return supabase.from('analytics').select('*').eq('date', date).single()
  },

  async getAnalyticsDateRange(startDate: string, endDate: string) {
    const supabase = await createServerClient()
    return supabase
      .from('analytics')
      .select('*')
      .gte('date', startDate)
      .lte('date', endDate)
      .order('date', { ascending: true })
  },
}
