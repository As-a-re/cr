'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { createReservation, updateReservation, getAvailableTables } from '@/app/actions/reservations'

interface ReservationFormProps {
  initialData?: {
    id: string
    customerId: string
    reservationDate: Date
    partySize: number
    tableId?: string
    notes?: string
    status: string
  }
  customers: Array<{
    id: string
    firstName: string
    lastName: string
    phone: string
  }>
  mode: 'create' | 'edit'
}

export function ReservationForm({
  initialData,
  customers,
  mode,
}: ReservationFormProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [availableTables, setAvailableTables] = useState<Array<{
    id: string
    tableNumber: number
    capacity: number
  }>>([])

  useEffect(() => {
    if (initialData) {
      loadAvailableTables(
        new Date(initialData.reservationDate),
        initialData.partySize
      )
    }
  }, [initialData])

  async function loadAvailableTables(date: Date, partySize: number) {
    try {
      const tables = await getAvailableTables(date, partySize)
      setAvailableTables(tables as any)
    } catch (err) {
      console.error('Error loading available tables:', err)
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const formData = new FormData(e.currentTarget)
    const reservationDate = new Date(`${formData.get('date')}T${formData.get('time')}`)
    const data = {
      customerId: formData.get('customerId') as string,
      reservationDate,
      partySize: parseInt(formData.get('partySize') as string),
      tableId: (formData.get('tableId') as string) || undefined,
      notes: (formData.get('notes') as string) || undefined,
    }

    try {
      if (mode === 'create') {
        await createReservation(data)
        router.push('/reservations')
      } else if (initialData) {
        await updateReservation(initialData.id, data)
        router.push(`/reservations/${initialData.id}`)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-md">
      {error && (
        <div className="p-3 bg-red-100 text-red-800 rounded text-sm">
          {error}
        </div>
      )}

      <div>
        <label htmlFor="customerId" className="block text-sm font-medium mb-1">
          Customer *
        </label>
        <select
          id="customerId"
          name="customerId"
          required
          defaultValue={initialData?.customerId || ''}
          onChange={(e) => {
            const date = (document.querySelector('[name="date"]') as HTMLInputElement)?.value
            const time = (document.querySelector('[name="time"]') as HTMLInputElement)?.value
            const partySize = parseInt((document.querySelector('[name="partySize"]') as HTMLInputElement)?.value || '1')
            if (date && time) {
              loadAvailableTables(new Date(`${date}T${time}`), partySize)
            }
          }}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-black focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Select a customer</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.firstName} {c.lastName} ({c.phone})
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="date" className="block text-sm font-medium mb-1">
            Date *
          </label>
          <input
            type="date"
            id="date"
            name="date"
            required
            defaultValue={
              initialData
                ? new Date(initialData.reservationDate)
                    .toISOString()
                    .split('T')[0]
                : ''
            }
            onChange={(e) => {
              const time = (document.querySelector('[name="time"]') as HTMLInputElement)?.value
              const partySize = parseInt((document.querySelector('[name="partySize"]') as HTMLInputElement)?.value || '1')
              if (e.target.value && time) {
                loadAvailableTables(new Date(`${e.target.value}T${time}`), partySize)
              }
            }}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-black focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label htmlFor="time" className="block text-sm font-medium mb-1">
            Time *
          </label>
          <input
            type="time"
            id="time"
            name="time"
            required
            defaultValue={
              initialData
                ? new Date(initialData.reservationDate)
                    .toISOString()
                    .split('T')[1]
                    .slice(0, 5)
                : ''
            }
            onChange={(e) => {
              const date = (document.querySelector('[name="date"]') as HTMLInputElement)?.value
              const partySize = parseInt((document.querySelector('[name="partySize"]') as HTMLInputElement)?.value || '1')
              if (date && e.target.value) {
                loadAvailableTables(new Date(`${date}T${e.target.value}`), partySize)
              }
            }}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-black focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      <div>
        <label htmlFor="partySize" className="block text-sm font-medium mb-1">
          Party Size *
        </label>
        <input
          type="number"
          id="partySize"
          name="partySize"
          min="1"
          required
          defaultValue={initialData?.partySize || '1'}
          onChange={(e) => {
            const date = (document.querySelector('[name="date"]') as HTMLInputElement)?.value
            const time = (document.querySelector('[name="time"]') as HTMLInputElement)?.value
            if (date && time) {
              loadAvailableTables(new Date(`${date}T${time}`), parseInt(e.target.value))
            }
          }}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-black focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div>
        <label htmlFor="tableId" className="block text-sm font-medium mb-1">
          Table (Optional)
        </label>
        <select
          id="tableId"
          name="tableId"
          defaultValue={initialData?.tableId || ''}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-black focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Auto-assign</option>
          {availableTables.map((table) => (
            <option key={table.id} value={table.id}>
              Table {table.tableNumber} (capacity: {table.capacity})
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="notes" className="block text-sm font-medium mb-1">
          Notes
        </label>
        <textarea
          id="notes"
          name="notes"
          defaultValue={initialData?.notes || ''}
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-black focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div className="flex gap-3 pt-4">
        <Button type="submit" disabled={loading}>
          {loading
            ? 'Saving...'
            : mode === 'create'
            ? 'Create Reservation'
            : 'Update Reservation'}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
