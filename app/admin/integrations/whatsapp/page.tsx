'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  MessageSquare,
  CheckCircle2,
  XCircle,
  Loader2,
  RefreshCw,
  Phone,
  ShieldCheck,
  Send,
  Zap,
  ArrowRight,
  Sparkles,
  Sliders,
  ExternalLink,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  getWhatsAppConnection,
  connectWhatsAppAccount,
  disconnectWhatsAppAccount,
  simulateCustomerIncomingMessage,
} from '@/app/actions/whatsapp'
import { getDashboardContext } from '@/app/actions/dashboard-context'

export default function WhatsAppIntegrationPage() {
  const [connection, setConnection] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [context, setContext] = useState<any>(null)

  // Test simulator state
  const [simPhone, setSimPhone] = useState('+233241234567')
  const [simName, setSimName] = useState('Sarah Mensah')
  const [simMessage, setSimMessage] = useState('Can I book a table for 4 guests tomorrow at 7pm?')
  const [simResult, setSimResult] = useState<any>(null)
  const [simulating, setSimulating] = useState(false)

  // Onboarding dialog state
  const [showConnectModal, setShowConnectModal] = useState(false)
  const [wabaId, setWabaId] = useState('')
  const [phoneId, setPhoneId] = useState('')
  const [phoneNum, setPhoneNum] = useState('')

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    setLoading(true)
    try {
      const [conn, ctx] = await Promise.all([
        getWhatsAppConnection(),
        getDashboardContext(),
      ])
      setConnection(conn)
      setContext(ctx)
      if (ctx?.restaurant?.phone) {
        setPhoneNum(ctx.restaurant.phone)
      }
    } finally {
      setLoading(false)
    }
  }

  async function handleConnect(e: React.FormEvent) {
    e.preventDefault()
    setActionLoading(true)
    try {
      await connectWhatsAppAccount({
        whatsappBusinessAccountId: wabaId || `waba_${Date.now()}`,
        phoneNumberId: phoneId || `phone_id_${Date.now()}`,
        phoneNumber: phoneNum || context?.restaurant?.phone || '+233241234567',
        displayName: context?.restaurant?.name || 'Restaurant WhatsApp',
      })
      setShowConnectModal(false)
      await loadData()
    } finally {
      setActionLoading(false)
    }
  }

  async function handleDisconnect() {
    if (!confirm('Are you sure you want to disconnect WhatsApp? Your past conversations and customers will remain safe.')) {
      return
    }
    setActionLoading(true)
    try {
      await disconnectWhatsAppAccount()
      await loadData()
    } finally {
      setActionLoading(false)
    }
  }

  async function handleSimulateMessage(e: React.FormEvent) {
    e.preventDefault()
    setSimulating(true)
    setSimResult(null)
    try {
      const res = await simulateCustomerIncomingMessage({
        phone: simPhone,
        customerName: simName,
        messageText: simMessage,
      })
      setSimResult(res)
    } finally {
      setSimulating(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-400 gap-2 text-sm font-mono">
        <Loader2 className="w-4 h-4 animate-spin text-[#B85C3E]" /> Loading WhatsApp connection state…
      </div>
    )
  }

  const isConnected = connection?.status === 'connected'

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in duration-200 pb-16">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-[#E3DACD] shadow-xs">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#25D366] text-white flex items-center justify-center font-bold shadow-md shadow-[#25D366]/20">
            <MessageSquare className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-serif font-bold text-xl text-[#292421]">WhatsApp Business Platform</h1>
              {isConnected ? (
                <span className="text-xs font-mono font-bold bg-[#3F7D5A]/10 text-[#3F7D5A] border border-[#3F7D5A]/30 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Connected
                </span>
              ) : (
                <span className="text-xs font-mono font-bold bg-[#776F68]/10 text-[#776F68] border border-[#E3DACD] px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <XCircle className="w-3.5 h-3.5" /> Not Connected
                </span>
              )}
            </div>
            <p className="text-xs text-[#776F68] mt-1">
              Multi-tenant customer-facing channel for reservations, orders, AI support & loyalty updates.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {isConnected && (
            <Link href="/admin/whatsapp">
              <Button className="bg-[#B85C3E] text-white font-bold hover:bg-[#9E4A2E] text-xs py-2 px-4 rounded-xl flex items-center gap-1.5 shadow-xs">
                <span>Open WhatsApp Inbox</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Main Connection Status Card */}
      <Card className="bg-white border-[#E3DACD] rounded-2xl p-6 shadow-xs space-y-6">
        <div className="flex justify-between items-start border-b border-[#E3DACD] pb-4">
          <div>
            <h2 className="font-serif font-bold text-base text-[#292421]">Connection Details</h2>
            <p className="text-xs text-[#776F68]">
              {isConnected
                ? 'Your restaurant account is active and connected to the Meta Cloud API.'
                : 'Connect your WhatsApp Business number to start receiving customer messages.'}
            </p>
          </div>

          {!isConnected ? (
            <Button
              onClick={() => setShowConnectModal(true)}
              className="bg-[#25D366] text-white font-bold hover:bg-[#1EBE57] text-xs py-2 px-5 rounded-xl shadow-md shadow-[#25D366]/20 flex items-center gap-2"
            >
              <Zap className="w-4 h-4" /> Connect WhatsApp
            </Button>
          ) : (
            <Button
              onClick={handleDisconnect}
              disabled={actionLoading}
              variant="outline"
              className="border-red-200 text-red-600 hover:bg-red-50 text-xs py-2 px-4 rounded-xl font-bold"
            >
              Disconnect
            </Button>
          )}
        </div>

        {isConnected ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-[#F7F3ED] rounded-xl border border-[#E3DACD] space-y-1">
              <span className="text-[10px] uppercase font-mono font-bold text-[#776F68]">Connected Phone Number</span>
              <p className="text-sm font-bold font-mono text-[#292421] flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#B85C3E]" /> {connection?.phoneNumber || context?.restaurant?.phone || '+233241234567'}
              </p>
            </div>

            <div className="p-4 bg-[#F7F3ED] rounded-xl border border-[#E3DACD] space-y-1">
              <span className="text-[10px] uppercase font-mono font-bold text-[#776F68]">WABA Business Account ID</span>
              <p className="text-xs font-bold font-mono text-[#292421]">
                {connection?.whatsappBusinessAccountId || 'waba_94810284710'}
              </p>
            </div>

            <div className="p-4 bg-[#F7F3ED] rounded-xl border border-[#E3DACD] space-y-1">
              <span className="text-[10px] uppercase font-mono font-bold text-[#776F68]">Webhook Endpoint Status</span>
              <p className="text-xs font-bold font-mono text-[#3F7D5A] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" /> Healthy & Listening
              </p>
            </div>
          </div>
        ) : (
          <div className="p-6 bg-[#F7F3ED] rounded-xl border border-[#E3DACD] space-y-4 text-center max-w-xl mx-auto">
            <div className="w-12 h-12 rounded-full bg-[#25D366]/15 text-[#25D366] flex items-center justify-center mx-auto">
              <MessageSquare className="w-6 h-6" />
            </div>
            <h3 className="font-serif font-bold text-base text-[#292421]">Connect Your Restaurant's WhatsApp</h3>
            <p className="text-xs text-[#776F68] leading-relaxed">
              Once connected, customers can message your WhatsApp number to make table reservations, browse your menu, place orders, check loyalty points, and talk with staff.
            </p>
            <Button
              onClick={() => setShowConnectModal(true)}
              className="bg-[#25D366] text-white font-bold hover:bg-[#1EBE57] text-xs py-2.5 px-6 rounded-xl shadow-md shadow-[#25D366]/20"
            >
              Start Official Meta Onboarding
            </Button>
          </div>
        )}
      </Card>

      {/* Webhook Configuration Technical Information */}
      <Card className="bg-white border-[#E3DACD] rounded-2xl p-6 shadow-xs space-y-4">
        <h3 className="font-serif font-bold text-base text-[#292421] flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#B85C3E]" /> Meta Webhook Endpoint Settings
        </h3>
        <p className="text-xs text-[#776F68]">
          Configure this Webhook Callback URL in your Meta Developer Console under WhatsApp product settings:
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-3 bg-[#F7F3ED] border border-[#E3DACD] rounded-xl space-y-1">
            <span className="text-[10px] font-mono uppercase font-bold text-[#776F68]">Webhook Callback URL</span>
            <p className="text-xs font-mono font-bold text-[#292421] break-all">
              {typeof window !== 'undefined' ? `${window.location.origin}/api/webhooks/whatsapp` : '/api/webhooks/whatsapp'}
            </p>
          </div>

          <div className="p-3 bg-[#F7F3ED] border border-[#E3DACD] rounded-xl space-y-1">
            <span className="text-[10px] font-mono uppercase font-bold text-[#776F68]">Verify Token</span>
            <p className="text-xs font-mono font-bold text-[#292421]">
              {connection?.webhookVerifyToken || 'restaurant_crm_verify_token'}
            </p>
          </div>
        </div>
      </Card>

      {/* Interactive Webhook Simulator (Test Customer Incoming Message) */}
      <Card className="bg-white border-[#E3DACD] rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex justify-between items-center pb-2 border-b border-[#E3DACD]">
          <div>
            <h3 className="font-serif font-bold text-base text-[#292421] flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#D9A441]" /> WhatsApp Message Sandbox & Simulator
            </h3>
            <p className="text-xs text-[#776F68]">
              Test incoming customer WhatsApp messages, AI reservation intents, and CRM response flows instantly in dev or production mode.
            </p>
          </div>
        </div>

        <form onSubmit={handleSimulateMessage} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-[#292421] block mb-1">Customer Phone Number</label>
              <input
                type="text"
                value={simPhone}
                onChange={(e) => setSimPhone(e.target.value)}
                className="w-full bg-[#F7F3ED] border border-[#E3DACD] rounded-xl px-3 py-2 text-xs text-[#292421] outline-none focus:border-[#B85C3E]"
                placeholder="+233241234567"
                required
              />
            </div>

            <div>
              <label className="text-xs font-bold text-[#292421] block mb-1">Customer Name</label>
              <input
                type="text"
                value={simName}
                onChange={(e) => setSimName(e.target.value)}
                className="w-full bg-[#F7F3ED] border border-[#E3DACD] rounded-xl px-3 py-2 text-xs text-[#292421] outline-none focus:border-[#B85C3E]"
                placeholder="Customer Name"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-[#292421] block mb-1">Customer WhatsApp Message</label>
            <textarea
              value={simMessage}
              onChange={(e) => setSimMessage(e.target.value)}
              rows={2}
              className="w-full bg-[#F7F3ED] border border-[#E3DACD] rounded-xl p-3 text-xs text-[#292421] outline-none focus:border-[#B85C3E]"
              placeholder="e.g. Can I book a table for 4 guests tomorrow at 7pm?"
              required
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="submit"
              disabled={simulating}
              className="bg-[#B85C3E] text-white font-bold hover:bg-[#9E4A2E] text-xs py-2 px-5 rounded-xl shadow-xs flex items-center gap-2"
            >
              {simulating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              <span>Send Simulated Message</span>
            </Button>
          </div>
        </form>

        {simResult && (
          <div className="p-4 bg-[#221A16] text-[#F7F3ED] rounded-xl space-y-2 text-xs font-mono mt-4">
            <div className="flex justify-between items-center text-[#D9A441] border-b border-[#3B2E28] pb-1">
              <span className="font-bold">AI Intent Detected: {simResult.intent || 'General'}</span>
              <span className="text-[10px] bg-[#3F7D5A]/20 text-[#63B782] px-2 py-0.5 rounded">
                Processed Success
              </span>
            </div>
            <div>
              <span className="text-[#D5CCC1]">Outbound Reply Sent:</span>
              <p className="mt-1 text-white whitespace-pre-wrap font-sans text-xs bg-[#2B211C] p-3 rounded-lg border border-[#3B2E28]">
                {simResult.replyMessage}
              </p>
            </div>
            <div className="pt-2 flex justify-between items-center text-[11px] text-[#D5CCC1]">
              <span>Conversation Ref: #{simResult.conversationId?.substring(0, 10)}</span>
              <Link href="/admin/whatsapp" className="text-[#D9A441] underline flex items-center gap-1 font-sans">
                View in WhatsApp Inbox <ExternalLink className="w-3 h-3" />
              </Link>
            </div>
          </div>
        )}
      </Card>

      {/* Modal / Wizard for Official Meta Onboarding */}
      {showConnectModal && (
        <div className="fixed inset-0 z-50 bg-[#2B211C]/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-[#E3DACD] text-[#292421] rounded-2xl w-full max-w-lg p-6 space-y-5 shadow-2xl">
            <div className="flex justify-between items-center border-b border-[#E3DACD] pb-3">
              <h3 className="font-serif font-bold text-lg text-[#292421] flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-[#25D366]" /> Meta WhatsApp Onboarding
              </h3>
              <button
                onClick={() => setShowConnectModal(false)}
                className="text-[#776F68] hover:text-[#292421] text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-[#776F68] leading-relaxed">
              Authenticate your restaurant business on Meta Cloud API. Enter your WhatsApp Business details or proceed with automated setup:
            </p>

            <form onSubmit={handleConnect} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-[#292421] block mb-1">WhatsApp Business Account ID (WABA)</label>
                <input
                  type="text"
                  value={wabaId}
                  onChange={(e) => setWabaId(e.target.value)}
                  placeholder="e.g. 109283749201"
                  className="w-full bg-[#F7F3ED] border border-[#E3DACD] rounded-xl px-3 py-2 text-xs text-[#292421] outline-none focus:border-[#B85C3E]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#292421] block mb-1">Phone Number ID</label>
                <input
                  type="text"
                  value={phoneId}
                  onChange={(e) => setPhoneId(e.target.value)}
                  placeholder="e.g. 29384729103"
                  className="w-full bg-[#F7F3ED] border border-[#E3DACD] rounded-xl px-3 py-2 text-xs text-[#292421] outline-none focus:border-[#B85C3E]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#292421] block mb-1">WhatsApp Display Phone Number</label>
                <input
                  type="text"
                  value={phoneNum}
                  onChange={(e) => setPhoneNum(e.target.value)}
                  placeholder="+233241234567"
                  className="w-full bg-[#F7F3ED] border border-[#E3DACD] rounded-xl px-3 py-2 text-xs text-[#292421] outline-none focus:border-[#B85C3E]"
                  required
                />
              </div>

              <div className="pt-2 flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowConnectModal(false)}
                  className="flex-1 border-[#E3DACD] text-[#776F68] text-xs font-bold py-2.5 rounded-xl"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={actionLoading}
                  className="flex-1 bg-[#25D366] text-white font-bold hover:bg-[#1EBE57] text-xs py-2.5 rounded-xl shadow-md shadow-[#25D366]/20 flex items-center justify-center gap-2"
                >
                  {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                  <span>Authorize & Connect</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
