'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export function useSession() {
  const [session, setSession] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true
    const supabase = createClient()

    const syncSession = async () => {
      const {
        data: { session: currentSession },
      } = await supabase.auth.getSession()

      if (isMounted) {
        setSession(currentSession)
        setLoading(false)
      }
    }

    syncSession()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      if (isMounted) {
        setSession(currentSession)
        setLoading(false)
      }
    })

    return () => {
      isMounted = false
      subscription?.unsubscribe()
    }
  }, [])

  return {
    session,
    data: session,
    loading,
    isPending: loading,
  }
}

export async function signOut() {
  const supabase = createClient()
  await supabase.auth.signOut()
}

export async function signIn(email: string, password: string) {
  const supabase = createClient()
  const res = await supabase.auth.signInWithPassword({ email, password })

  try {
    const access = res?.data?.session?.access_token
    if (access) {
      await fetch('/api/auth/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ access_token: access }),
      })
    }
  } catch (e) {
    console.error('Failed to sync auth cookie', e)
  }

  return res
}

export async function signUp(email: string, password: string, metadata?: Record<string, any>) {
  const supabase = createClient()
  const res = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${window.location.origin}/auth/callback`,
      data: metadata,
    },
  })

  try {
    const access = res?.data?.session?.access_token
    if (access) {
      await fetch('/api/auth/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ access_token: access }),
      })
    }
  } catch (e) {
    console.error('Failed to sync auth cookie', e)
  }

  return res
}
