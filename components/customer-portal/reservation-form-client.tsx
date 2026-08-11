'use client'

import { useState, type FormEvent } from 'react'
import { CalendarCheck, Loader2, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { createCustomerReservation } from '@/app/actions/customer-portal'

function todayISO() {
  return new Date().toISOString().slice(0, 10)
}

export function ReservationFormClient({
  restaurantId,
  restaurantName,
  prefill,
}: {
  restaurantId: string
  restaurantName: string
  prefill?: { firstName: string; lastName: string; phone: string; email: string | null }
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

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      await createCustomerReservation({
        restaurantId,
        firstName,
        lastName,
        phone,
        email: email || undefined,
        reservationDate: new Date(`${date}T${time}:00`).toISOString(),
        partySize,
        notes,
      })
      setSuccess(true)
    } catch (e: any) {
      setError(e.message || 'Could not create reservation')
    } finally {
      setSubmitting(false)
    }
  }

  if (success) {
    return (
      <Card className="mx-auto max-w-md p-6 text-center">
        <CheckCircle2 className="mx-auto size-10 text-primary" />
        <h2 className="mt-3 text-lg font-semibold text-foreground">You&apos;re booked!</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {restaurantName} will have a table ready for {partySize} on{' '}
          {new Date(`${date}T${time}:00`).toLocaleString(undefined, {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
          })}
          .
        </p>
      </Card>
    )
  }

  return (
    <Card className="mx-auto max-w-md p-6">
      <div className="mb-4 flex items-center gap-2">
        <CalendarCheck className="size-5 text-primary" />
        <h2 className="text-lg font-semibold text-foreground">Book a table at {restaurantName}</h2>
      </div>
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="firstName">First name</Label>
            <Input id="firstName" value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
          </div>
          <div>
            <Label htmlFor="lastName">Last name</Label>
            <Input id="lastName" value={lastName} onChange={(e) => setLastName(e.target.value)} required />
          </div>
        </div>
        <div>
          <Label htmlFor="phone">Phone</Label>
          <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} required />
        </div>
        <div>
          <Label htmlFor="email">Email (optional)</Label>
          <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <Label htmlFor="date">Date</Label>
            <Input id="date" type="date" value={date} min={todayISO()} onChange={(e) => setDate(e.target.value)} required />
          </div>
          <div>
            <Label htmlFor="time">Time</Label>
            <Input id="time" type="time" value={time} onChange={(e) => setTime(e.target.value)} required />
          </div>
          <div>
            <Label htmlFor="partySize">Party size</Label>
            <Input
              id="partySize"
              type="number"
              min={1}
              max={20}
              value={partySize}
              onChange={(e) => setPartySize(Number(e.target.value))}
              required
            />
          </div>
        </div>
        <div>
          <Label htmlFor="notes">Notes (optional)</Label>
          <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Allergies, occasion, seating preference..." />
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}

        <Button type="submit" className="w-full" disabled={submitting}>
          {submitting ? <Loader2 className="size-4 animate-spin" /> : null}
          Book table
        </Button>
      </form>
    </Card>
  )
}
