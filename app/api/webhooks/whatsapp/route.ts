import { NextRequest, NextResponse } from 'next/server'
import { processInboundWhatsAppMessage } from '@/lib/whatsapp/processor'

// GET: Meta Webhook Verification
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const mode = searchParams.get('hub.mode')
  const token = searchParams.get('hub.verify_token')
  const challenge = searchParams.get('hub.challenge')

  const expectedToken = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN || 'restaurant_crm_verify_token'

  if (mode === 'subscribe' && token === expectedToken) {
    console.log('[WhatsApp Webhook] Verification successful')
    return new Response(challenge, { status: 200 })
  }

  return NextResponse.json({ error: 'Forbidden verification token mismatch' }, { status: 403 })
}

// POST: Handle Incoming WhatsApp Events
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()

    if (body.object !== 'whatsapp_business_account') {
      return NextResponse.json({ status: 'ignored' }, { status: 200 })
    }

    const entry = body.entry?.[0]
    const change = entry?.changes?.[0]?.value

    if (!change) {
      return NextResponse.json({ status: 'no_change_payload' }, { status: 200 })
    }

    const phoneNumberId = change.metadata?.phone_number_id || ''
    const contacts = change.contacts || []
    const messages = change.messages || []

    if (messages.length === 0) {
      // Could be message status update (delivered/read)
      return NextResponse.json({ status: 'processed_status_update' }, { status: 200 })
    }

    for (const msg of messages) {
      const fromPhone = msg.from
      const messageId = msg.id
      const timestamp = msg.timestamp
      const contactName = contacts.find((c: any) => c.wa_id === fromPhone)?.profile?.name || 'WhatsApp Guest'

      let text: string | undefined = undefined
      let buttonPayload: string | undefined = undefined

      if (msg.type === 'text') {
        text = msg.text?.body
      } else if (msg.type === 'button') {
        buttonPayload = msg.button?.payload || msg.button?.text
      } else if (msg.type === 'interactive') {
        buttonPayload = msg.interactive?.button_reply?.title || msg.interactive?.list_reply?.title
      }

      await processInboundWhatsAppMessage({
        fromPhone,
        fromName: contactName,
        messageId,
        text,
        buttonPayload,
        phoneNumberId,
      })
    }

    return NextResponse.json({ status: 'success' }, { status: 200 })
  } catch (error: any) {
    console.error('[WhatsApp Webhook POST Error]:', error)
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 })
  }
}
