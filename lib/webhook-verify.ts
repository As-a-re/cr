import { createHmac, timingSafeEqual } from 'crypto'

/**
 * Verifies an HMAC-SHA256 webhook signature against the raw request body.
 * This is the standard pattern both Uber Eats and DoorDash document for
 * their webhooks, but confirm the exact header name and encoding
 * (hex vs. base64) against their current developer docs during sandbox
 * testing — platforms do adjust these details, and this defaults to the
 * most commonly documented form (hex-encoded HMAC-SHA256).
 */
export function verifyHmacSignature(rawBody: string, signatureHeader: string | null, secret: string): boolean {
  if (!signatureHeader) return false
  try {
    const expected = createHmac('sha256', secret).update(rawBody, 'utf8').digest('hex')
    const provided = signatureHeader.replace(/^sha256=/, '')
    const a = Buffer.from(expected, 'hex')
    const b = Buffer.from(provided, 'hex')
    if (a.length !== b.length) return false
    return timingSafeEqual(a, b)
  } catch {
    return false
  }
}
