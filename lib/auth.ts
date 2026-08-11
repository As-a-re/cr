// Supabase Authentication - No longer using Better Auth
// Use Supabase client from @/lib/supabase/client and @/lib/supabase/server instead

export const auth = {
  // This is a placeholder to prevent breaking existing code during migration
  // All authentication now goes through Supabase
  async getSession() {
    return null
  },
}
