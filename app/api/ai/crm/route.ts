import { GoogleGenAI } from '@google/genai'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { action, payload } = body

    const apiKey = process.env.GEMINI_API_KEY
    const ai = apiKey ? new GoogleGenAI({ apiKey }) : null

    if (action === 'predictNoShow') {
      const { customerName, partySize, date, time, visitHistory, LeadDays } = payload || {}

      if (ai) {
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: `You are an AI restaurant operational analyst. Predict the no-show risk for this reservation:
Customer: ${customerName || 'John Doe'}
Party Size: ${partySize || 4}
Date/Time: ${date || 'Today'} ${time || '19:00'}
Previous Visits: ${visitHistory?.total || 3}, No-shows in past: ${visitHistory?.noShows || 0}
Lead Days booked in advance: ${LeadDays || 5}

Respond ONLY with JSON matching this format:
{
  "riskLevel": "Low" | "Medium" | "High",
  "riskPercentage": 15,
  "reasons": ["Booked 5 days in advance", "Good past attendance"],
  "recommendedActions": ["Send automated SMS confirmation 24h before", "Hold table for max 15 mins"]
}`,
        })
        const text = response.text || ''
        const jsonMatch = text.match(/\{[\s\S]*\}/)
        if (jsonMatch) {
          return NextResponse.json(JSON.parse(jsonMatch[0]))
        }
      }

      // Fallback AI simulation
      const isHigh = (visitHistory?.noShows || 0) > 0 || (partySize || 1) >= 6
      return NextResponse.json({
        riskLevel: isHigh ? 'Medium' : 'Low',
        riskPercentage: isHigh ? 38 : 12,
        reasons: [
          `Party size of ${partySize || 4} has typical 15-20% cancellation variance`,
          visitHistory?.total ? `Customer has ${visitHistory.total} prior visits recorded` : 'First time online reservation',
        ],
        recommendedActions: [
          'Send 24-hour SMS reminder with 1-click confirmation button',
          'Require credit card deposit for parties of 6+ to secure seating',
        ],
      })
    }

    if (action === 'upsellSuggestions') {
      const { itemsInCart, customerPreferences, mealType } = payload || {}

      if (ai) {
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: `You are an AI sommelier and restaurant upselling engine.
Current Cart: ${JSON.stringify(itemsInCart || [])}
Customer Preferences: ${JSON.stringify(customerPreferences || {})}
Meal Type: ${mealType || 'Dinner'}

Suggest 3 intelligent wine/pairing or dessert add-ons. Return JSON only:
{
  "suggestions": [
    {
      "name": "Napa Valley Cabernet Sauvignon 2021",
      "category": "Wine Pairing",
      "price": 18,
      "pitch": "Pairs exquisitely with the Prime Filet Mignon to enhance rich savory notes.",
      "estimatedMargin": "78%"
    }
  ]
}`,
        })
        const text = response.text || ''
        const jsonMatch = text.match(/\{[\s\S]*\}/)
        if (jsonMatch) {
          return NextResponse.json(JSON.parse(jsonMatch[0]))
        }
      }

      return NextResponse.json({
        suggestions: [
          {
            name: '2019 Napa Valley Cabernet Sauvignon',
            category: 'Wine Pairing',
            price: 18.00,
            pitch: 'Enhances prime cut steaks with velvety tannins and dark blackberry aromas.',
            estimatedMargin: '82%',
          },
          {
            name: 'Truffle Parmesan Fries Side',
            category: 'Side Pairing',
            price: 12.50,
            pitch: 'Popular savory complement loved by 84% of steak diners.',
            estimatedMargin: '75%',
          },
          {
            name: 'House Special Molten Chocolate Lava Cake',
            category: 'Dessert Prep',
            price: 14.00,
            pitch: 'High-margin finish item with 6-minute bake timer.',
            estimatedMargin: '85%',
          },
        ],
      })
    }

    if (action === 'analyzeSentiment') {
      const { reviewText, rating } = payload || {}

      if (ai) {
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: `Analyze customer feedback sentiment for a restaurant:
Text: "${reviewText || 'The steak was amazing, but service was slightly slow.'}"
Rating: ${rating || 4}/5

Return JSON only:
{
  "sentiment": "Positive" | "Neutral" | "Negative",
  "score": 0.85,
  "keyTopics": ["Food Quality", "Service Speed"],
  "actionNeeded": "Acknowledge server effort and share timing feedback with kitchen staff.",
  "draftResponse": "Thank you for dining with us! We are thrilled you enjoyed the steak..."
}`,
        })
        const text = response.text || ''
        const jsonMatch = text.match(/\{[\s\S]*\}/)
        if (jsonMatch) {
          return NextResponse.json(JSON.parse(jsonMatch[0]))
        }
      }

      return NextResponse.json({
        sentiment: (rating || 5) >= 4 ? 'Positive' : (rating || 5) === 3 ? 'Neutral' : 'Negative',
        score: (rating || 5) / 5,
        keyTopics: ['Food Flavor', 'Ambience', 'Service Timing'],
        actionNeeded: 'Send 10% thank-you bounce-back coupon for next visit.',
        draftResponse: `Thank you for sharing your feedback with us! We're glad you dined with us and look forward to welcoming you back soon with an even exceptional experience!`,
      })
    }

    if (action === 'generateCampaign') {
      const { campaignType, targetAudience, offerDetails } = payload || {}

      if (ai) {
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: `Create marketing campaign copy for a restaurant.
Type: ${campaignType || 'Re-engagement'}
Audience: ${targetAudience || 'VIP Customers inactive for 30 days'}
Offer: ${offerDetails || 'Free appetizer with chef tasting menu'}

Return JSON:
{
  "emailSubject": "We miss you at Bistro Luxe! Enjoy a complimentary appetizer",
  "emailBody": "Dear VIP Diner, It's been a month since your last visit...",
  "smsCopy": "Bistro Luxe: We miss you! Enjoy a free chef appetizer on your next visit. Book now: link.to/book",
  "estimatedConversionRate": "14.2%"
}`,
        })
        const text = response.text || ''
        const jsonMatch = text.match(/\{[\s\S]*\}/)
        if (jsonMatch) {
          return NextResponse.json(JSON.parse(jsonMatch[0]))
        }
      }

      return NextResponse.json({
        emailSubject: `Exclusive Chef Special Invitation for You ✨`,
        emailBody: `Dear Valued Diner,\n\nWe noticed it's been a little while since your last table with us. Our head chef has just introduced our new seasonal tasting menu!\n\nAs a token of our appreciation, please enjoy a complimentary chef-curated appetizer on your next reservation this week.`,
        smsCopy: `Bistro Luxe: We miss having you! Enjoy a complimentary appetizer on your next visit this week. Reserve here: crm.bistroluxe.com/book`,
        estimatedConversionRate: '18.5%',
      })
    }

    if (action === 'demandForecast') {
      const { selectedDate, weather, eventType } = payload || {}

      if (ai) {
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: `Provide a 1-day predictive demand forecast for a high-end restaurant:
Date: ${selectedDate || 'Tomorrow'}
Weather: ${weather || 'Sunny 22C'}
Special Events: ${eventType || 'Local Concert at City Hall'}

Return JSON:
{
  "predictedCovers": 142,
  "revenueForecast": 8200,
  "peakHours": ["18:30-20:30"],
  "recommendedPrep": [
    {"item": "Prime Ribeye Cuts", "recommendedQty": 45},
    {"item": "Atlantic Salmon Portions", "recommendedQty": 38}
  ],
  "staffingRecommendation": "6 Servers, 3 Bartenders, 4 Line Cooks"
}`,
        })
        const text = response.text || ''
        const jsonMatch = text.match(/\{[\s\S]*\}/)
        if (jsonMatch) {
          return NextResponse.json(JSON.parse(jsonMatch[0]))
        }
      }

      return NextResponse.json({
        predictedCovers: 158,
        revenueForecast: 9450,
        peakHours: ['18:30 - 21:00'],
        recommendedPrep: [
          { item: 'Prime Ribeye Cuts', recommendedQty: 48 },
          { item: 'Atlantic Salmon Portions', recommendedQty: 36 },
          { item: 'House Ceasar Dressing (Litres)', recommendedQty: 6 },
          { item: 'Chocolate Lava Cake Base', recommendedQty: 40 },
        ],
        staffingRecommendation: '7 Servers, 3 Bartenders, 5 Kitchen Staff, 2 Hosts',
      })
    }

    return NextResponse.json({ error: 'Invalid AI action' }, { status: 400 })
  } catch (error: any) {
    console.error('AI Route error:', error)
    return NextResponse.json({ error: error?.message || 'AI processing failed' }, { status: 500 })
  }
}
