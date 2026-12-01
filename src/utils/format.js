import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import 'dayjs/locale/ar'
import i18n from '@/i18n'
import { COUNTRY_CALLING_CODE, RIYAL_SIGN } from './constants'

dayjs.extend(relativeTime)

/** Arabic with Latin digits and the Gregorian calendar (ar-SA defaults to Hijri) */
export const intlLocale = () => (i18n.language === 'ar' ? 'ar-SA-u-nu-latn-ca-gregory' : 'en-GB')
const locale = intlLocale

export function formatDate(value) {
  if (!value) return '—'
  return new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'short', year: 'numeric' }).format(
    new Date(value),
  )
}

export function formatDateTime(value) {
  if (!value) return '—'
  return new Intl.DateTimeFormat(locale(), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value))
}

export function formatTime(value) {
  if (!value) return ''
  return new Intl.DateTimeFormat(locale(), { hour: 'numeric', minute: '2-digit' }).format(new Date(value))
}

export function fromNow(value) {
  if (!value) return ''
  return dayjs(value).locale(i18n.language).fromNow()
}

/**
 * Amount with the official Saudi Riyal sign, placed to the left of the number
 * (per SAMA guidelines) in both Arabic and English. The LTR isolate keeps that
 * order inside right-to-left text.
 */
export function formatMoney(amount) {
  const n = new Intl.NumberFormat(locale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(amount) || 0)
  return `⁦${RIYAL_SIGN} ${n}⁩`
}

export function formatNumber(n) {
  return new Intl.NumberFormat(locale()).format(Number(n) || 0)
}

export function formatFileSize(bytes) {
  if (!bytes) return '0 KB'
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function initials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return parts
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
}

/**
 * Converts a phone number to a wa.me link.
 * Local numbers starting with 0 get the Saudi code: 0501234567 → 966501234567.
 * International numbers (+…/00…) are kept as is.
 */
export function whatsappLink(phone) {
  if (!phone) return null
  let digits = String(phone).replace(/\D/g, '')
  if (digits.startsWith('00')) digits = digits.slice(2)
  else if (digits.startsWith('0')) digits = `${COUNTRY_CALLING_CODE}${digits.slice(1)}`
  else if (digits.length === 9 && digits.startsWith('5')) digits = `${COUNTRY_CALLING_CODE}${digits}`
  return `https://wa.me/${digits}`
}

/** Value for <input type="datetime-local"> from an ISO string */
export function toDateTimeInput(value) {
  return value ? dayjs(value).format('YYYY-MM-DDTHH:mm') : ''
}

/** ISO string from <input type="datetime-local"> value */
export function fromDateTimeInput(value) {
  return value ? dayjs(value).toISOString() : null
}
