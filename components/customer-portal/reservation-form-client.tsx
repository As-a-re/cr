'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { CalendarCheck, Loader2, CheckCircle2, User, Phone, Mail, Clock, Calendar, Sparkles, Utensils } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { createCustomerReservation } from '@/app/actions/customer-portal'

function todayISO() {
  return new Date().toISOString().slice(0, 10)
}

export function ReservationFormClient({
  restaurantId,
  restaurantName,
  slug,
  prefill,
  tableSummary,
}: {
  restaurantId: string
  restaurantName: string
  slug: string
  prefill?: { firstName: string; lastName: string; phone: string; email: string | null }
  tableSummary?: { total: number; available: number; occupied: number; reserved: number }
}) {
  const [firstName, setFirstName] = useState(prefill?.firstName || '')
  const [lastName, setLastName] = useState(prefill?.lastName || '')
  const [phone, setPhone] = useState(prefill?.phone || '')
  const [email, setEmail] = useState(prefill?.email || '')
  const [date, setDate] = useState(todayISO())
  const [time, setTime] = useState('19:00')
  const [partySize, setPartySize] = useState(2)
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [assignedTableNum, setAssignedTableNum] = useState<number | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      const res = await createCustomerReservation({
        restaurantId,
        firstName,
        lastName,
        phone,
        email: email || undefined,
        reservationDate: new Date(`${date}T${time}:00`).toISOString(),
        partySize,
        notes,
      })
      if (res.tableNumber) setAssignedTableNum(res.tableNumber)
      setSuccess(true)
    } catch (e: any) {
      setError(e.message || 'Could not create reservation')
    } finally {
      setSubmitting(false)
    }
  }

  if (tableSummary && tableSummary.total === 0) {
    return (
      <div className="mx-auto max-w-md my-8 overflow-hidden rounded-2xl border border-[#E3DACD] bg-white p-8 text-center shadow-md space-y-4">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-[#B85C3E]/10 text-[#B85C3E] border border-[#B85C3E]/20">
          <Utensils className="size-8" />
        </div>
        <h2 className="font-serif text-xl font-bold text-[#292421]">No Tables Available</h2>
        <p className="text-sm text-[#776F68] leading-relaxed">
          There are currently no dining tables configured for <span className="text-[#B85C3E] font-semibold">{restaurantName}</span>. Please contact the restaurant directly to inquire about seating.
        </p>
        <Link
          href={`/order/${slug}`}
          className="inline-block w-full rounded-xl bg-[#B85C3E] py-3 text-sm font-bold text-white hover:bg-[#9E4A2E] transition-all shadow-md"
        >
          Browse Online Menu & Order Pickup &rarr;
        </Link>
      </div>
    )
  }

  if (success) {
    return (
      <div className="mx-auto max-w-md my-8 relative overflow-hidden rounded-2xl border border-[#E3DACD] bg-white p-8 text-center shadow-md">
        <div className="absolute -top-16 -right-16 size-48 rounded-full bg-emerald-500/10 blur-2xl pointer-events-none" />
        <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="size-8 text-emerald-600" />
        </div>
        <span className="text-xs font-semibold text-emerald-700 uppercase tracking-widest bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
          Reservation Confirmed
        </span>
        <h2 className="mt-3 font-serif text-2xl font-bold text-[#292421]">You&apos;re Booked!</h2>
        <p className="mt-2 text-sm text-[#776F68] leading-relaxed">
          <span className="text-[#B85C3E] font-semibold">{restaurantName}</span> has reserved{' '}
          {assignedTableNum ? <span className="text-[#B85C3E] font-bold">Table #{assignedTableNum}</span> : 'a table'}{' '}
          for <span className="text-[#292421] font-bold">{partySize} guests</span> on{' '}
          <span className="text-[#292421] font-bold">
            {new Date(`${date}T${time}:00`).toLocaleString(undefined, {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
              hour: 'numeric',
              minute: '2-digit',
            })}
          </span>
          .
        </p>

        <div className="mt-8 flex flex-col gap-3">
          <Link
            href={`/account/${slug}`}
            className="w-full rounded-xl bg-[#B85C3E] py-3 text-sm font-bold text-white hover:bg-[#9E4A2E] shadow-md transition-all"
          >
            View Reservation in My Account
          </Link>
          <Link
            href={`/order/${slug}`}
            className="w-full rounded-xl border border-[#E3DACD] bg-white py-3 text-sm font-semibold text-[#292421] hover:bg-[#EFE9DF] transition-all"
          >
            Browse Menu & Order Food &rarr;
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-xl my-8">
      <div className="relative overflow-hidden rounded-2xl border border-[#E3DACD] bg-white p-6 sm:p-8 shadow-lg">
        <div className="absolute -top-20 -right-20 size-56 rounded-full bg-[#B85C3E]/10 blur-3xl pointer-events-none" />

        <div className="mb-6 flex items-center gap-3 border-b border-[#E3DACD] pb-5">
          <div className="flex size-12 items-center justify-center rounded-xl bg-[#2B211C] text-[#D9A441] font-bold shadow-md">
            <CalendarCheck className="size-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-[#B85C3E] uppercase tracking-widest">
              Table Reservation
            </span>
            <h2 className="font-serif text-2xl font-bold text-[#292421]">
              Reserve a Table at {restaurantName}
            </h2>
          </div>
        </div>

        {tableSummary && tableSummary.available === 0 && (
          <div className="mb-4 rounded-xl bg-[#D9A441]/10 border border-[#D9A441]/30 p-3.5 text-xs text-[#2B211C] flex items-start gap-2.5">
            <Sparkles className="size-4 text-[#B85C3E] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-[#B85C3E]">All Tables Currently Full or Reserved</p>
              <p className="text-[#776F68] mt-0.5">
                Our dining area is currently at maximum capacity. You can submit a request for a future time slot or contact the restaurant.
              </p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#776F68] mb-1">
                First name
              </label>
              <input
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
                placeholder="John"
                className="w-full rounded-xl border border-[#E3DACD] bg-white px-3.5 py-2.5 text-sm text-[#292421] placeholder-gray-400 focus:border-[#B85C3E] focus:outline-none focus:ring-1 focus:ring-[#B85C3E]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#776F68] mb-1">
                Last name
              </label>
              <input
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                required
                placeholder="Doe"
                className="w-full rounded-xl border border-[#E3DACD] bg-white px-3.5 py-2.5 text-sm text-[#292421] placeholder-gray-400 focus:border-[#B85C3E] focus:outline-none focus:ring-1 focus:ring-[#B85C3E]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#776F68] mb-1 flex items-center gap-1">
                <Phone className="size-3 text-[#B85C3E]" /> Phone number
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                placeholder="+1234567890"
                className="w-full rounded-xl border border-[#E3DACD] bg-white px-3.5 py-2.5 text-sm text-[#292421] placeholder-gray-400 focus:border-[#B85C3E] focus:outline-none focus:ring-1 focus:ring-[#B85C3E]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#776F68] mb-1 flex items-center gap-1">
                <Mail className="size-3 text-[#B85C3E]" /> Email (optional)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="john@example.com"
                className="w-full rounded-xl border border-[#E3DACD] bg-white px-3.5 py-2.5 text-sm text-[#292421] placeholder-gray-400 focus:border-[#B85C3E] focus:outline-none focus:ring-1 focus:ring-[#B85C3E]"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#776F68] mb-1 flex items-center gap-1">
                <Calendar className="size-3 text-[#B85C3E]" /> Date
              </label>
              <input
                type="date"
                value={date}
                min={todayISO()}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full rounded-xl border border-[#E3DACD] bg-white px-3 py-2 text-sm text-[#292421] focus:border-[#B85C3E] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#776F68] mb-1 flex items-center gap-1">
                <Clock className="size-3 text-[#B85C3E]" /> Time
              </label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                required
                className="w-full rounded-xl border border-[#E3DACD] bg-white px-3 py-2 text-sm text-[#292421] focus:border-[#B85C3E] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#776F68] mb-1 flex items-center gap-1">
                <User className="size-3 text-[#B85C3E]" /> Guests
              </label>
              <input
                type="number"
                min={1}
                max={20}
                value={partySize}
                onChange={(e) => setPartySize(Number(e.target.value))}
                required
                className="w-full rounded-xl border border-[#E3DACD] bg-white px-3 py-2 text-sm text-[#292421] focus:border-[#B85C3E] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#776F68] mb-1">
              Special Requests or Dietary Notes (optional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Anniversary, booth seating, allergies..."
              className="w-full rounded-xl border border-[#E3DACD] bg-white p-3 text-sm text-[#292421] placeholder-gray-400 focus:border-[#B85C3E] focus:outline-none min-h-[80px]"
            />
          </div>

          {error && (
            <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 p-3 rounded-xl">
              {error}
            </p>
          )}

          <Button
            type="submit"
            className="w-full bg-[#B85C3E] text-white font-bold hover:bg-[#9E4A2E] py-3 text-base shadow-md"
            disabled={submitting}
          >
            {submitting ? <Loader2 className="size-5 animate-spin mr-2" /> : null}
            Confirm Table Reservation
          </Button>
        </form>
      </div>
    </div>
  )
}
