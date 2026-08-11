'use client'

import React, { useEffect, useState } from 'react'
import { Truck, Plus, Phone, Mail, Loader2, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { getSuppliers, addSupplier, deleteSupplier } from '@/app/actions/inventory'

type SupplierRow = Awaited<ReturnType<typeof getSuppliers>>[number]

export default function SupplierDirectoryPage() {
  const [suppliers, setSuppliers] = useState<SupplierRow[]>([])
  const [loading, setLoading] = useState(true)
  const [addModalOpen, setAddModalOpen] = useState(false)

  const [name, setName] = useState('')
  const [category, setCategory] = useState('')
  const [contactName, setContactName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)

  const load = () => getSuppliers().then(setSuppliers)

  useEffect(() => {
    load().finally(() => setLoading(false))
  }, [])

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    setSaving(true)
    await addSupplier({ name, category, contactName, phone, email, notes })
    setName('')
    setCategory('')
    setContactName('')
    setPhone('')
    setEmail('')
    setNotes('')
    setSaving(false)
    setAddModalOpen(false)
    load()
  }

  const handleDelete = async (id: string) => {
    setSuppliers((prev) => prev.filter((s) => s.id !== id))
    await deleteSupplier(id)
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
            <Truck className="w-6 h-6 text-amber-400" /> Supplier Directory
          </h1>
          <p className="text-xs text-slate-400 mt-1">Your real vendor contacts, saved to your database.</p>
        </div>

        <Button
          onClick={() => setAddModalOpen(true)}
          className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs gap-1.5 shadow-lg shadow-amber-500/20"
        >
          <Plus className="w-3.5 h-3.5" /> Add Supplier
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-400 gap-2 text-sm">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading suppliers…
        </div>
      ) : suppliers.length === 0 ? (
        <Card className="p-10 text-center bg-slate-900/80 border-slate-800/80 rounded-2xl">
          <p className="text-sm text-white">No suppliers added yet.</p>
          <p className="text-xs text-slate-400 mt-2">Add your vendors to keep contacts and notes in one place.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {suppliers.map((s) => (
            <Card key={s.id} className="p-5 bg-slate-900/90 border-slate-800 rounded-2xl space-y-4">
              <div className="flex justify-between items-start border-b border-slate-800 pb-3">
                <div>
                  <h3 className="font-serif font-bold text-base text-white">{s.name}</h3>
                  {s.category && <p className="text-xs text-amber-400 mt-0.5">{s.category}</p>}
                </div>
                <Button size="icon" variant="ghost" onClick={() => handleDelete(s.id)} className="text-slate-400 hover:text-red-400 w-7 h-7">
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>

              <div className="space-y-2 text-xs">
                {(s.contactName || s.phone) && (
                  <div className="flex items-center gap-2 text-slate-300">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span>
                      {s.contactName} {s.phone ? `(${s.phone})` : ''}
                    </span>
                  </div>
                )}
                {s.email && (
                  <div className="flex items-center gap-2 text-slate-300">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    <span>{s.email}</span>
                  </div>
                )}
                {s.notes && <p className="text-slate-400 italic pt-1">"{s.notes}"</p>}
              </div>
            </Card>
          ))}
        </div>
      )}

      {addModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="font-serif font-bold text-lg text-white">Add Supplier</h3>

            <form onSubmit={handleAdd} className="space-y-3">
              <div>
                <label className="text-xs text-slate-400 mb-1 block">Supplier Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 mb-1 block">Category</label>
                <input
                  type="text"
                  placeholder="Produce, Meats, Wine..."
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white outline-none focus:border-amber-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-400 mb-1 block">Contact Name</label>
                  <input
                    type="text"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400 mb-1 block">Phone</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white outline-none focus:border-amber-500"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs text-slate-400 mb-1 block">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 mb-1 block">Notes</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white outline-none focus:border-amber-500 resize-none"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <Button type="button" variant="ghost" onClick={() => setAddModalOpen(false)} className="flex-1 text-slate-400 text-xs">
                  Cancel
                </Button>
                <Button type="submit" disabled={saving} className="flex-1 bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 text-xs">
                  {saving ? 'Saving…' : 'Add Supplier'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
