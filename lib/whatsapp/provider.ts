import {
  WhatsAppSendTextOptions,
  WhatsAppSendInteractiveButtonsOptions,
  WhatsAppSendTemplateOptions,
} from './types'

export interface WhatsAppProvider {
  sendTextMessage(options: WhatsAppSendTextOptions): Promise<{ success: boolean; messageId: string; error?: string }>
  sendInteractiveButtons(options: WhatsAppSendInteractiveButtonsOptions): Promise<{ success: boolean; messageId: string; error?: string }>
  sendTemplateMessage(options: WhatsAppSendTemplateOptions): Promise<{ success: boolean; messageId: string; error?: string }>
}

export class RealWhatsAppProvider implements WhatsAppProvider {
  private apiVersion = 'v19.0'

  async sendTextMessage(options: WhatsAppSendTextOptions) {
    const phoneNumberId = options.phoneNumberId || process.env.WHATSAPP_PHONE_NUMBER_ID
    const accessToken = options.accessToken || process.env.WHATSAPP_ACCESS_TOKEN

    if (!phoneNumberId || !accessToken) {
      // Fallback to mock mode if credentials aren't set
      console.warn('[WhatsAppProvider] Meta API credentials missing, falling back to Mock provider')
      return new MockWhatsAppProvider().sendTextMessage(options)
    }

    try {
      const url = `https://graph.facebook.com/${this.apiVersion}/${phoneNumberId}/messages`
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: options.toPhone.replace('+', ''),
          type: 'text',
          text: { preview_url: false, body: options.text },
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        console.error('[WhatsAppProvider] API Error:', data)
        return { success: false, messageId: `err_${Date.now()}`, error: data.error?.message || 'Meta API call failed' }
      }

      const messageId = data.messages?.[0]?.id || `wamid_${Date.now()}`
      return { success: true, messageId }
    } catch (err: any) {
      console.error('[WhatsAppProvider] Network exception:', err)
      return { success: false, messageId: `err_${Date.now()}`, error: err.message || 'Network error' }
    }
  }

  async sendInteractiveButtons(options: WhatsAppSendInteractiveButtonsOptions) {
    const phoneNumberId = options.phoneNumberId || process.env.WHATSAPP_PHONE_NUMBER_ID
    const accessToken = options.accessToken || process.env.WHATSAPP_ACCESS_TOKEN

    if (!phoneNumberId || !accessToken) {
      return new MockWhatsAppProvider().sendInteractiveButtons(options)
    }

    try {
      const url = `https://graph.facebook.com/${this.apiVersion}/${phoneNumberId}/messages`
      const buttonsPayload = options.buttons.slice(0, 3).map((btn) => ({
        type: 'reply',
        reply: {
          id: btn.id,
          title: btn.title.slice(0, 20),
        },
      }))

      const res = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: options.toPhone.replace('+', ''),
          type: 'interactive',
          interactive: {
            type: 'button',
            header: options.headerText ? { type: 'text', text: options.headerText } : undefined,
            body: { text: options.bodyText },
            footer: options.footerText ? { text: options.footerText } : undefined,
            action: { buttons: buttonsPayload },
          },
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        console.error('[WhatsAppProvider] Interactive Error:', data)
        return { success: false, messageId: `err_${Date.now()}`, error: data.error?.message || 'Meta API call failed' }
      }

      return { success: true, messageId: data.messages?.[0]?.id || `wamid_${Date.now()}` }
    } catch (err: any) {
      return { success: false, messageId: `err_${Date.now()}`, error: err.message }
    }
  }

  async sendTemplateMessage(options: WhatsAppSendTemplateOptions) {
    const phoneNumberId = options.phoneNumberId || process.env.WHATSAPP_PHONE_NUMBER_ID
    const accessToken = options.accessToken || process.env.WHATSAPP_ACCESS_TOKEN

    if (!phoneNumberId || !accessToken) {
      return new MockWhatsAppProvider().sendTemplateMessage(options)
    }

    try {
      const url = `https://graph.facebook.com/${this.apiVersion}/${phoneNumberId}/messages`
      const parameters = (options.bodyParameters || []).map((p) => ({
        type: 'text',
        text: p,
      }))

      const res = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: options.toPhone.replace('+', ''),
          type: 'template',
          template: {
            name: options.templateName,
            language: { code: options.languageCode || 'en_US' },
            components: parameters.length > 0 ? [{ type: 'body', parameters }] : [],
          },
        }),
      })

      const data = await res.json()
      return { success: res.ok, messageId: data.messages?.[0]?.id || `wamid_${Date.now()}` }
    } catch (err: any) {
      return { success: false, messageId: `err_${Date.now()}`, error: err.message }
    }
  }
}

export class MockWhatsAppProvider implements WhatsAppProvider {
  async sendTextMessage(options: WhatsAppSendTextOptions) {
    console.log(`[MockWhatsAppProvider] Sent text to ${options.toPhone}: "${options.text}"`)
    return { success: true, messageId: `mock_wamid_${Date.now()}_${Math.random().toString(36).substring(7)}` }
  }

  async sendInteractiveButtons(options: WhatsAppSendInteractiveButtonsOptions) {
    console.log(`[MockWhatsAppProvider] Sent buttons to ${options.toPhone}: "${options.bodyText}" Buttons:`, options.buttons)
    return { success: true, messageId: `mock_wamid_${Date.now()}_${Math.random().toString(36).substring(7)}` }
  }

  async sendTemplateMessage(options: WhatsAppSendTemplateOptions) {
    console.log(`[MockWhatsAppProvider] Sent template ${options.templateName} to ${options.toPhone}`)
    return { success: true, messageId: `mock_wamid_${Date.now()}_${Math.random().toString(36).substring(7)}` }
  }
}

export function getWhatsAppProvider(): WhatsAppProvider {
  return new RealWhatsAppProvider()
}
