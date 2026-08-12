import { pool } from '@/lib/db'

let initPromise: Promise<void> | null = null

export async function ensureWhatsAppTablesExist() {
  if (!initPromise) {
    initPromise = (async () => {
      try {
        await pool.query(`
          CREATE TABLE IF NOT EXISTS "whatsapp_connections" (
            "id" text PRIMARY KEY,
            "restaurantId" text NOT NULL,
            "whatsappBusinessAccountId" text,
            "phoneNumberId" text,
            "phoneNumber" text,
            "displayName" text,
            "status" text DEFAULT 'not_connected',
            "accessToken" text,
            "webhookVerifyToken" text,
            "metadata" text,
            "createdAt" timestamp NOT NULL DEFAULT NOW(),
            "updatedAt" timestamp NOT NULL DEFAULT NOW()
          );

          CREATE TABLE IF NOT EXISTS "whatsapp_contacts" (
            "id" text PRIMARY KEY,
            "restaurantId" text NOT NULL,
            "customerId" text NOT NULL,
            "whatsappConnectionId" text,
            "phoneNumber" text NOT NULL,
            "displayName" text,
            "whatsappUserId" text,
            "createdAt" timestamp NOT NULL DEFAULT NOW(),
            "updatedAt" timestamp NOT NULL DEFAULT NOW()
          );

          CREATE TABLE IF NOT EXISTS "whatsapp_conversations" (
            "id" text PRIMARY KEY,
            "restaurantId" text NOT NULL,
            "customerId" text NOT NULL,
            "whatsappConnectionId" text,
            "status" text DEFAULT 'active',
            "currentFlow" text DEFAULT 'general',
            "currentStep" text,
            "context" text,
            "assignedStaffId" text,
            "lastMessageAt" timestamp NOT NULL DEFAULT NOW(),
            "createdAt" timestamp NOT NULL DEFAULT NOW(),
            "updatedAt" timestamp NOT NULL DEFAULT NOW()
          );

          CREATE TABLE IF NOT EXISTS "whatsapp_messages" (
            "id" text PRIMARY KEY,
            "restaurantId" text NOT NULL,
            "conversationId" text NOT NULL,
            "customerId" text NOT NULL,
            "whatsappConnectionId" text,
            "direction" text NOT NULL,
            "messageType" text DEFAULT 'text',
            "whatsappMessageId" text,
            "content" text NOT NULL,
            "metadata" text,
            "status" text DEFAULT 'sent',
            "createdAt" timestamp NOT NULL DEFAULT NOW()
          );

          CREATE TABLE IF NOT EXISTS "whatsapp_templates" (
            "id" text PRIMARY KEY,
            "restaurantId" text NOT NULL,
            "name" text NOT NULL,
            "category" text DEFAULT 'UTILITY',
            "language" text DEFAULT 'en_US',
            "status" text DEFAULT 'APPROVED',
            "body" text NOT NULL,
            "createdAt" timestamp NOT NULL DEFAULT NOW(),
            "updatedAt" timestamp NOT NULL DEFAULT NOW()
          );
        `)
      } catch (err) {
        console.warn('[WhatsApp DB Init] Error ensuring tables exist:', err)
      }
    })()
  }
  await initPromise
}
