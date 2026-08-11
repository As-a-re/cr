import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { AuthForm } from '@/components/auth-form'

export const metadata = {
  title: 'Sign Up - RestaurantOS',
  description: 'Create your RestaurantOS account and start managing your restaurant',
}

export default async function SignUpPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (user) redirect('/onboarding/setup')
  return <AuthForm mode="sign-up" />
}
