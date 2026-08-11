'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { UserCheck, Plus, ShieldCheck, Loader2, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { getDashboardContext } from '@/app/actions/dashboard-context'
import { assignStaff, findUserByEmail, updateStaffRole, removeStaff, updateStaffHourlyRate } from '@/app/actions/admin'

type Context = Awaited<ReturnType<typeof getDashboardContext>>
type StaffRow = Context['staff'][number]

export default function StaffManagementPage() {
  const [context, setContext] = useState<Context | null>(null)
  const [loading, setLoading] = useState(true)
  const [addModalOpen, setAddModalOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<'admin' | 'manager' | 'staff'>('staff')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const load = () => getDashboardContext().then(setContext)

  useEffect(() => {
    load().finally(() => setLoading(false))
  }, [])

  const staff: StaffRow[] = context?.staff ?? []

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!context?.restaurant) return
    setSaving(true)
    setError(null)
    try {
      const found = await findUserByEmail(email.trim())
      if (!found) {
        setError('No signed-up user found with that email. They need an account first.')
        setSaving(false)
        return
      }
      await assignStaff({ userId: found.id, restaurantId: context.restaurant.id, role })
      setEmail('')
      setAddModalOpen(false)
      load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add staff member')
    } finally {
      setSaving(false)
    }
  }

  const handleRoleChange = async (staffId: string, newRole: string) => {
    setContext((prev) => (prev ? { ...prev, staff: prev.staff.map((s) => (s.id === staffId ? { ...s, role: newRole } : s)) } : prev))
    await updateStaffRole(staffId, newRole as any)
  }

  const handleRemove = async (staffId: string) => {
    setContext((prev) => (prev ? { ...prev, staff: prev.staff.filter((s) => s.id !== staffId) } : prev))
    await removeStaff(staffId)
  }

  if (!loading && !context?.restaurant) {
    return (
      <Card className="p-10 text-center bg-slate-900/80 border-slate-800/80 rounded-2xl space-y-3">
        <AlertCircle className="w-8 h-8 text-amber-400 mx-auto" />
        <p className="text-sm text-white">You need a restaurant set up before managing staff.</p>
        <Link href="/onboarding/setup">
          <Button className="bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 text-xs">Set Up Restaurant</Button>
        </Link>
      </Card>
    )
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
            <UserCheck className="w-6 h-6 text-amber-400" /> Staff & Access
          </h1>
          <p className="text-xs text-slate-400 mt-1">Team members with access to this restaurant, and their roles.</p>
        </div>

        <Button
          onClick={() => setAddModalOpen(true)}
          className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs gap-1.5 shadow-lg shadow-amber-500/20"
        >
          <Plus className="w-3.5 h-3.5" /> Add Staff Member
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-400 gap-2 text-sm">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading staff…
        </div>
      ) : staff.length === 0 ? (
        <Card className="p-10 text-center bg-slate-900/80 border-slate-800/80 rounded-2xl">
          <p className="text-base font-medium text-white">No staff assigned yet</p>
          <p className="text-xs text-slate-400 mt-2">Add a team member by the email they signed up with</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {staff.map((member) => (
            <Card
              key={member.id}
              className="p-5 bg-slate-900/80 border-slate-800/80 rounded-2xl space-y-3 hover:border-amber-500/40 transition-all"
            >
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-bold text-base text-white">{member.name || 'Unnamed'}</h3>
                  <p className="text-xs text-slate-400">{member.email}</p>
                </div>
                <ShieldCheck className={`w-4 h-4 ${member.isActive ? 'text-emerald-400' : 'text-slate-600'}`} />
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={member.role}
                  onChange={(e) => handleRoleChange(member.id, e.target.value)}
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 outline-none focus:border-amber-500 capitalize"
                >
                  {['admin', 'manager', 'staff'].map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleRemove(member.id)}
                  className="border-red-500/30 text-red-400 hover:bg-red-500/10 text-xs h-8"
                >
                  Remove
                </Button>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-xs text-slate-500">Hourly rate</span>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  defaultValue={member.hourlyRate ?? ''}
                  placeholder="—"
                  onBlur={async (e) => {
                    const val = Number(e.target.value)
                    if (!e.target.value || Number.isNaN(val)) return
                    await updateStaffHourlyRate(member.id, val)
                  }}
                  className="w-20 bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs text-white outline-none focus:border-amber-500"
                />
              </div>
            </Card>
          ))}
        </div>
      )}

      {addModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <h3 className="font-serif font-bold text-lg text-white">Add Staff Member</h3>
            <p className="text-xs text-slate-400">They must already have an account — invite by the email they signed up with.</p>

            <form onSubmit={handleAssign} className="space-y-3">
              {error && <div className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-xs">{error}</div>}

              <div>
                <label className="text-xs text-slate-400 mb-1 block">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="text-xs text-slate-400 mb-1 block">Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white outline-none focus:border-amber-500 capitalize"
                >
                  {['admin', 'manager', 'staff'].map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex gap-2 pt-2">
                <Button type="button" variant="ghost" onClick={() => setAddModalOpen(false)} className="flex-1 text-slate-400 text-xs">
                  Cancel
                </Button>
                <Button type="submit" disabled={saving} className="flex-1 bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 text-xs">
                  {saving ? 'Adding…' : 'Add to Team'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
