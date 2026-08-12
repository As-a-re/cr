export type WhatsappConnectionStatus =
  | 'not_connected'
  | 'connecting'
  | 'connected'
  | 'disconnected'
  | 'error'

export type ConversationStatus =
  | 'active'
  | 'waiting_for_customer'
  | 'human_required'
  | 'closed'

export type ConversationFlow =
  | 'general'
  | 'reservation'
  | 'order'
  | 'loyalty'

export type MessageDirection = 'inbound' | 'outbound'
export type MessageType = 'text' | 'interactive' | 'template' | 'image'
export type MessageStatus = 'queued' | 'sent' | 'delivered' | 'read' | 'failed'

export interface WhatsAppIncomingMessage {
  fromPhone: string
  fromName?: string
  messageId: string
  text?: string
  buttonPayload?: string
  timestamp: string
  phoneNumberId: string
}

export interface WhatsAppSendTextOptions {
  toPhone: string
  text: string
  restaurantId: string
  phoneNumberId?: string
  accessToken?: string
}

export interface WhatsAppSendInteractiveButtonsOptions {
  toPhone: string
  headerText?: string
  bodyText: string
  footerText?: string
  buttons: { id: string; title: string }[]
  restaurantId: string
  phoneNumberId?: string
  accessToken?: string
}

export interface WhatsAppSendTemplateOptions {
  toPhone: string
  templateName: string
  languageCode?: string
  bodyParameters?: string[]
  restaurantId: string
  phoneNumberId?: string
  accessToken?: string
}

export interface AIIntentResult {
  intent:
    | 'create_reservation'
    | 'check_availability'
    | 'cancel_reservation'
    | 'view_menu'
    | 'create_order'
    | 'loyalty_balance'
    | 'restaurant_info'
    | 'human_support'
    | 'greeting'
    | 'unknown'
  confidence: number
  partySize?: number
  date?: string
  time?: string
  specialRequests?: string
  replyMessage: string
  nextFlow?: ConversationFlow
  nextStep?: string
}
