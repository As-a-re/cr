'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { connectWhatsAppAccount } from '@/app/actions/whatsapp'
import { MessageSquare, Sparkles, Loader2, CheckCircle2 } from 'lucide-react'

interface QuickConnectWhatsAppButtonProps {
  restaurantId: string
  restaurantName: string
  defaultPhone?: string
  isConnected: boolean
}

export function QuickConnectWhatsAppButton({
  restaurantId,
  restaurantName,
  defaultPhone,
  isConnected,
}: QuickConnectWhatsAppButtonProps) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [phone, setPhone] = useState(defaultPhone || '+233241234567')
  const [displayName, setDisplayName] = useState(restaurantName)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  if (isConnected) {
    return (
      <div className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-950/30 border border-emerald-500/20 text-xs">
        <div className="flex items-center gap-2 text-emerald-400 font-medium">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>WhatsApp Connected</span>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => router.push('/admin/whatsapp')}
          className="h-7 text-[11px] border-emerald-500/30 text-emerald-300 hover:bg-emerald-900/40"
        >
          Inbox & AI
        </Button>
      </div>
    )
  }

  async function handleConnect(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const res = await connectWhatsAppAccount({
        restaurantId,
        phoneNumber: phone.trim() || defaultPhone || '+233241234567',
        displayName: displayName.trim() || restaurantName,
      })

      if (res.success) {
        setOpen(false)
        router.refresh()
      } else {
        setError(res.error || 'Failed to connect WhatsApp')
      }
    } catch (err: any) {
      setError(err?.message || 'Error connecting WhatsApp')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-slate-300 text-xs font-medium">
            <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
            <span>WhatsApp AI Concierge</span>
          </div>
          <span className="text-[10px] font-mono text-slate-400 bg-slate-800 px-1.5 py-0.5 rounded">Not Connected</span>
        </div>
        <Button
          onClick={() => setOpen(true)}
          className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs h-8 rounded-lg shadow-sm flex items-center justify-center gap-1.5"
        >
          <Sparkles className="w-3.5 h-3.5" /> + Connect WhatsApp Now
        </Button>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl text-slate-100 animate-in zoom-in-95 duration-150">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-800">
              <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-serif font-bold text-base text-white">Connect WhatsApp Business</h3>
                <p className="text-xs text-slate-400">{restaurantName}</p>
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-red-950/80 border border-red-800/80 text-red-300 text-xs">
                {error}
              </div>
            )}

            <form onSubmit={handleConnect} className="space-y-4">
              <div>
                <Label className="text-slate-300 text-xs font-medium mb-1.5 block">WhatsApp Business Phone Number</Label>
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 (555) 234-5678"
                  required
                  className="bg-slate-950/80 border-slate-800 text-white text-sm"
                />
                <p className="text-[11px] text-slate-400 mt-1">Number guests will message for reservations & AI support.</p>
              </div>

              <div>
                <Label className="text-slate-300 text-xs font-medium mb-1.5 block">Display Business Name</Label>
                <Input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Luxe Bistro"
                  required
                  className="bg-slate-950/80 border-slate-800 text-white text-sm"
                />
              </div>

              <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-[11px] text-slate-400 space-y-1">
                <p className="font-semibold text-emerald-400 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> Instant Setup Ready
                </p>
                <p>Generates Meta WABA webhook verification tokens and connects AI Concierge directly to this restaurant location.</p>
              </div>

              <div className="flex gap-2 pt-2">
                <Button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs h-9 rounded-xl"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Confirm & Connect'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setOpen(false)}
                  className="border-slate-800 text-slate-300 hover:bg-slate-800 text-xs h-9 rounded-xl"
                >
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
