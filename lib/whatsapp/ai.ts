import { GoogleGenAI } from '@google/genai'
import { AIIntentResult, ConversationFlow } from './types'

export interface RestaurantContext {
  id: string
  name: string
  cuisineType?: string | null
  address?: string | null
  phone?: string | null
  operatingHours?: string | null
  maxCapacity?: number | null
  menuCategories?: string[]
  sampleMenuItems?: { name: string; price: string; category: string }[]
  customerName?: string
  customerLoyaltyPoints?: number
}

export async function detectWhatsAppIntent(
  userMessage: string,
  restaurant: RestaurantContext,
  currentFlow?: ConversationFlow,
  currentStep?: string
): Promise<AIIntentResult> {
  const apiKey = process.env.GEMINI_API_KEY

  // Rule-based quick fallback if API key is not present or message matches simple keywords
  const lower = userMessage.toLowerCase().trim()

  if (!apiKey) {
    return heuristicIntentFallback(lower, userMessage, restaurant, currentFlow)
  }

  try {
    const ai = new GoogleGenAI({ apiKey })

    const prompt = `
You are the AI Concierge for "${restaurant.name}", a restaurant.
Restaurant Information:
- Address: ${restaurant.address || 'Central Downtown'}
- Phone: ${restaurant.phone || 'Contact via WhatsApp'}
- Operating Hours: ${restaurant.operatingHours || 'Mon-Sun 11:00 AM - 10:00 PM'}
- Cuisine: ${restaurant.cuisineType || 'Fine Dining'}
- Menu Sample: ${
      restaurant.sampleMenuItems
        ? restaurant.sampleMenuItems.map((m) => `${m.name} ($${m.price})`).join(', ')
        : 'Gourmet Steak, Wine, Pasta, Seafood'
    }

Customer Context:
- Customer Name: ${restaurant.customerName || 'Guest'}
- Loyalty Points: ${restaurant.customerLoyaltyPoints ?? 50}
- Current Conversation Flow: ${currentFlow || 'general'}
- Current Step: ${currentStep || 'none'}

Customer WhatsApp Message: "${userMessage}"

Analyze the customer's intent and return a strictly valid JSON object with NO markdown formatting or code blocks.
JSON Schema:
{
  "intent": "create_reservation" | "check_availability" | "cancel_reservation" | "view_menu" | "create_order" | "loyalty_balance" | "restaurant_info" | "human_support" | "greeting" | "unknown",
  "confidence": number between 0 and 1,
  "partySize": integer or null (if customer mentioned guests/people),
  "date": string or null (e.g., "today", "tomorrow", "Friday", "2026-08-15"),
  "time": string or null (e.g., "7:00 PM", "19:00", "lunch"),
  "specialRequests": string or null,
  "replyMessage": "A warm, helpful, professional response to send back to the customer on WhatsApp representing ${restaurant.name}.",
  "nextFlow": "general" | "reservation" | "order" | "loyalty",
  "nextStep": string or null
}
`

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    })

    const text = response.text || ''
    const cleanedText = text.replace(/```json/g, '').replace(/```/g, '').trim()
    const parsed = JSON.parse(cleanedText)

    return {
      intent: parsed.intent || 'general',
      confidence: parsed.confidence || 0.9,
      partySize: parsed.partySize || undefined,
      date: parsed.date || undefined,
      time: parsed.time || undefined,
      specialRequests: parsed.specialRequests || undefined,
      replyMessage: parsed.replyMessage || `Thank you for contacting ${restaurant.name}! How may I assist you today?`,
      nextFlow: parsed.nextFlow || currentFlow || 'general',
      nextStep: parsed.nextStep || undefined,
    }
  } catch (error) {
    console.warn('[WhatsApp AI Intent] Gemini API call failed or parsing error, using heuristic fallback:', error)
    return heuristicIntentFallback(lower, userMessage, restaurant, currentFlow)
  }
}

function heuristicIntentFallback(
  lower: string,
  rawMessage: string,
  restaurant: RestaurantContext,
  currentFlow?: ConversationFlow
): AIIntentResult {
  // Check for Human Handoff / Talk to human request
  if (
    lower.includes('human') ||
    lower.includes('speak to someone') ||
    lower.includes('agent') ||
    lower.includes('manager') ||
    lower.includes('person')
  ) {
    return {
      intent: 'human_support',
      confidence: 0.95,
      replyMessage: `I've connected you with a manager at ${restaurant.name}. A member of our staff will respond to your message shortly!`,
      nextFlow: 'general',
      nextStep: 'human_takeover',
    }
  }

  // Check for Reservation Intent
  if (
    lower.includes('book') ||
    lower.includes('reserve') ||
    lower.includes('table') ||
    lower.includes('reservation')
  ) {
    // Extract party size heuristically
    const matchSize = lower.match(/(\d+)\s*(people|guests|persons|pax)?/)
    const partySize = matchSize ? parseInt(matchSize[1], 10) : 2

    return {
      intent: 'create_reservation',
      confidence: 0.9,
      partySize: partySize > 0 && partySize < 30 ? partySize : 2,
      date: lower.includes('tomorrow') ? 'tomorrow' : lower.includes('today') ? 'today' : 'upcoming date',
      time: '7:00 PM',
      replyMessage: `We'd love to host you at ${restaurant.name}! I am preparing your reservation for ${partySize} guest(s). Please confirm if you'd like Today or Tomorrow at 7:00 PM?`,
      nextFlow: 'reservation',
      nextStep: 'confirm_time',
    }
  }

  // Check for Menu or Order Intent
  if (
    lower.includes('menu') ||
    lower.includes('food') ||
    lower.includes('dish') ||
    lower.includes('drink') ||
    lower.includes('order')
  ) {
    const menuSummary = restaurant.sampleMenuItems
      ? restaurant.sampleMenuItems.map((m) => `• ${m.name} ($${m.price})`).join('\n')
      : '• Gourmet Steak ($38.00)\n• Seafood Risotto ($29.00)\n• Sommelier Reserve Wine ($45.00)'

    return {
      intent: 'view_menu',
      confidence: 0.9,
      replyMessage: `Here is our current popular menu selection at ${restaurant.name}:\n\n${menuSummary}\n\nWould you like to place an order or make a reservation?`,
      nextFlow: 'order',
      nextStep: 'view_menu',
    }
  }

  // Check for Loyalty Intent
  if (
    lower.includes('loyalty') ||
    lower.includes('points') ||
    lower.includes('reward') ||
    lower.includes('balance')
  ) {
    const pts = restaurant.customerLoyaltyPoints ?? 120
    return {
      intent: 'loyalty_balance',
      confidence: 0.95,
      replyMessage: `Hello ${restaurant.customerName || 'valued guest'}, you currently have *${pts} Luxe Loyalty Points* with ${restaurant.name}! Redeem 150 points for a complimentary dessert or wine pairing on your next visit.`,
      nextFlow: 'loyalty',
      nextStep: 'balance',
    }
  }

  // Check for Hours/Info
  if (
    lower.includes('hour') ||
    lower.includes('address') ||
    lower.includes('location') ||
    lower.includes('open') ||
    lower.includes('where')
  ) {
    return {
      intent: 'restaurant_info',
      confidence: 0.9,
      replyMessage: `${restaurant.name} Location & Hours:\n📍 ${restaurant.address || 'Main Street, Suite 100'}\n🕒 ${restaurant.operatingHours || 'Mon-Sun 11:00 AM - 10:00 PM'}\n📞 ${restaurant.phone || 'WhatsApp Direct'}`,
      nextFlow: 'general',
    }
  }

  // Default Greeting
  return {
    intent: 'greeting',
    confidence: 0.8,
    replyMessage: `Welcome to ${restaurant.name}! 🍷 How can I assist you today? You can ask me to book a table, view our menu, check your loyalty points, or speak to a manager.`,
    nextFlow: 'general',
  }
}
