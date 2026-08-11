export const MARKETING_SEGMENTS = [
  { id: 'vip-inactive', name: 'VIP Diners (inactive 30+ days)' },
  { id: 'at-risk', name: 'At-Risk Diners (churn risk medium/high)' },
  { id: 'first-time', name: 'First-Time Diners' },
  { id: 'birthday', name: 'Upcoming Birthday Diners' },
  { id: 'all-opted-in', name: 'All Opted-In Customers' },
] as const

export type MarketingSegmentId = (typeof MARKETING_SEGMENTS)[number]['id']
