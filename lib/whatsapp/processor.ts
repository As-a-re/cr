import { db } from '@/lib/db'
import {
  whatsappConnections,
  whatsappContacts,
  whatsappConversations,
  whatsappMessages,
  customers,
  restaurants,
  menuItems,
  reservations,
  restaurantTables,
} from '@/lib/db/schema'
import { eq, and, desc } from 'drizzle-orm'
import { nanoid } from 'nanoid'
import { normalizePhoneNumber } from './phone-utils'
import { getWhatsAppProvider } from './provider'
import { detectWhatsAppIntent, RestaurantContext } from './ai'
import { ConversationFlow } from './types'
import { ensureWhatsAppTablesExist } from './db-init'

export interface ProcessIncomingOptions {
  fromPhone: string
  fromName?: string
  messageId: string
  text?: string
  buttonPayload?: string
  phoneNumberId: string
}

export async function processInboundWhatsAppMessage(options: ProcessIncomingOptions) {
  await ensureWhatsAppTablesExist()
  const { fromPhone, fromName, messageId, text, buttonPayload, phoneNumberId } = options

  const messageText = (text || buttonPayload || '').trim()
  if (!messageText) {
    return { success: false, reason: 'Empty message' }
  }

  // 1. Resolve Multi-Tenant WhatsApp Connection
  const connection = await db.query.whatsappConnections.findFirst({
    where: eq(whatsappConnections.phoneNumberId, phoneNumberId),
  })

  // Fallback: If no exact phoneNumberId match found in production, locate default active connected account or first restaurant
  let targetConnection = connection
  let restaurantId: string

  if (!targetConnection) {
    const fallbackConn = await db.query.whatsappConnections.findFirst({
      where: eq(whatsappConnections.status, 'connected'),
    })
    if (fallbackConn) {
      targetConnection = fallbackConn
      restaurantId = fallbackConn.restaurantId
    } else {
      const firstRest = await db.query.restaurants.findFirst()
      if (!firstRest) {
        return { success: false, reason: 'No restaurant found' }
      }
      restaurantId = firstRest.id
    }
  } else {
    restaurantId = targetConnection.restaurantId
  }

  // 2. Fetch Restaurant Context for AI & Business Rules
  const restaurant = await db.query.restaurants.findFirst({
    where: eq(restaurants.id, restaurantId),
  })

  if (!restaurant) {
    return { success: false, reason: 'Restaurant context not found' }
  }

  // Fetch sample menu items for context
  const sampleMenu = await db.query.menuItems.findMany({
    where: and(eq(menuItems.restaurantId, restaurantId), eq(menuItems.isAvailable, true)),
    limit: 8,
  })

  // 3. Customer Identity & Matching (Tenant-Scoped)
  const normalizedPhone = normalizePhoneNumber(fromPhone)

  let customer = await db.query.customers.findFirst({
    where: and(
      eq(customers.restaurantId, restaurantId),
      eq(customers.phone, normalizedPhone)
    ),
  })

  if (!customer) {
    // Create new CRM Customer under this restaurant
    const nameParts = (fromName || 'WhatsApp Guest').trim().split(' ')
    const firstName = nameParts[0] || 'WhatsApp'
    const lastName = nameParts.slice(1).join(' ') || 'Guest'

    const newCustId = `cust_${nanoid(10)}`
    await db.insert(customers).values({
      id: newCustId,
      restaurantId: restaurantId,
      firstName,
      lastName,
      phone: normalizedPhone,
      status: 'active',
      totalVisits: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
    })

    customer = await db.query.customers.findFirst({
      where: eq(customers.id, newCustId),
    })
  }

  if (!customer) {
    return { success: false, reason: 'Failed to find or create customer' }
  }

  // 4. Resolve or Create Whatsapp Contact
  let contact = await db.query.whatsappContacts.findFirst({
    where: and(
      eq(whatsappContacts.restaurantId, restaurantId),
      eq(whatsappContacts.customerId, customer.id)
    ),
  })

  if (!contact) {
    await db.insert(whatsappContacts).values({
      id: `wacontact_${nanoid(10)}`,
      restaurantId: restaurantId,
      customerId: customer.id,
      whatsappConnectionId: targetConnection?.id,
      phoneNumber: normalizedPhone,
      displayName: fromName || `${customer.firstName} ${customer.lastName}`,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
  }

  // 5. Resolve or Create Whatsapp Conversation
  let conversation = await db.query.whatsappConversations.findFirst({
    where: and(
      eq(whatsappConversations.restaurantId, restaurantId),
      eq(whatsappConversations.customerId, customer.id)
    ),
    orderBy: [desc(whatsappConversations.updatedAt)],
  })

  if (!conversation || conversation.status === 'closed') {
    const newConvId = `waconv_${nanoid(10)}`
    await db.insert(whatsappConversations).values({
      id: newConvId,
      restaurantId,
      customerId: customer.id,
      whatsappConnectionId: targetConnection?.id,
      status: 'active',
      currentFlow: 'general',
      lastMessageAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    })

    conversation = await db.query.whatsappConversations.findFirst({
      where: eq(whatsappConversations.id, newConvId),
    })
  }

  if (!conversation) {
    return { success: false, reason: 'Failed to resolve conversation' }
  }

  // 6. Webhook Idempotency Check
  const existingMsg = await db.query.whatsappMessages.findFirst({
    where: eq(whatsappMessages.whatsappMessageId, messageId),
  })

  if (existingMsg) {
    console.log(`[WhatsApp Webhook Idempotency] Skipping already processed message ID: ${messageId}`)
    return { success: true, duplicate: true, conversationId: conversation.id }
  }

  // Record Inbound Message
  const inboundMsgId = `wamsg_${nanoid(12)}`
  await db.insert(whatsappMessages).values({
    id: inboundMsgId,
    restaurantId,
    conversationId: conversation.id,
    customerId: customer.id,
    whatsappConnectionId: targetConnection?.id,
    direction: 'inbound',
    messageType: buttonPayload ? 'interactive' : 'text',
    whatsappMessageId: messageId,
    content: messageText,
    status: 'read',
    createdAt: new Date(),
  })

  // Update conversation lastMessageAt
  await db
    .update(whatsappConversations)
    .set({ lastMessageAt: new Date(), updatedAt: new Date() })
    .where(eq(whatsappConversations.id, conversation.id))

  // 7. Human Handoff Check
  // If staff has taken over conversation ('human_required'), do NOT send auto AI reply
  if (conversation.status === 'human_required') {
    console.log(`[WhatsApp Processor] Conversation ${conversation.id} is in human takeover mode. Skipping automated reply.`)
    return { success: true, humanRequired: true, conversationId: conversation.id }
  }

  // 8. Execute AI Intent Detection & CRM Business Logic
  const aiRestaurantCtx: RestaurantContext = {
    id: restaurant.id,
    name: restaurant.name,
    cuisineType: restaurant.cuisineType,
    address: restaurant.address,
    phone: restaurant.phone,
    operatingHours: restaurant.operatingHours,
    maxCapacity: restaurant.maxCapacity,
    sampleMenuItems: sampleMenu.map((m) => ({
      name: m.name,
      price: m.price.toString(),
      category: m.category,
    })),
    customerName: `${customer.firstName} ${customer.lastName}`,
    customerLoyaltyPoints: customer.totalVisits ? customer.totalVisits * 15 : 50,
  }

  const aiResult = await detectWhatsAppIntent(
    messageText,
    aiRestaurantCtx,
    (conversation.currentFlow as ConversationFlow) || 'general',
    conversation.currentStep || undefined
  )

  let replyText = aiResult.replyMessage

  // Execute specific CRM database actions based on intent
  if (aiResult.intent === 'create_reservation' && aiResult.partySize) {
    // Check if table is available & create real reservation in CRM database
    const availableTable = await db.query.restaurantTables.findFirst({
      where: and(
        eq(restaurantTables.restaurantId, restaurantId),
        eq(restaurantTables.status, 'available')
      ),
    })

    const reservationId = `res_${nanoid(10)}`
    const reservationDate = new Date()
    reservationDate.setDate(reservationDate.getDate() + 1) // Default tomorrow
    reservationDate.setHours(19, 0, 0, 0) // Default 7:00 PM

    await db.insert(reservations).values({
      id: reservationId,
      restaurantId,
      customerId: customer.id,
      tableId: availableTable?.id || null,
      partySize: aiResult.partySize || 2,
      reservationDate,
      status: 'confirmed',
      notes: `Booked via WhatsApp AI Concierge (Ref: ${reservationId.substring(0, 8).toUpperCase()})`,
      createdAt: new Date(),
      updatedAt: new Date(),
    })

    replyText = `🎉 *Reservation Confirmed at ${restaurant.name}!*\n\n• *Party Size:* ${aiResult.partySize} guests\n• *Date:* Tomorrow at 7:00 PM\n• *Reservation Ref:* #${reservationId.substring(0, 8).toUpperCase()}\n\nWe look forward to welcoming you! Reply 'CANCEL' if you need to adjust your booking.`
  } else if (aiResult.intent === 'human_support') {
    // Switch conversation status to human takeover
    await db
      .update(whatsappConversations)
      .set({
        status: 'human_required',
        currentFlow: 'general',
        updatedAt: new Date(),
      })
      .where(eq(whatsappConversations.id, conversation.id))
  } else {
    // Update flow & step state
    await db
      .update(whatsappConversations)
      .set({
        currentFlow: aiResult.nextFlow || 'general',
        currentStep: aiResult.nextStep || null,
        updatedAt: new Date(),
      })
      .where(eq(whatsappConversations.id, conversation.id))
  }

  // 9. Dispatch Outbound WhatsApp Response
  const provider = getWhatsAppProvider()
  const providerRes = await provider.sendTextMessage({
    toPhone: normalizedPhone,
    text: replyText,
    restaurantId,
    phoneNumberId: targetConnection?.phoneNumberId || undefined,
    accessToken: targetConnection?.accessToken || undefined,
  })

  // Save Outbound Message
  const outboundMsgId = `wamsg_${nanoid(12)}`
  await db.insert(whatsappMessages).values({
    id: outboundMsgId,
    restaurantId,
    conversationId: conversation.id,
    customerId: customer.id,
    whatsappConnectionId: targetConnection?.id,
    direction: 'outbound',
    messageType: 'text',
    whatsappMessageId: providerRes.messageId,
    content: replyText,
    status: providerRes.success ? 'delivered' : 'failed',
    createdAt: new Date(),
  })

  return {
    success: true,
    conversationId: conversation.id,
    replyMessage: replyText,
    intent: aiResult.intent,
  }
}
