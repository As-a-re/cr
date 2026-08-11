'use client'

import React, { useEffect, useState } from 'react'
import { Percent, Plus, Loader2, X, Trash2, Tag } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getPromotions, createPromotion, togglePromotionActive, deletePromotion } from '@/app/actions/promotions'

type Promotion = Awaited<ReturnType<typeof getPromotions>>[number]

export default function PromotionsPage() {
  const [promotions, setPromotions] = useState<Promotion[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [code, setCode] = useState('')
  const [description, setDescription] = useState('')
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage')
  const [discountValue, setDiscountValue] = useState('10')
  const [minOrderAmount, setMinOrderAmount] = useState('0')
  const [usageLimit, setUsageLimit] = useState('')
  const [expiresAt, setExpiresAt] = useState('')

  const load = () => {
    setLoading(true)
    getPromotions()
      .then(setPromotions)
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  const handleCreate = async () => {
    setError(null)
    if (!code.trim() || !discountValue) return
    setSaving(true)
    try {
      await createPromotion({
        code: code.trim(),
        description: description.trim() || undefined,
        discountType,
        discountValue: Number(discountValue),
        minOrderAmount: minOrderAmount ? Number(minOrderAmount) : undefined,
        usageLimit: usageLimit ? Number(usageLimit) : undefined,
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : undefined,
      })
      setCode('')
      setDescription('')
      setDiscountValue('10')
      setMinOrderAmount('0')
      setUsageLimit('')
      setExpiresAt('')
      setShowForm(false)
      load()
    } catch (e: any) {
      setError(e.message || 'Could not create promo code')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
            <Percent className="w-6 h-6 text-amber-400" /> Promotions
          </h1>
          <p className="text-xs text-slate-400 mt-1">Discount codes guests can apply at online checkout.</p>
        </div>
        <Button
          onClick={() => setShowForm((s) => !s)}
          className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs gap-1.5"
        >
          {showForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          {showForm ? 'Cancel' : 'New Code'}
        </Button>
      </div>

      {showForm && (
        <Card className="p-5 bg-slate-900/90 border-slate-800 rounded-2xl space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <Label htmlFor="code">Code</Label>
              <Input id="code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="WELCOME10" className="font-mono uppercase" />
            </div>
            <div>
              <Label htmlFor="discountType">Type</Label>
              <select
                id="discountType"
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as 'percentage' | 'fixed')}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white outline-none focus:border-amber-500 h-9"
              >
                <option value="percentage">Percentage off</option>
                <option value="fixed">Fixed amount off</option>
              </select>
            </div>
            <div>
              <Label htmlFor="discountValue">{discountType === 'percentage' ? 'Percent off' : 'Amount off ($)'}</Label>
              <Input id="discountValue" type="number" min={1} value={discountValue} onChange={(e) => setDiscountValue(e.target.value)} />
            </div>
          </div>
          <div>
            <Label htmlFor="description">Description (optional)</Label>
            <Input id="description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="New customer welcome offer" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <Label htmlFor="minOrderAmount">Minimum order ($)</Label>
              <Input id="minOrderAmount" type="number" min={0} value={minOrderAmount} onChange={(e) => setMinOrderAmount(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="usageLimit">Usage limit (optional)</Label>
              <Input id="usageLimit" type="number" min={1} value={usageLimit} onChange={(e) => setUsageLimit(e.target.value)} placeholder="Unlimited" />
            </div>
            <div>
              <Label htmlFor="expiresAt">Expires (optional)</Label>
              <Input id="expiresAt" type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
            </div>
          </div>
          {error && <p className="text-xs text-red-400">{error}</p>}
          <Button onClick={handleCreate} disabled={saving} size="sm" className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs">
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Create code'}
          </Button>
        </Card>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-400 gap-2 text-sm">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading…
        </div>
      ) : promotions.length === 0 ? (
        <p className="text-sm text-slate-500">No promo codes yet.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {promotions.map((p) => (
            <Card key={p.id} className="p-4 bg-slate-900/90 border-slate-800 rounded-xl space-y-2">
              <div className="flex items-start justify-between">
                <div className="inline-flex items-center gap-2">
                  <Tag className="w-4 h-4 text-amber-400" />
                  <span className="font-mono font-bold text-white text-sm">{p.code}</span>
                </div>
                <button
                  onClick={async () => {
                    await deletePromotion(p.id)
                    load()
                  }}
                  className="text-slate-500 hover:text-red-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              {p.description && <p className="text-xs text-slate-400">{p.description}</p>}
              <div className="flex items-center justify-between text-xs">
                <span className="text-emerald-400 font-mono font-bold">
                  {p.discountType === 'percentage' ? `${p.discountValue}% off` : `$${p.discountValue.toFixed(2)} off`}
                </span>
                <span className="text-slate-500">
                  {p.usageCount} used{p.usageLimit ? ` / ${p.usageLimit}` : ''}
                </span>
              </div>
              <div className="flex items-center justify-between">
                {p.expiresAt && (
                  <span className="text-xs text-slate-500">Expires {new Date(p.expiresAt).toLocaleDateString()}</span>
                )}
                <button
                  onClick={async () => {
                    await togglePromotionActive(p.id, !p.isActive)
                    load()
                  }}
                  className={`ml-auto text-xs px-2 py-0.5 rounded-full font-medium ${
                    p.isActive ? 'bg-emerald-500/15 text-emerald-400' : 'bg-slate-800 text-slate-500'
                  }`}
                >
                  {p.isActive ? 'Active' : 'Paused'}
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
