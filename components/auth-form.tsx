'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { motion } from 'motion/react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card } from '@/components/ui/card'
import { Check, Eye, EyeOff } from 'lucide-react'
import { staggerContainerVariants, staggerItemVariants, fadeInVariants } from '@/lib/animations'

const passwordRequirements = [
  { regex: /.{8,}/, label: 'At least 8 characters' },
  { regex: /[A-Z]/, label: 'One uppercase letter' },
  { regex: /[0-9]/, label: 'One number' },
  { regex: /[^A-Za-z0-9]/, label: 'One special character' },
]

export function AuthForm({ mode }: { mode: 'sign-in' | 'sign-up' }) {
  const router = useRouter()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const isSignUp = mode === 'sign-up'

  const passwordStrength = passwordRequirements.filter((req) =>
    req.regex.test(password)
  ).length

  const isPasswordValid =
    password.length >= 8 && passwordStrength === passwordRequirements.length

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccessMessage(null)
    setLoading(true)

    try {
      if (isSignUp) {
        if (!name.trim()) {
          setError('Name is required')
          setLoading(false)
          return
        }
        if (!isPasswordValid) {
          setError('Password does not meet requirements')
          setLoading(false)
          return
        }
      }

      const supabase = createClient()

      let result
      if (isSignUp) {
        result = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo:
              process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL ??
              `${window.location.origin}/auth/callback`,
            data: {
              name: name.trim(),
            },
          },
        })
      } else {
        result = await supabase.auth.signInWithPassword({
          email,
          password,
        })
      }

      const { data, error } = result

      if (error) {
        // Provide user-friendly error messages
        if (error.message.includes('Invalid login credentials')) {
          setError('Invalid email or password')
        } else if (error.message.includes('Email not confirmed')) {
          setError('Please confirm your email before signing in')
        } else {
          setError(error.message ?? 'Authentication failed')
        }
        setLoading(false)
        return
      }

      if (!data.session) {
        setError('Unable to start your session. Please try again.')
        setLoading(false)
        return
      }

      // Sync server cookie so server components can see the session
      try {
        const access = data.session.access_token
        if (access) {
          await fetch('/api/auth/sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ access_token: access }),
          })
        }
      } catch (e) {
        console.error('Failed to sync auth cookie from auth form', e)
      }

      if (isSignUp) {
        setSuccessMessage('Account created! Check your email to confirm.')
        setTimeout(() => router.push('/sign-in'), 2000)
      } else {
        setSuccessMessage('Signed in successfully! Redirecting...')
        setTimeout(() => {
          // do a full reload so server components pick up the cookie
          window.location.href = '/dashboard'
        }, 1000)
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.')
      setLoading(false)
    }
  }

  return (
    <main className="min-h-svh bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="flex items-center justify-center gap-2 mb-4">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-tr from-amber-500 to-orange-400 flex items-center justify-center font-bold text-slate-950 text-lg">
              ⟡
            </div>
            <span className="text-xl font-bold text-white">RestaurantOS</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">
            {isSignUp ? 'Join RestaurantOS' : 'Welcome Back'}
          </h1>
          <p className="text-sm text-slate-400">
            {isSignUp
              ? 'Start managing your restaurant operations'
              : 'Access your restaurant management dashboard'}
          </p>
        </div>

        {/* Auth Card */}
        <motion.div
          initial="hidden"
          animate="visible"
          variants={fadeInVariants}
          transition={{ delay: 0.2 }}
        >
          <Card className="bg-slate-900/60 border border-slate-800 p-6 sm:p-8 backdrop-blur-sm">
            <motion.form 
              onSubmit={handleSubmit} 
              className="flex flex-col gap-4"
              variants={staggerContainerVariants}
              initial="hidden"
              animate="visible"
            >
            {/* Name Field (Sign Up Only) */}
            {isSignUp && (
              <motion.div className="flex flex-col gap-2" variants={staggerItemVariants}>
                <Label htmlFor="name" className="text-slate-200">
                  Full Name
                </Label>
                <Input
                  id="name"
                  placeholder="Your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  autoComplete="name"
                  disabled={loading}
                  className="bg-slate-800/50 border-slate-700 placeholder:text-slate-400 focus:border-amber-500/50"
                />
              </motion.div>
            )}

            {/* Email Field */}
            <motion.div className="flex flex-col gap-2" variants={staggerItemVariants}>
              <Label htmlFor="email" className="text-slate-200">
                Email Address
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="you@restaurant.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                disabled={loading}
                className="bg-slate-800/50 border-slate-700 placeholder:text-slate-400 focus:border-amber-500/50"
              />
            </motion.div>

            {/* Password Field */}
            <motion.div className="flex flex-col gap-2" variants={staggerItemVariants}>
              <Label htmlFor="password" className="text-slate-200">
                Password
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder={isSignUp ? 'Create a strong password' : 'Enter password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={loading}
                  className="bg-slate-800/50 border-slate-700 placeholder:text-slate-400 focus:border-amber-500/50 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-300"
                  tabIndex={-1}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </motion.div>

            {/* Password Requirements (Sign Up Only) */}
            {isSignUp && password && (
              <motion.div className="bg-slate-800/40 border border-slate-700 rounded-lg p-3 space-y-2" variants={staggerItemVariants}>
                <p className="text-xs text-slate-400 font-medium">
                  Password Requirements:
                </p>
                <div className="space-y-1.5">
                  {passwordRequirements.map((req) => {
                    const met = req.regex.test(password)
                    return (
                      <div
                        key={req.label}
                        className="flex items-center gap-2 text-xs"
                      >
                        <div
                          className={`w-4 h-4 rounded-full flex items-center justify-center ${
                            met
                              ? 'bg-emerald-500/20 text-emerald-400'
                              : 'bg-slate-700/40 text-slate-400'
                          }`}
                        >
                          <Check className="w-3 h-3" />
                        </div>
                        <span
                          className={met ? 'text-slate-300' : 'text-slate-400'}
                        >
                          {req.label}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </motion.div>
            )}

            {/* Error Message */}
            {error && (
              <div
                className="bg-red-500/10 border border-red-500/30 text-red-300 text-sm p-3 rounded-lg"
                role="alert"
              >
                {error}
              </div>
            )}

            {/* Success Message */}
            {successMessage && (
              <div
                className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm p-3 rounded-lg"
                role="alert"
              >
                {successMessage}
              </div>
            )}

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={loading || (isSignUp && !isPasswordValid)}
              className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold py-2.5 mt-2"
            >
              {loading
                ? 'Please wait...'
                : isSignUp
                  ? 'Create Account & Continue'
                  : 'Sign In'}
            </Button>
            </motion.form>

            {/* Toggle Link */}
            <p className="text-sm text-slate-400 text-center mt-6">
              {isSignUp ? 'Already have an account? ' : "Don't have an account? "}
              <Link
                href={isSignUp ? '/sign-in' : '/sign-up'}
                className="text-amber-400 font-medium hover:text-amber-300 underline"
              >
                {isSignUp ? 'Sign In' : 'Sign Up'}
              </Link>
            </p>
          </Card>
        </motion.div>

        {/* Security Info */}
        <div className="text-center text-xs text-slate-400">
          <p>Your data is encrypted and secure. We never share your information.</p>
        </div>
      </div>
    </main>
  )
}
