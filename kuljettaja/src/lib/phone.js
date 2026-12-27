import { Linking } from 'react-native'

// "+358401234567" ja "0401234567" -> "040 123 4567". Muut sellaisinaan.
export function formatPhone(phone) {
  const digits = phone.replace(/[^\d+]/g, '').replace(/^(\+|00)358/, '0')
  return /^0\d{8,9}$/.test(digits) ? `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}` : phone
}

export const callPhone = (phone) => Linking.openURL(`tel:${phone.replace(/[^\d+]/g, '')}`).catch(() => {})
