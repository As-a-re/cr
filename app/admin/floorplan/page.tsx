'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { Grid, ShoppingBag, Layers, UtensilsCrossed, Loader2, AlertCircle, Plus, Edit2, Trash2, Check, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getDashboardContext } from '@/app/actions/dashboard-context'
import { updateTableStatus, createTable, updateTable, deleteTable } from '@/app/actions/reservations'

type Context = Awaited<ReturnType<typeof getDashboardContext>>
type TableRow = Context['tables'][number]

export default function FloorPlanPage() {
  const [context, setContext] = useState<Context | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedSection, setSelectedSection] = useState<string>('All')
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null)

  // Table add/edit modal states
  const [showAddModal, setShowAddModal] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [newTableNum, setNewTableNum] = useState<number>(1)
  const [newCapacity, setNewCapacity] = useState<number>(4)
  const [newSection, setNewSection] = useState<string>('Main Dining')
  const [savingTable, setSavingTable] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const load = () => getDashboardContext().then(setContext)

  useEffect(() => {
    load().finally(() => setLoading(false))
  }, [])

  const tables = context?.tables ?? []
  const orders = context?.orders ?? []
  const sections = ['All', ...Array.from(new Set(tables.map((t) => t.section).filter(Boolean) as string[]))]

  const filteredTables = selectedSection === 'All' ? tables : tables.filter((t) => t.section === selectedSection)
  const selectedTable = tables.find((t) => t.id === selectedTableId) || null
  const activeOrder = selectedTable
    ? orders.find((o) => o.tableId === selectedTable.id && o.status !== 'completed' && o.status !== 'cancelled')
    : null

  const handleStatusChange = async (status: string) => {
    if (!selectedTable) return
    await updateTableStatus(selectedTable.id, status)
    load()
  }

  const handleSaveNewTable = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingTable(true)
    setActionError(null)
    try {
      if (isEditing && selectedTable) {
        await updateTable(selectedTable.id, {
          tableNumber: newTableNum,
          capacity: newCapacity,
          section: newSection,
        })
      } else {
        const newId = await createTable({
          tableNumber: newTableNum,
          capacity: newCapacity,
          section: newSection,
        })
        setSelectedTableId(newId)
      }
      setShowAddModal(false)
      setIsEditing(false)
      await load()
    } catch (err: any) {
      setActionError(err.message || 'Failed to save table')
    } finally {
      setSavingTable(false)
    }
  }

  const handleDeleteTable = async (tableId: string) => {
    if (!confirm('Are you sure you want to remove this table from the floor plan?')) return
    try {
      await deleteTable(tableId)
      if (selectedTableId === tableId) setSelectedTableId(null)
      await load()
    } catch (err: any) {
      alert(err.message || 'Failed to delete table')
    }
  }

  const openAddModal = () => {
    setIsEditing(false)
    const nextNum = tables.length ? Math.max(...tables.map((t) => t.tableNumber)) + 1 : 1
    setNewTableNum(nextNum)
    setNewCapacity(4)
    setNewSection(selectedSection !== 'All' ? selectedSection : 'Main Dining')
    setActionError(null)
    setShowAddModal(true)
  }

  const openEditModal = () => {
    if (!selectedTable) return
    setIsEditing(true)
    setNewTableNum(selectedTable.tableNumber)
    setNewCapacity(selectedTable.capacity)
    setNewSection(selectedTable.section || 'Main Dining')
    setActionError(null)
    setShowAddModal(true)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-400 gap-2 text-sm">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading floor plan…
      </div>
    )
  }

  if (!context?.restaurant) {
    return (
      <Card className="p-10 text-center bg-slate-900/80 border-slate-800/80 rounded-2xl space-y-3">
        <AlertCircle className="w-8 h-8 text-amber-400 mx-auto" />
        <p className="text-sm text-white">You need a restaurant set up before managing the floor.</p>
        <Link href="/onboarding/setup">
          <Button className="bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 text-xs">Set Up Restaurant</Button>
        </Link>
      </Card>
    )
  }

  if (tables.length === 0) {
    return (
      <Card className="p-10 text-center bg-slate-900/80 border-slate-800/80 rounded-2xl space-y-4 max-w-md mx-auto">
        <Grid className="w-10 h-10 text-amber-400 mx-auto" />
        <div>
          <h2 className="text-lg font-bold text-white">No Tables on Floor Plan</h2>
          <p className="text-xs text-slate-400 mt-1">Add your first dining table to start managing seats and POS orders.</p>
        </div>
        <Button onClick={openAddModal} className="bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 text-xs gap-1.5 mx-auto">
          <Plus className="w-4 h-4" /> Add Table Now
        </Button>

        {showAddModal && renderTableModal()}
      </Card>
    )
  }

  function renderTableModal() {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
        <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl relative animate-in zoom-in-95 duration-150">
          <button
            onClick={() => setShowAddModal(false)}
            className="absolute top-4 right-4 text-slate-400 hover:text-white p-1"
          >
            <X className="w-5 h-5" />
          </button>

          <h2 className="text-lg font-serif font-bold text-white flex items-center gap-2 mb-1">
            <Grid className="w-5 h-5 text-amber-400" />
            {isEditing ? `Edit Table #${selectedTable?.tableNumber}` : 'Add New Table'}
          </h2>
          <p className="text-xs text-slate-400 mb-6">
            Configure seating capacity and floorplan section for your restaurant.
          </p>

          <form onSubmit={handleSaveNewTable} className="space-y-4">
            <div>
              <Label className="text-xs font-semibold text-slate-300">Table Number</Label>
              <Input
                type="number"
                min="1"
                required
                value={newTableNum}
                onChange={(e) => setNewTableNum(parseInt(e.target.value) || 1)}
                className="bg-slate-950 border-slate-700 text-white mt-1"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold text-slate-300">Capacity (Seats / Diners)</Label>
              <Input
                type="number"
                min="1"
                required
                value={newCapacity}
                onChange={(e) => setNewCapacity(parseInt(e.target.value) || 2)}
                className="bg-slate-950 border-slate-700 text-white mt-1"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold text-slate-300">Section Name</Label>
              <Input
                type="text"
                required
                value={newSection}
                onChange={(e) => setNewSection(e.target.value)}
                placeholder="e.g. Main Dining, Patio, Bar, VIP Room"
                className="bg-slate-950 border-slate-700 text-white mt-1"
              />
            </div>

            {actionError && (
              <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 p-2.5 rounded-lg">
                {actionError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowAddModal(false)}
                className="border-slate-700 text-slate-300 text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={savingTable}
                className="bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 text-xs"
              >
                {savingTable ? <Loader2 className="w-4 h-4 animate-spin mr-1.5" /> : <Check className="w-4 h-4 mr-1.5" />}
                {isEditing ? 'Save Changes' : 'Create Table'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
            <Grid className="w-6 h-6 text-amber-400" /> Floor Plan & Table Management
          </h1>
          <p className="text-xs text-slate-400 mt-1">Live seating status and table layout manager synced with database.</p>
        </div>

        <div className="flex items-center gap-3">
          <Button onClick={openAddModal} className="bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 text-xs gap-1.5 shadow-md">
            <Plus className="w-4 h-4" /> Add Table
          </Button>

          <div className="flex items-center gap-1.5 bg-slate-900 p-1.5 rounded-xl border border-slate-800 overflow-x-auto">
            {sections.map((sec) => (
              <button
                key={sec}
                onClick={() => setSelectedSection(sec)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  selectedSection === sec ? 'bg-amber-500 text-slate-950 font-bold shadow' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {sec}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Seating Stats Summary Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center justify-between">
          <div>
            <p className="text-xs text-emerald-400 uppercase font-semibold">Available</p>
            <p className="text-xl font-bold font-mono text-white">{tables.filter((t) => t.status === 'available').length}</p>
          </div>
          <span className="w-3 h-3 rounded-full bg-emerald-500 ring-4 ring-emerald-500/20" />
        </div>
        <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-center justify-between">
          <div>
            <p className="text-xs text-amber-400 uppercase font-semibold">Seated / Occupied</p>
            <p className="text-xl font-bold font-mono text-white">{tables.filter((t) => t.status === 'occupied').length}</p>
          </div>
          <span className="w-3 h-3 rounded-full bg-amber-500 ring-4 ring-amber-500/20" />
        </div>
        <div className="p-3 bg-blue-500/10 border border-blue-500/30 rounded-xl flex items-center justify-between">
          <div>
            <p className="text-xs text-blue-400 uppercase font-semibold">Reserved</p>
            <p className="text-xl font-bold font-mono text-white">{tables.filter((t) => t.status === 'reserved').length}</p>
          </div>
          <span className="w-3 h-3 rounded-full bg-blue-500 ring-4 ring-blue-500/20" />
        </div>
        <div className="p-3 bg-orange-500/10 border border-orange-500/30 rounded-xl flex items-center justify-between">
          <div>
            <p className="text-xs text-orange-400 uppercase font-semibold">Needs Cleaning</p>
            <p className="text-xl font-bold font-mono text-white">{tables.filter((t) => t.status === 'cleaning').length}</p>
          </div>
          <span className="w-3 h-3 rounded-full bg-orange-500 ring-4 ring-orange-500/20" />
        </div>
      </div>

      {/* Main Interactive Floor Canvas Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 p-6 bg-slate-900/80 border-slate-800/80 rounded-2xl relative min-h-[480px]">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-amber-400" /> Floor Seating Map ({selectedSection})
            </h3>
            <span className="text-xs text-slate-400 italic">Click any table to view or update</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {filteredTables.map((tbl) => {
              const isSelected = selectedTableId === tbl.id
              return (
                <button
                  key={tbl.id}
                  onClick={() => setSelectedTableId(tbl.id)}
                  className={`p-4 rounded-2xl border flex flex-col justify-between items-center h-36 transition-all relative group text-left ${
                    isSelected ? 'ring-2 ring-amber-400 ring-offset-2 ring-offset-slate-950 scale-105 shadow-xl' : ''
                  } ${
                    tbl.status === 'occupied'
                      ? 'bg-gradient-to-b from-amber-500/20 to-amber-950/40 border-amber-500/50 text-amber-200'
                      : tbl.status === 'reserved'
                        ? 'bg-gradient-to-b from-blue-500/20 to-blue-950/40 border-blue-500/50 text-blue-200'
                        : tbl.status === 'cleaning'
                          ? 'bg-gradient-to-b from-orange-500/20 to-orange-950/40 border-orange-500/50 text-orange-200'
                          : 'bg-slate-950/80 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="w-full flex justify-between items-center">
                    <span className="text-xs font-mono font-bold">#{tbl.tableNumber}</span>
                    <span className="text-xs font-mono uppercase bg-slate-950/60 px-1.5 py-0.5 rounded border border-slate-800">
                      {tbl.capacity} Seats
                    </span>
                  </div>

                  <div className="text-center space-y-1 my-auto">
                    <p className="font-serif font-bold text-sm text-white">{tbl.section || 'Main Dining'}</p>
                    <span
                      className={`text-xs font-mono font-bold px-2 py-0.5 rounded-full inline-block capitalize ${
                        tbl.status === 'occupied'
                          ? 'bg-amber-500 text-slate-950'
                          : tbl.status === 'reserved'
                            ? 'bg-blue-500 text-white'
                            : tbl.status === 'cleaning'
                              ? 'bg-orange-500 text-slate-950'
                              : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {tbl.status}
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        </Card>

        {/* Right Col: Selected Table Detail Drawer */}
        <div>
          {selectedTable ? (
            <Card className="p-6 bg-slate-900/90 border-amber-500/30 rounded-2xl space-y-6 animate-in slide-in-from-right-4 duration-200">
              <div className="flex justify-between items-start border-b border-slate-800 pb-4">
                <div>
                  <span className="text-xs font-mono text-amber-400 uppercase font-bold">{selectedTable.section || 'Main Dining'}</span>
                  <h3 className="font-serif font-bold text-2xl text-white">Table #{selectedTable.tableNumber}</h3>
                  <p className="text-xs text-slate-400">Capacity: {selectedTable.capacity} Diners</p>
                </div>
                <span
                  className={`text-xs font-mono font-bold px-3 py-1 rounded-full capitalize ${
                    selectedTable.status === 'occupied'
                      ? 'bg-amber-500 text-slate-950'
                      : selectedTable.status === 'reserved'
                        ? 'bg-blue-500 text-white'
                        : selectedTable.status === 'cleaning'
                          ? 'bg-orange-500 text-slate-950'
                          : 'bg-emerald-500 text-slate-950'
                  }`}
                >
                  {selectedTable.status}
                </span>
              </div>

              {selectedTable.status === 'available' && (
                <div className="space-y-3">
                  <p className="text-xs text-slate-400">Send this table straight to the POS to open a new check.</p>
                  <Link href={`/admin/pos?tableId=${selectedTable.id}`}>
                    <Button className="w-full bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 text-xs gap-2">
                      <ShoppingBag className="w-3.5 h-3.5" /> Seat & Open POS Ticket
                    </Button>
                  </Link>
                </div>
              )}

              {selectedTable.status === 'reserved' && (
                <div className="space-y-3">
                  <p className="text-xs text-slate-400">This table is being held for an upcoming reservation.</p>
                  <Button onClick={() => handleStatusChange('occupied')} className="w-full bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 text-xs">
                    Mark Occupied
                  </Button>
                </div>
              )}

              {selectedTable.status === 'occupied' && (
                <div className="space-y-4">
                  {activeOrder ? (
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold uppercase text-slate-400">Current Order (#{activeOrder.orderNumber})</h4>
                      <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-1.5 text-xs max-h-36 overflow-y-auto">
                        {activeOrder.items.map((i: any) => (
                          <div key={i.id} className="flex justify-between text-slate-300">
                            <span>
                              {i.quantity}x {i.menuItemName}
                            </span>
                            <span className="font-mono text-slate-400">${(parseFloat(i.price) * i.quantity).toFixed(2)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">No order opened for this table yet.</p>
                  )}

                  <div className="space-y-2 pt-2">
                    <Link href={`/admin/pos?tableId=${selectedTable.id}`}>
                      <Button className="w-full bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 text-xs gap-2">
                        <ShoppingBag className="w-3.5 h-3.5" /> Open Touch POS Ticket
                      </Button>
                    </Link>
                    <Button onClick={() => handleStatusChange('cleaning')} variant="outline" className="w-full border-slate-700 text-slate-200 text-xs">
                      Mark Table to Clean / Reset
                    </Button>
                  </div>
                </div>
              )}

              {selectedTable.status === 'cleaning' && (
                <div className="space-y-3 text-center py-4">
                  <p className="text-xs text-orange-400">Table needs bussing & sanitizing before seating next party.</p>
                  <Button onClick={() => handleStatusChange('available')} className="w-full bg-emerald-500 text-slate-950 font-bold hover:bg-emerald-400 text-xs">
                    Mark Clean & Available
                  </Button>
                </div>
              )}

              {/* Edit & Delete Actions */}
              <div className="pt-4 border-t border-slate-800 flex items-center justify-between gap-2">
                <Button
                  onClick={openEditModal}
                  variant="outline"
                  className="flex-1 border-slate-700 text-slate-300 hover:bg-slate-800 text-xs gap-1.5"
                >
                  <Edit2 className="w-3.5 h-3.5 text-amber-400" /> Edit Details
                </Button>
                <Button
                  onClick={() => handleDeleteTable(selectedTable.id)}
                  variant="outline"
                  className="border-rose-500/30 text-rose-400 hover:bg-rose-500/10 text-xs gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove
                </Button>
              </div>
            </Card>
          ) : (
            <Card className="p-8 bg-slate-900/60 border-slate-800/80 rounded-2xl text-center space-y-3">
              <UtensilsCrossed className="w-8 h-8 text-slate-600 mx-auto" />
              <h3 className="font-bold text-sm text-slate-300">No Table Selected</h3>
              <p className="text-xs text-slate-400">Select any table on the left layout to seat guests, edit details, manage orders, or update cleaning status.</p>
            </Card>
          )}
        </div>
      </div>

      {showAddModal && renderTableModal()}
    </div>
  )
}
