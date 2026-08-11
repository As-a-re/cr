import { createServerClient } from '@supabase/ssr'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co'
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder'
const supabaseServiceKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'placeholder'

export const createClient = async (accessToken?: string) => {
  const cookieStore = await cookies()

  const options: any = {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet: any[]) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          )
        } catch (error) {
          console.error('Error setting cookies:', error)
        }
      },
    },
  }

  // prefer explicit token, otherwise fall back to cookie named 'supabase_access_token'
  let tokenToUse = accessToken
  if (!tokenToUse) {
    try {
      const tokenCookie = cookieStore.get('supabase_access_token')
      if (tokenCookie && tokenCookie.value) tokenToUse = tokenCookie.value
    } catch (e) {
      // ignore
    }
  }

  if (tokenToUse) {
    options.headers = {
      authorization: `Bearer ${tokenToUse}`,
    }
  }

  try {
    console.info('[createClient] token present for server client:', Boolean(tokenToUse))
  } catch (e) {
    // ignore logging failures
  }

  return createServerClient(supabaseUrl, supabaseAnonKey, options)
}

export const createAdminClient = () => {
  return createSupabaseClient(supabaseUrl, supabaseServiceKey)
}


