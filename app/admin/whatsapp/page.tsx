'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  MessageSquare,
  Search,
  User,
  Send,
  Bot,
  UserCheck,
  CheckCircle2,
  Clock,
  Settings,
  X,
  Phone,
  Calendar,
  ShoppingBag,
  Award,
  Sparkles,
  Loader2,
  Zap,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  getWhatsAppConversations,
  getWhatsAppConversationMessages,
  sendManualWhatsAppReply,
  toggleHumanTakeover,
  closeWhatsAppConversation,
  getWhatsAppAnalytics,
} from '@/app/actions/whatsapp'

export default function WhatsAppInboxPage() {
  const [conversations, setConversations] = useState<any[]>([])
  const [activeConvId, setActiveConvId] = useState<string | null>(null)
  const [activeConv, setActiveConv] = useState<any>(null)
  const [messages, setMessages] = useState<any[]>([])
  const [customerStats, setCustomerStats] = useState<any>(null)

  const [loadingList, setLoadingList] = useState(true)
  const [loadingChat, setLoadingChat] = useState(false)
  const [sendingReply, setSendingReply] = useState(false)

  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [replyText, setReplyText] = useState('')
  const [analytics, setAnalytics] = useState<any>(null)

  useEffect(() => {
    loadConversations()
    loadAnalytics()
  }, [statusFilter])

  async function loadAnalytics() {
    const data = await getWhatsAppAnalytics()
    setAnalytics(data)
  }

  async function loadConversations() {
    setLoadingList(true)
    try {
      const convs = await getWhatsAppConversations(statusFilter)
      setConversations(convs)
      if (convs.length > 0 && !activeConvId) {
        selectConversation(convs[0].id)
      }
    } finally {
      setLoadingList(false)
    }
  }

  async function selectConversation(convId: string) {
    setActiveConvId(convId)
    setLoadingChat(true)
    try {
      const data = await getWhatsAppConversationMessages(convId)
      setActiveConv(data.conversation)
      setMessages(data.messages)
      setCustomerStats(data.customerStats)
    } finally {
      setLoadingChat(false)
    }
  }

  async function handleSendReply(e: React.FormEvent) {
    e.preventDefault()
    if (!activeConvId || !replyText.trim()) return

    setSendingReply(true)
    try {
      await sendManualWhatsAppReply(activeConvId, replyText)
      setReplyText('')
      await selectConversation(activeConvId)
      await loadConversations()
    } finally {
      setSendingReply(false)
    }
  }

  async function handleToggleTakeover(humanRequired: boolean) {
    if (!activeConvId) return
    await toggleHumanTakeover(activeConvId, humanRequired)
    await selectConversation(activeConvId)
    await loadConversations()
  }

  async function handleCloseChat() {
    if (!activeConvId) return
    await closeWhatsAppConversation(activeConvId)
    await selectConversation(activeConvId)
    await loadConversations()
  }

  const filteredConversations = conversations.filter((c) => {
    const custName = `${c.customer?.firstName || ''} ${c.customer?.lastName || ''}`.toLowerCase()
    const phone = (c.customer?.phone || '').toLowerCase()
    const q = searchQuery.toLowerCase().trim()
    return custName.includes(q) || phone.includes(q)
  })

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-200 pb-12">
      {/* Top Bar / Analytics Snapshot */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-[#E3DACD] shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#25D366] text-white flex items-center justify-center font-bold shadow-md shadow-[#25D366]/20">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-serif font-bold text-xl text-[#292421]">WhatsApp CRM Inbox</h1>
            <p className="text-xs text-[#776F68]">Live Multi-Tenant Customer Conversations & AI Concierge</p>
          </div>
        </div>

        {/* Metrics Row */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="bg-[#F7F3ED] px-3.5 py-1.5 rounded-xl border border-[#E3DACD] text-center">
            <span className="text-[10px] uppercase font-mono text-[#776F68] block">Total Messages</span>
            <span className="text-xs font-bold font-mono text-[#292421]">{analytics?.totalMessages ?? 0}</span>
          </div>

          <div className="bg-[#F7F3ED] px-3.5 py-1.5 rounded-xl border border-[#E3DACD] text-center">
            <span className="text-[10px] uppercase font-mono text-[#776F68] block">Conversations</span>
            <span className="text-xs font-bold font-mono text-[#292421]">{analytics?.totalConversations ?? 0}</span>
          </div>

          <div className="bg-[#F7F3ED] px-3.5 py-1.5 rounded-xl border border-[#E3DACD] text-center">
            <span className="text-[10px] uppercase font-mono text-[#776F68] block">Human Takeovers</span>
            <span className="text-xs font-bold font-mono text-[#D9A441]">{analytics?.humanTakeovers ?? 0}</span>
          </div>

          <Link href="/admin/integrations/whatsapp">
            <Button variant="outline" className="border-[#E3DACD] text-[#776F68] hover:text-[#292421] text-xs font-bold py-2 px-3 rounded-xl flex items-center gap-1.5">
              <Settings className="w-3.5 h-3.5" /> Settings
            </Button>
          </Link>
        </div>
      </div>

      {/* Main Inbox Layout Grid (3 Columns: List + Chat + Profile) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-[calc(100vh-14rem)] min-h-[580px]">
        {/* Left Column: Conversations List (4 cols) */}
        <Card className="lg:col-span-4 bg-white border-[#E3DACD] rounded-2xl p-4 flex flex-col space-y-3 shadow-xs overflow-hidden">
          {/* Filters & Search */}
          <div className="space-y-2">
            <div className="flex items-center gap-1 bg-[#F7F3ED] p-1 rounded-xl border border-[#E3DACD] overflow-x-auto">
              {[
                { id: 'all', label: 'All' },
                { id: 'human_required', label: 'Human Req.' },
                { id: 'active', label: 'Active AI' },
                { id: 'closed', label: 'Closed' },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setStatusFilter(f.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                    statusFilter === f.id ? 'bg-[#B85C3E] text-white shadow-xs' : 'text-[#776F68] hover:text-[#292421]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#776F68] absolute left-3 top-2.5 pointer-events-none" />
              <input
                type="text"
                placeholder="Search guest or phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#F7F3ED] border border-[#E3DACD] rounded-xl pl-8 pr-3 py-1.5 text-xs text-[#292421] placeholder-[#776F68] outline-none focus:border-[#B85C3E]"
              />
            </div>
          </div>

          {/* List Items */}
          <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
            {loadingList ? (
              <div className="flex items-center justify-center py-12 text-[#776F68] gap-2 text-xs font-mono">
                <Loader2 className="w-4 h-4 animate-spin text-[#B85C3E]" /> Loading chats…
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="text-center py-12 text-[#776F68] space-y-2">
                <MessageSquare className="w-8 h-8 text-[#E3DACD] mx-auto" />
                <p className="text-xs">No WhatsApp conversations found.</p>
              </div>
            ) : (
              filteredConversations.map((c) => {
                const isSelected = c.id === activeConvId
                const lastMsg = c.messages?.[0]
                const custName = `${c.customer?.firstName || 'WhatsApp'} ${c.customer?.lastName || 'Guest'}`

                return (
                  <div
                    key={c.id}
                    onClick={() => selectConversation(c.id)}
                    className={`p-3 rounded-xl border cursor-pointer transition-all space-y-1.5 ${
                      isSelected
                        ? 'bg-[#F7F3ED] border-[#B85C3E] shadow-xs'
                        : 'bg-white border-[#E3DACD] hover:border-[#B85C3E]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-[#292421] truncate max-w-[140px]">{custName}</span>
                      <span className="text-[10px] font-mono text-[#776F68]">
                        {c.lastMessageAt ? new Date(c.lastMessageAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] text-[#776F68] truncate flex-1">
                        {lastMsg ? lastMsg.content : 'No messages yet'}
                      </p>

                      {c.status === 'human_required' ? (
                        <span className="text-[9px] font-bold font-mono px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-300">
                          Human Req
                        </span>
                      ) : c.status === 'active' ? (
                        <span className="text-[9px] font-bold font-mono px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300">
                          AI Active
                        </span>
                      ) : (
                        <span className="text-[9px] font-bold font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-300">
                          Closed
                        </span>
                      )}
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </Card>

        {/* Center Column: Live Chat Canvas (5 cols) */}
        <Card className="lg:col-span-5 bg-white border-[#E3DACD] rounded-2xl p-4 flex flex-col justify-between shadow-xs overflow-hidden">
          {!activeConv ? (
            <div className="flex-1 flex items-center justify-center text-[#776F68] text-xs font-mono">
              Select a conversation to view chat stream
            </div>
          ) : (
            <>
              {/* Chat Header */}
              <div className="flex items-center justify-between pb-3 border-b border-[#E3DACD]">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-[#B85C3E] text-white flex items-center justify-center font-bold text-xs">
                    {activeConv.customer?.firstName?.[0] || 'G'}
                  </div>
                  <div>
                    <h3 className="font-bold text-xs text-[#292421]">
                      {activeConv.customer?.firstName} {activeConv.customer?.lastName}
                    </h3>
                    <p className="text-[10px] font-mono text-[#776F68]">{activeConv.customer?.phone}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {activeConv.status === 'human_required' ? (
                    <Button
                      size="sm"
                      onClick={() => handleToggleTakeover(false)}
                      className="bg-[#3F7D5A] text-white hover:bg-[#34694B] text-[11px] h-7 font-bold py-0.5 px-2.5 rounded-lg flex items-center gap-1"
                    >
                      <Bot className="w-3 h-3" /> Return to AI
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      onClick={() => handleToggleTakeover(true)}
                      className="bg-[#D9A441] text-[#2B211C] hover:bg-[#C49136] text-[11px] h-7 font-bold py-0.5 px-2.5 rounded-lg flex items-center gap-1"
                    >
                      <UserCheck className="w-3 h-3" /> Staff Take Over
                    </Button>
                  )}

                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={handleCloseChat}
                    className="h-7 w-7 text-[#776F68] hover:text-[#292421]"
                    title="Close Conversation"
                  >
                    <X className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>

              {/* Chat Message Stream */}
              <div className="flex-1 overflow-y-auto py-3 space-y-3 pr-1 custom-scrollbar">
                {loadingChat ? (
                  <div className="flex items-center justify-center py-12 text-[#776F68] gap-2 text-xs font-mono">
                    <Loader2 className="w-4 h-4 animate-spin text-[#B85C3E]" /> Loading history…
                  </div>
                ) : messages.length === 0 ? (
                  <div className="text-center py-12 text-[#776F68] text-xs">
                    No message history yet.
                  </div>
                ) : (
                  messages.map((m) => {
                    const isInbound = m.direction === 'inbound'
                    return (
                      <div
                        key={m.id}
                        className={`flex flex-col ${isInbound ? 'items-start' : 'items-end'}`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl p-3 text-xs leading-relaxed shadow-2xs ${
                            isInbound
                              ? 'bg-[#F7F3ED] text-[#292421] border border-[#E3DACD] rounded-tl-none'
                              : 'bg-[#B85C3E] text-white rounded-tr-none'
                          }`}
                        >
                          <p className="whitespace-pre-wrap">{m.content}</p>
                          <div
                            className={`mt-1 flex items-center justify-end gap-1 text-[9px] font-mono ${
                              isInbound ? 'text-[#776F68]' : 'text-white/80'
                            }`}
                          >
                            <span>
                              {new Date(m.createdAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                            {!isInbound && <CheckCircle2 className="w-3 h-3" />}
                          </div>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>

              {/* Message Composer */}
              <form onSubmit={handleSendReply} className="pt-3 border-t border-[#E3DACD] space-y-2">
                <div className="flex gap-2">
                  <textarea
                    rows={2}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Type manual WhatsApp reply..."
                    className="flex-1 bg-[#F7F3ED] border border-[#E3DACD] rounded-xl p-2.5 text-xs text-[#292421] placeholder-[#776F68] outline-none focus:border-[#B85C3E] resize-none"
                  />
                  <Button
                    type="submit"
                    disabled={sendingReply || !replyText.trim()}
                    className="bg-[#B85C3E] text-white font-bold hover:bg-[#9E4A2E] text-xs h-auto px-4 rounded-xl flex items-center gap-1.5 self-end py-2.5 shadow-xs"
                  >
                    {sendingReply ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  </Button>
                </div>
              </form>
            </>
          )}
        </Card>

        {/* Right Column: Customer Profile Card & Quick Actions (3 cols) */}
        <Card className="lg:col-span-3 bg-white border-[#E3DACD] rounded-2xl p-4 flex flex-col justify-between shadow-xs space-y-4">
          {!activeConv?.customer ? (
            <div className="text-center py-12 text-[#776F68] text-xs font-mono">
              Select guest conversation
            </div>
          ) : (
            <>
              <div className="space-y-4">
                <div className="text-center border-b border-[#E3DACD] pb-3 space-y-1">
                  <div className="w-12 h-12 rounded-full bg-[#B85C3E] text-white flex items-center justify-center font-bold text-base mx-auto">
                    {activeConv.customer?.firstName?.[0]}
                  </div>
                  <h3 className="font-serif font-bold text-sm text-[#292421] mt-2">
                    {activeConv.customer?.firstName} {activeConv.customer?.lastName}
                  </h3>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#D9A441]/15 text-[#2B211C] border border-[#D9A441]/30 inline-block">
                    VIP Guest
                  </span>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between text-[#776F68]">
                    <span className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5" /> Phone:</span>
                    <span className="font-mono text-[#292421] font-semibold">{activeConv.customer?.phone}</span>
                  </div>

                  <div className="flex items-center justify-between text-[#776F68]">
                    <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" /> Reservations:</span>
                    <span className="font-mono text-[#292421] font-semibold">{customerStats?.totalReservations ?? 0}</span>
                  </div>

                  <div className="flex items-center justify-between text-[#776F68]">
                    <span className="flex items-center gap-1.5"><ShoppingBag className="w-3.5 h-3.5" /> Orders:</span>
                    <span className="font-mono text-[#292421] font-semibold">{customerStats?.totalOrders ?? 0}</span>
                  </div>

                  <div className="flex items-center justify-between text-[#776F68]">
                    <span className="flex items-center gap-1.5"><Award className="w-3.5 h-3.5" /> Lifetime Spend:</span>
                    <span className="font-mono text-[#B85C3E] font-bold">${customerStats?.lifetimeSpend?.toFixed(2) ?? '0.00'}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-3 border-t border-[#E3DACD]">
                <Link href="/admin/reservations">
                  <Button variant="outline" className="w-full border-[#E3DACD] text-[#292421] hover:bg-[#F7F3ED] text-xs font-bold py-2 rounded-xl flex items-center justify-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#B85C3E]" /> Add CRM Booking
                  </Button>
                </Link>

                <Link href="/admin/loyalty">
                  <Button variant="outline" className="w-full border-[#E3DACD] text-[#292421] hover:bg-[#F7F3ED] text-xs font-bold py-2 rounded-xl flex items-center justify-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-[#D9A441]" /> Send Loyalty Reward
                  </Button>
                </Link>
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  )
}
