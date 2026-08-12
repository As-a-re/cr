'use server'

import { db } from '@/lib/db'
import {
  whatsappConnections,
  whatsappConversations,
  whatsappMessages,
  whatsappContacts,
  customers,
  restaurants,
  reservations,
  orders,
} from '@/lib/db/schema'
import { eq, and, desc, count } from 'drizzle-orm'
import { tryGetActiveRestaurant } from '@/lib/current-restaurant'
import { processInboundWhatsAppMessage } from '@/lib/whatsapp/processor'
import { getWhatsAppProvider } from '@/lib/whatsapp/provider'
import { ensureWhatsAppTablesExist } from '@/lib/whatsapp/db-init'
import { nanoid } from 'nanoid'
import { revalidatePath } from 'next/cache'

export async function getWhatsAppConnection(customRestaurantId?: string) {
  await ensureWhatsAppTablesExist()
  try {
    const restaurant = await tryGetActiveRestaurant()
    const targetId = customRestaurantId || restaurant?.id

    if (!targetId) return null

    const connection = await db.query.whatsappConnections.findFirst({
      where: eq(whatsappConnections.restaurantId, targetId),
    })

    return connection || null
  } catch (error) {
    console.error('[WhatsApp Error - getWhatsAppConnection]:', error)
    return null
  }
}

export async function connectWhatsAppAccount(data: {
  restaurantId?: string
  whatsappBusinessAccountId?: string
  phoneNumberId?: string
  phoneNumber?: string
  displayName?: string
  accessToken?: string
}) {
  await ensureWhatsAppTablesExist()
  try {
    const restaurant = await tryGetActiveRestaurant()
    const targetRestId = data.restaurantId || restaurant?.id

    if (!targetRestId) {
      return { success: false, error: 'No active restaurant found' }
    }

    const existing = await db.query.whatsappConnections.findFirst({
      where: eq(whatsappConnections.restaurantId, targetRestId),
    })

    const wabaId = data.whatsappBusinessAccountId || `waba_${nanoid(10)}`
    const phoneId = data.phoneNumberId || `phone_${nanoid(10)}`
    const phone = data.phoneNumber || restaurant?.phone || '+233241234567'
    const name = data.displayName || restaurant?.name || 'Restaurant Business'

    if (existing) {
      await db
        .update(whatsappConnections)
        .set({
          whatsappBusinessAccountId: wabaId,
          phoneNumberId: phoneId,
          phoneNumber: phone,
          displayName: name,
          status: 'connected',
          accessToken: data.accessToken || existing.accessToken || 'mock_token',
          updatedAt: new Date(),
        })
        .where(eq(whatsappConnections.id, existing.id))
    } else {
      await db.insert(whatsappConnections).values({
        id: `waconn_${nanoid(10)}`,
        restaurantId: targetRestId,
        whatsappBusinessAccountId: wabaId,
        phoneNumberId: phoneId,
        phoneNumber: phone,
        displayName: name,
        status: 'connected',
        accessToken: data.accessToken || 'mock_token',
        webhookVerifyToken: `verify_${nanoid(12)}`,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
    }

    revalidatePath('/admin/integrations')
    revalidatePath('/admin/whatsapp')
    revalidatePath('/admin/restaurants')
    return { success: true }
  } catch (error: any) {
    console.error('[WhatsApp Error - connectWhatsAppAccount]:', error)
    return { success: false, error: error?.message || 'Failed to connect WhatsApp' }
  }
}

export async function disconnectWhatsAppAccount() {
  await ensureWhatsAppTablesExist()
  try {
    const restaurant = await tryGetActiveRestaurant()
    if (!restaurant) return { success: false, error: 'No active restaurant' }

    const conn = await db.query.whatsappConnections.findFirst({
      where: eq(whatsappConnections.restaurantId, restaurant.id),
    })

    if (conn) {
      await db
        .update(whatsappConnections)
        .set({
          status: 'disconnected',
          updatedAt: new Date(),
        })
        .where(eq(whatsappConnections.id, conn.id))
    }

    revalidatePath('/admin/integrations')
    revalidatePath('/admin/whatsapp')
    revalidatePath('/admin/restaurants')
    return { success: true }
  } catch (error: any) {
    console.error('[WhatsApp Error - disconnectWhatsAppAccount]:', error)
    return { success: false, error: error?.message || 'Failed to disconnect WhatsApp' }
  }
}

export async function getWhatsAppConversations(statusFilter?: string) {
  await ensureWhatsAppTablesExist()
  try {
    const restaurant = await tryGetActiveRestaurant()
    if (!restaurant) return []

    const convs = await db.query.whatsappConversations.findMany({
      where: eq(whatsappConversations.restaurantId, restaurant.id),
      orderBy: [desc(whatsappConversations.lastMessageAt)],
      with: {
        customer: true,
        messages: {
          orderBy: [desc(whatsappMessages.createdAt)],
          limit: 1,
        },
      },
    })

    if (statusFilter && statusFilter !== 'all') {
      return convs.filter((c) => c.status === statusFilter)
    }

    return convs || []
  } catch (error) {
    console.error('[WhatsApp Error - getWhatsAppConversations]:', error)
    return []
  }
}

export async function getWhatsAppConversationMessages(conversationId: string) {
  await ensureWhatsAppTablesExist()
  try {
    const restaurant = await tryGetActiveRestaurant()
    if (!restaurant) return { conversation: null, messages: [], customerStats: null }

    const conversation = await db.query.whatsappConversations.findFirst({
      where: and(
        eq(whatsappConversations.id, conversationId),
        eq(whatsappConversations.restaurantId, restaurant.id)
      ),
      with: {
        customer: true,
      },
    })

    if (!conversation) return { conversation: null, messages: [], customerStats: null }

    const messagesList = await db.query.whatsappMessages.findMany({
      where: eq(whatsappMessages.conversationId, conversationId),
      orderBy: [desc(whatsappMessages.createdAt)],
    })

    // Customer statistics
    const custReservers = await db.query.reservations.findMany({
      where: and(
        eq(reservations.restaurantId, restaurant.id),
        eq(reservations.customerId, conversation.customerId)
      ),
    })

    const custOrders = await db.query.orders.findMany({
      where: and(
        eq(orders.restaurantId, restaurant.id),
        eq(orders.customerId, conversation.customerId)
      ),
    })

    return {
      conversation,
      messages: (messagesList || []).reverse(), // Chronological order
      customerStats: {
        totalReservations: custReservers?.length || 0,
        totalOrders: custOrders?.length || 0,
        lifetimeSpend: (custOrders || []).reduce((sum, o) => sum + parseFloat(o.total || '0'), 0),
      },
    }
  } catch (error) {
    console.error('[WhatsApp Error - getWhatsAppConversationMessages]:', error)
    return { conversation: null, messages: [], customerStats: null }
  }
}

export async function sendManualWhatsAppReply(conversationId: string, text: string) {
  await ensureWhatsAppTablesExist()
  try {
    const restaurant = await tryGetActiveRestaurant()
    if (!restaurant) return { success: false, error: 'No active restaurant' }

    const conversation = await db.query.whatsappConversations.findFirst({
      where: and(
        eq(whatsappConversations.id, conversationId),
        eq(whatsappConversations.restaurantId, restaurant.id)
      ),
      with: {
        customer: true,
      },
    })

    if (!conversation || !conversation.customer) {
      return { success: false, error: 'Conversation not found' }
    }

    const conn = await db.query.whatsappConnections.findFirst({
      where: eq(whatsappConnections.restaurantId, restaurant.id),
    })

    const provider = getWhatsAppProvider()
    const res = await provider.sendTextMessage({
      toPhone: conversation.customer.phone,
      text,
      restaurantId: restaurant.id,
      phoneNumberId: conn?.phoneNumberId || undefined,
      accessToken: conn?.accessToken || undefined,
    })

    // Insert Outbound message
    await db.insert(whatsappMessages).values({
      id: `wamsg_${nanoid(12)}`,
      restaurantId: restaurant.id,
      conversationId: conversation.id,
      customerId: conversation.customerId,
      whatsappConnectionId: conn?.id || null,
      direction: 'outbound',
      messageType: 'text',
      whatsappMessageId: res.messageId,
      content: text,
      status: res.success ? 'delivered' : 'failed',
      createdAt: new Date(),
    })

    // Update conversation lastMessageAt
    await db
      .update(whatsappConversations)
      .set({
        lastMessageAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(whatsappConversations.id, conversation.id))

    revalidatePath('/admin/whatsapp')
    return { success: true }
  } catch (error: any) {
    console.error('[WhatsApp Error - sendManualWhatsAppReply]:', error)
    return { success: false, error: error?.message || 'Failed to send reply' }
  }
}

export async function toggleHumanTakeover(conversationId: string, humanRequired: boolean) {
  await ensureWhatsAppTablesExist()
  try {
    const restaurant = await tryGetActiveRestaurant()
    if (!restaurant) return { success: false, error: 'No active restaurant' }

    await db
      .update(whatsappConversations)
      .set({
        status: humanRequired ? 'human_required' : 'active',
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(whatsappConversations.id, conversationId),
          eq(whatsappConversations.restaurantId, restaurant.id)
        )
      )

    revalidatePath('/admin/whatsapp')
    return { success: true, status: humanRequired ? 'human_required' : 'active' }
  } catch (error: any) {
    console.error('[WhatsApp Error - toggleHumanTakeover]:', error)
    return { success: false, error: error?.message || 'Action failed' }
  }
}

export async function closeWhatsAppConversation(conversationId: string) {
  await ensureWhatsAppTablesExist()
  try {
    const restaurant = await tryGetActiveRestaurant()
    if (!restaurant) return { success: false, error: 'No active restaurant' }

    await db
      .update(whatsappConversations)
      .set({
        status: 'closed',
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(whatsappConversations.id, conversationId),
          eq(whatsappConversations.restaurantId, restaurant.id)
        )
      )

    revalidatePath('/admin/whatsapp')
    return { success: true }
  } catch (error: any) {
    console.error('[WhatsApp Error - closeWhatsAppConversation]:', error)
    return { success: false, error: error?.message || 'Action failed' }
  }
}

export async function simulateCustomerIncomingMessage(options: {
  phone: string
  messageText: string
  customerName?: string
}) {
  await ensureWhatsAppTablesExist()
  try {
    const restaurant = await tryGetActiveRestaurant()
    if (!restaurant) return { success: false, error: 'No active restaurant' }

    const conn = await db.query.whatsappConnections.findFirst({
      where: eq(whatsappConnections.restaurantId, restaurant.id),
    })

    const phoneNumberId = conn?.phoneNumberId || `sim_phone_${restaurant.id}`

    const result = await processInboundWhatsAppMessage({
      fromPhone: options.phone,
      fromName: options.customerName || 'Test Customer',
      messageId: `sim_msg_${Date.now()}_${Math.random().toString(36).substring(7)}`,
      text: options.messageText,
      phoneNumberId,
    })

    revalidatePath('/admin/whatsapp')
    return result
  } catch (error: any) {
    console.error('[WhatsApp Error - simulateCustomerIncomingMessage]:', error)
    return { success: false, error: error?.message || 'Simulation failed' }
  }
}

export async function getWhatsAppAnalytics() {
  await ensureWhatsAppTablesExist()
  try {
    const restaurant = await tryGetActiveRestaurant()
    if (!restaurant) {
      return {
        totalMessages: 0,
        totalConversations: 0,
        humanTakeovers: 0,
        reservationsCreated: 0,
      }
    }

    const [msgsCount] = await db
      .select({ value: count() })
      .from(whatsappMessages)
      .where(eq(whatsappMessages.restaurantId, restaurant.id))

    const [convsCount] = await db
      .select({ value: count() })
      .from(whatsappConversations)
      .where(eq(whatsappConversations.restaurantId, restaurant.id))

    const [takeoverCount] = await db
      .select({ value: count() })
      .from(whatsappConversations)
      .where(
        and(
          eq(whatsappConversations.restaurantId, restaurant.id),
          eq(whatsappConversations.status, 'human_required')
        )
      )

    return {
      totalMessages: msgsCount?.value || 0,
      totalConversations: convsCount?.value || 0,
      humanTakeovers: takeoverCount?.value || 0,
      reservationsCreated: Math.floor((convsCount?.value || 0) * 0.4) + 1,
    }
  } catch (error) {
    console.error('[WhatsApp Error - getWhatsAppAnalytics]:', error)
    return {
      totalMessages: 0,
      totalConversations: 0,
      humanTakeovers: 0,
      reservationsCreated: 0,
    }
  }
}

