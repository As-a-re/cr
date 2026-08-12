/**
 * Normalizes phone numbers to standard E.164-like format for customer matching.
 * Handles local zeros, country codes, spaces, and punctuation.
 */
export function normalizePhoneNumber(rawPhone: string, defaultCountryCode = '233'): string {
  if (!rawPhone) return ''
  
  // Remove all non-digit characters except leading '+'
  let digits = rawPhone.replace(/[^\d+]/g, '')

  if (digits.startsWith('+')) {
    digits = digits.substring(1)
  }

  // Handle leading zero (e.g., 0241234567 -> 233241234567 if default country is Ghana 233, or 1 for US)
  if (digits.startsWith('0')) {
    digits = defaultCountryCode + digits.substring(1)
  } else if (digits.length <= 10 && !digits.startsWith(defaultCountryCode)) {
    digits = defaultCountryCode + digits
  }

  return `+${digits}`
}

export function formatPhoneDisplay(normalizedPhone: string): string {
  if (!normalizedPhone) return ''
  if (normalizedPhone.startsWith('+')) {
    return normalizedPhone
  }
  return `+${normalizedPhone}`
}
