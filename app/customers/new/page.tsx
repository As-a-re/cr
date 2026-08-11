'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Users, ArrowLeft, CheckCircle2, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { AdminShell } from '@/components/admin-shell'
import { createCustomer, addInteraction } from '@/app/actions/customers'

export default function NewCustomerPage() {
  const router = useRouter()

  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [notes, setNotes] = useState('')
  const [birthday, setBirthday] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      const customerId = await createCustomer({ firstName, lastName, email: email || undefined, phone, birthday: birthday || undefined })
      if (notes.trim()) {
        await addInteraction(customerId, { type: 'note', notes: notes.trim() })
      }
      setSuccess(true)
      setTimeout(() => router.push('/customers'), 900)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create customer')
      setSubmitting(false)
    }
  }

  return (
    <AdminShell>
      <div className="max-w-2xl mx-auto space-y-6 py-6 animate-in fade-in duration-200">
        <Link href="/customers">
          <Button variant="ghost" size="sm" className="text-slate-400 hover:text-white text-xs gap-1.5">
            <ArrowLeft className="w-4 h-4" /> Back to Customer Directory
          </Button>
        </Link>

        <Card className="p-8 bg-slate-900/90 border-slate-800 rounded-2xl shadow-2xl space-y-6">
          <div>
            <h1 className="font-serif font-bold text-2xl text-white flex items-center gap-2">
              <Users className="w-6 h-6 text-amber-400" /> Add Customer Profile
            </h1>
            <p className="text-xs text-slate-400 mt-1">Contact details, saved to your live customer directory.</p>
          </div>

          {success ? (
            <div className="text-center py-8 space-y-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto animate-bounce" />
              <h3 className="font-serif font-bold text-xl text-white">Profile Created!</h3>
              <p className="text-xs text-slate-400">Redirecting to customer directory...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-400 mb-1 block">First Name</label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-400 mb-1 block">Last Name</label>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-400 mb-1 block">Phone Number</label>
                  <input
                    type="text"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 (555) 000-0000"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-400 mb-1 block">Email Address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@example.com"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-400 mb-1 block">Birthday (optional)</label>
                <input
                  type="date"
                  value={birthday}
                  onChange={(e) => setBirthday(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-amber-500"
                />
                <p className="text-xs text-slate-400 mt-1">Powers birthday marketing campaigns.</p>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-400 mb-1 block">Staff Notes & Preferences</label>
                <textarea
                  rows={3}
                  placeholder="Prefers window booth, celebrates anniversary in August..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full bg-white border border-slate-800 rounded-xl p-3 text-xs text-black outline-none focus:border-amber-500 resize-none"
                />
                <p className="text-xs text-slate-400 mt-1">Saved as the first interaction on this customer's timeline.</p>
              </div>

              <Button
                type="submit"
                disabled={submitting}
                className="w-full bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 text-xs py-3 gap-1.5"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Save Customer Profile
              </Button>
            </form>
          )}
        </Card>
      </div>
    </AdminShell>
  )
}
