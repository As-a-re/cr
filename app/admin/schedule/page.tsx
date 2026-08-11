'use client'

import React, { useEffect, useState } from 'react'
import { Clock as ClockIcon, Play, Square, Calendar, Loader2, Plus, X, DollarSign } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getDashboardContext } from '@/app/actions/dashboard-context'
import {
  getMyClockStatus,
  clockIn,
  clockOut,
  getMySchedule,
  getShifts,
  createShift,
  deleteShift,
  getTimesheetSummary,
} from '@/app/actions/employee-portal'

type ClockStatus = Awaited<ReturnType<typeof getMyClockStatus>>
type MySchedule = Awaited<ReturnType<typeof getMySchedule>>
type Shifts = Awaited<ReturnType<typeof getShifts>>
type Timesheet = Awaited<ReturnType<typeof getTimesheetSummary>>
type Context = Awaited<ReturnType<typeof getDashboardContext>>

function startOfWeekISO() {
  const d = new Date()
  d.setDate(d.getDate() - d.getDay())
  d.setHours(0, 0, 0, 0)
  return d.toISOString()
}
function endOfWeekISO() {
  const d = new Date()
  d.setDate(d.getDate() - d.getDay() + 7)
  d.setHours(23, 59, 59, 999)
  return d.toISOString()
}

export default function SchedulePage() {
  const [clockStatus, setClockStatus] = useState<ClockStatus>(null)
  const [mySchedule, setMySchedule] = useState<MySchedule | null>(null)
  const [context, setContext] = useState<Context | null>(null)
  const [shifts, setShifts] = useState<Shifts>([])
  const [timesheet, setTimesheet] = useState<Timesheet | null>(null)
  const [loading, setLoading] = useState(true)
  const [clocking, setClocking] = useState(false)

  const [showShiftForm, setShowShiftForm] = useState(false)
  const [shiftUserId, setShiftUserId] = useState('')
  const [shiftRole, setShiftRole] = useState('')
  const [shiftDate, setShiftDate] = useState('')
  const [shiftStart, setShiftStart] = useState('09:00')
  const [shiftEnd, setShiftEnd] = useState('17:00')
  const [savingShift, setSavingShift] = useState(false)

  const load = () => {
    Promise.all([
      getMyClockStatus(),
      getMySchedule(),
      getDashboardContext(),
      getShifts(startOfWeekISO(), endOfWeekISO()),
      getTimesheetSummary(14),
    ]).then(([cs, ms, ctx, sh, ts]) => {
      setClockStatus(cs)
      setMySchedule(ms)
      setContext(ctx)
      setShifts(sh)
      setTimesheet(ts)
      setLoading(false)
    })
  }

  useEffect(load, [])

  const handleClockToggle = async () => {
    setClocking(true)
    try {
      if (clockStatus) await clockOut()
      else await clockIn()
      load()
    } finally {
      setClocking(false)
    }
  }

  const handleCreateShift = async () => {
    if (!shiftUserId || !shiftDate) return
    setSavingShift(true)
    try {
      await createShift({
        userId: shiftUserId,
        role: shiftRole || undefined,
        startsAt: new Date(`${shiftDate}T${shiftStart}:00`).toISOString(),
        endsAt: new Date(`${shiftDate}T${shiftEnd}:00`).toISOString(),
      })
      setShowShiftForm(false)
      setShiftUserId('')
      setShiftRole('')
      setShiftDate('')
      load()
    } finally {
      setSavingShift(false)
    }
  }

  const elapsedMinutes = clockStatus ? Math.floor((Date.now() - new Date(clockStatus.clockIn).getTime()) / 60000) : 0

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-400 gap-2 text-sm">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading…
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div>
        <h1 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
          <ClockIcon className="w-6 h-6 text-amber-400" /> Schedule &amp; Time Clock
        </h1>
        <p className="text-xs text-slate-400 mt-1">Clock in/out, view your shifts, and (for managers) build the week's schedule.</p>
      </div>

      {/* Personal clock */}
      <Card className="p-6 bg-slate-900/90 border-slate-800 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-slate-400">Your status</p>
          <p className="text-lg font-bold text-white mt-1">
            {clockStatus ? (
              <span className="text-emerald-400">Clocked in — {elapsedMinutes} min</span>
            ) : (
              <span className="text-slate-400">Clocked out</span>
            )}
          </p>
        </div>
        <Button
          onClick={handleClockToggle}
          disabled={clocking}
          className={`gap-2 font-bold text-xs ${
            clockStatus ? 'bg-red-500 hover:bg-red-400 text-white' : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
          }`}
        >
          {clocking ? <Loader2 className="w-4 h-4 animate-spin" /> : clockStatus ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          {clockStatus ? 'Clock Out' : 'Clock In'}
        </Button>
      </Card>

      {/* My upcoming shifts */}
      {mySchedule && mySchedule.upcomingShifts.length > 0 && (
        <Card className="p-5 bg-slate-900/80 border-slate-800 rounded-2xl space-y-2">
          <h3 className="font-serif font-bold text-sm text-white">Your Upcoming Shifts</h3>
          {mySchedule.upcomingShifts.map((s) => (
            <div key={s.id} className="flex items-center justify-between text-xs bg-slate-950 border border-slate-800 rounded-lg px-3 py-2">
              <span className="text-white">
                {new Date(s.startsAt).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                {' – '}
                {new Date(s.endsAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
              </span>
              {s.role && <span className="text-slate-500">{s.role}</span>}
            </div>
          ))}
        </Card>
      )}

      {/* Team schedule builder (owner/manager) */}
      {context?.staff && context.staff.length > 0 && (
        <Card className="p-6 bg-slate-900/90 border-slate-800 rounded-2xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif font-bold text-base text-white flex items-center gap-2">
              <Calendar className="w-4 h-4 text-amber-400" /> This Week's Team Schedule
            </h3>
            <Button size="sm" onClick={() => setShowShiftForm((s) => !s)} className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs gap-1.5">
              {showShiftForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              {showShiftForm ? 'Cancel' : 'Add Shift'}
            </Button>
          </div>

          {showShiftForm && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 p-4 bg-slate-950 border border-slate-800 rounded-xl">
              <div className="lg:col-span-2">
                <Label htmlFor="shiftUser">Staff member</Label>
                <select
                  id="shiftUser"
                  value={shiftUserId}
                  onChange={(e) => setShiftUserId(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-xs text-white outline-none focus:border-amber-500 h-9"
                >
                  <option value="">Select…</option>
                  {context.staff.map((s: any) => (
                    <option key={s.userId} value={s.userId}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="shiftDate">Date</Label>
                <Input id="shiftDate" type="date" value={shiftDate} onChange={(e) => setShiftDate(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="shiftStart">Start</Label>
                <Input id="shiftStart" type="time" value={shiftStart} onChange={(e) => setShiftStart(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="shiftEnd">End</Label>
                <Input id="shiftEnd" type="time" value={shiftEnd} onChange={(e) => setShiftEnd(e.target.value)} />
              </div>
              <div className="lg:col-span-5">
                <Button onClick={handleCreateShift} disabled={savingShift} size="sm" className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs">
                  {savingShift ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Save shift'}
                </Button>
              </div>
            </div>
          )}

          {shifts.length === 0 ? (
            <p className="text-xs text-slate-500">No shifts scheduled this week yet.</p>
          ) : (
            <div className="space-y-2">
              {shifts.map((s) => (
                <div key={s.id} className="flex items-center justify-between text-xs bg-slate-950 border border-slate-800 rounded-lg px-3 py-2">
                  <div>
                    <span className="text-white font-medium">{s.staffName}</span>
                    {s.role && <span className="text-slate-500 ml-2">{s.role}</span>}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-slate-400 font-mono">
                      {new Date(s.startsAt).toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' })} –{' '}
                      {new Date(s.endsAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
                    </span>
                    <button onClick={async () => { await deleteShift(s.id); load() }} className="text-slate-600 hover:text-red-400">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Timesheet summary */}
      {timesheet && timesheet.rows.length > 0 && (
        <Card className="p-6 bg-slate-900/90 border-slate-800 rounded-2xl space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-serif font-bold text-sm text-white flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-amber-400" /> Timesheet (last 14 days)
            </h3>
            <span className="text-xs font-mono text-slate-400">
              {timesheet.totalHours}h total{timesheet.totalCost !== null ? ` · $${timesheet.totalCost.toFixed(2)} labor cost` : ''}
            </span>
          </div>
          <div className="space-y-1.5">
            {timesheet.rows.map((r) => (
              <div key={r.userId} className="flex items-center justify-between text-xs bg-slate-950 border border-slate-800 rounded-lg px-3 py-2">
                <span className="text-white">{r.name}</span>
                <span className="font-mono text-slate-300">
                  {r.hours}h{r.estimatedCost !== null ? ` · $${r.estimatedCost.toFixed(2)}` : ' · no hourly rate set'}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  )
}
