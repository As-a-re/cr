'use server'

import { nanoid } from 'nanoid'
import { revalidatePath } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/server'
import { getOwnedRestaurantId } from '@/lib/action-helpers'
import { MARKETING_SEGMENTS, type MarketingSegmentId } from '@/lib/marketing-segments'

async function getSegmentMembers(restaurantId: string, segmentId: MarketingSegmentId) {
  const admin = createAdminClient()
  const { data: customers } = await admin.from('customers').select('*').eq('restaurant_id', restaurantId)
  if (!customers) return []

  const now = Date.now()
  const daysSince = (d: string | null) => (d ? (now - new Date(d).getTime()) / 86400000 : Infinity)

  switch (segmentId) {
    case 'vip-inactive':
      return customers.filter((c) => parseFloat(c.lifetime_value || '0') >= 500 && daysSince(c.last_visit) >= 30)
    case 'at-risk':
      return customers.filter((c) => c.churn_risk === 'medium' || c.churn_risk === 'high')
    case 'first-time':
      return customers.filter((c) => (c.total_visits ?? 0) <= 1)
    case 'birthday': {
      const today = new Date()
      return customers.filter((c) => {
        if (!c.birthday) return false
        const bday = new Date(c.birthday)
        const daysUntil = Math.floor(
          (new Date(today.getFullYear(), bday.getMonth(), bday.getDate()).getTime() -
            new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) /
            86400000
        )
        return daysUntil >= 0 && daysUntil <= 14
      })
    }
    case 'all-opted-in':
    default:
      return customers.filter((c) => c.marketing_opt_in)
  }
}

/** Real member counts per segment, for the campaign builder dropdown. */
export async function getSegmentCounts(restaurantId?: string) {
  const rid = restaurantId ?? (await getOwnedRestaurantId()).restaurantId
  const counts: Record<string, number> = {}
  for (const seg of MARKETING_SEGMENTS) {
    counts[seg.id] = (await getSegmentMembers(rid, seg.id)).length
  }
  return counts
}

export async function createCampaign(data: {
  segmentId: MarketingSegmentId
  campaignType: string
  offerDetails: string
  emailSubject: string
  emailBody: string
  smsCopy: string
}) {
  const { restaurantId } = await getOwnedRestaurantId()
  const admin = createAdminClient()

  const segment = MARKETING_SEGMENTS.find((s) => s.id === data.segmentId)
  const members = await getSegmentMembers(restaurantId, data.segmentId)

  const id = nanoid()
  const { error } = await admin.from('marketing_campaigns').insert({
    id,
    restaurant_id: restaurantId,
    segment_id: data.segmentId,
    segment_name: segment?.name || data.segmentId,
    campaign_type: data.campaignType,
    offer_details: data.offerDetails,
    email_subject: data.emailSubject,
    email_body: data.emailBody,
    sms_copy: data.smsCopy,
    audience_count: members.length,
    status: 'draft',
  })
  if (error) throw new Error(error.message)

  revalidatePath('/admin/marketing')
  return { id, audienceCount: members.length }
}

export async function getCampaigns(restaurantId?: string) {
  const rid = restaurantId ?? (await getOwnedRestaurantId()).restaurantId
  const admin = createAdminClient()
  const { data } = await admin
    .from('marketing_campaigns')
    .select('*')
    .eq('restaurant_id', rid)
    .order('created_at', { ascending: false })
    .limit(20)

  return (data || []).map((c) => ({
    id: c.id,
    segmentName: c.segment_name,
    campaignType: c.campaign_type,
    emailSubject: c.email_subject,
    audienceCount: c.audience_count ?? 0,
    status: c.status as 'draft' | 'sent' | 'failed',
    sentCount: c.sent_count ?? 0,
    createdAt: c.created_at,
    sentAt: c.sent_at,
  }))
}

/**
 * Attempts to actually send the campaign email to every opted-in member of
 * its segment who has an email on file, via Resend if RESEND_API_KEY is
 * configured. If no provider key is set, the campaign is left as a ready-to-send
 * draft with an honest status rather than silently pretending it went out.
 */
export async function sendCampaign(campaignId: string) {
  const { restaurantId } = await getOwnedRestaurantId()
  const admin = createAdminClient()

  const { data: campaign } = await admin
    .from('marketing_campaigns')
    .select('*')
    .eq('id', campaignId)
    .eq('restaurant_id', restaurantId)
    .single()

  if (!campaign) throw new Error('Campaign not found.')

  const members = await getSegmentMembers(restaurantId, campaign.segment_id as MarketingSegmentId)
  const recipients = members.filter((m) => m.marketing_opt_in && m.email)

  const resendKey = process.env.RESEND_API_KEY

  if (!resendKey) {
    return {
      status: 'not_configured' as const,
      message:
        'No email provider is configured (RESEND_API_KEY). The campaign is saved and ready — add a provider key to enable live sending.',
      audienceCount: members.length,
      eligibleCount: recipients.length,
    }
  }

  let sentCount = 0
  for (const r of recipients) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: process.env.MARKETING_FROM_EMAIL || 'no-reply@example.com',
          to: r.email,
          subject: campaign.email_subject,
          text: campaign.email_body,
        }),
      })
      if (res.ok) sentCount++
    } catch (e) {
      // Keep going — one bad address shouldn't sink the whole campaign.
    }
  }

  await admin
    .from('marketing_campaigns')
    .update({
      status: sentCount > 0 ? 'sent' : 'failed',
      sent_count: sentCount,
      sent_at: new Date().toISOString(),
    })
    .eq('id', campaignId)

  revalidatePath('/admin/marketing')

  return {
    status: sentCount > 0 ? ('sent' as const) : ('failed' as const),
    message: `Sent to ${sentCount} of ${recipients.length} eligible recipients.`,
    audienceCount: members.length,
    eligibleCount: recipients.length,
  }
}
