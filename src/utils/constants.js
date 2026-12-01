export const ROLES = { ADMIN: 'admin', EMPLOYEE: 'employee' }

export const CLIENT_TYPES = ['individual', 'company']

export const CLIENT_STATUSES = ['lead', 'active', 'inactive', 'closed']
export const CLIENT_STATUS_VARIANT = {
  lead: 'info',
  active: 'success',
  inactive: 'secondary',
  closed: 'dark',
}

export const CLIENT_STATUS_COLOR = {
  lead: '#0ea5e9',
  active: '#22a06b',
  inactive: '#94a3b8',
  closed: '#334155',
}

export const CLIENT_TYPE_ICON = { individual: 'person', company: 'building' }

export const CLIENT_SOURCES = ['referral', 'social_media', 'website', 'call', 'walk_in', 'other']
export const CLIENT_SOURCE_ICON = {
  referral: 'people',
  social_media: 'share',
  website: 'globe2',
  call: 'telephone',
  walk_in: 'shop',
  other: 'three-dots',
}

export const NOTE_TYPES = ['call', 'meeting', 'whatsapp', 'email', 'visit', 'other']
export const NOTE_TYPE_ICON = {
  call: 'telephone',
  meeting: 'people',
  whatsapp: 'whatsapp',
  email: 'envelope',
  visit: 'geo-alt',
  other: 'chat-left-text',
}

export const TASK_TYPES = ['call', 'meeting', 'visit', 'payment', 'other']
export const TASK_TYPE_ICON = {
  call: 'telephone',
  meeting: 'people',
  visit: 'geo-alt',
  payment: 'cash-coin',
  other: 'flag',
}
export const TASK_STATUSES = ['pending', 'done', 'cancelled']
export const TASK_SCOPES = ['today', 'overdue', 'upcoming', 'completed']

export const PLAN_FREQUENCIES = ['monthly', 'quarterly', 'semiannual', 'annual']
export const FREQUENCY_MONTHS = { monthly: 1, quarterly: 3, semiannual: 6, annual: 12 }

export const INSTALLMENT_STATUSES = ['pending', 'partial', 'paid', 'overdue']
export const INSTALLMENT_STATUS_VARIANT = {
  pending: 'secondary',
  partial: 'warning',
  paid: 'success',
  overdue: 'danger',
}
export const INSTALLMENT_SCOPES = ['upcoming', 'overdue', 'paid']

export const PAYMENT_METHODS = ['cash', 'bank_transfer', 'card', 'cheque', 'wallet', 'other']
export const PAYMENT_METHOD_ICON = {
  cash: 'cash',
  bank_transfer: 'bank',
  card: 'credit-card',
  cheque: 'receipt',
  wallet: 'wallet2',
  other: 'three-dots',
}

export const ROLE_ICON = { admin: 'shield-check', employee: 'person' }

export const CURRENCY = 'SAR'
/** Official Saudi Riyal sign (SAMA, 2025) — Unicode U+20C1, rendered by the "Saudi Riyal" font (see src/styles/riyal.js) */
export const RIYAL_SIGN = '⃁'
/** Country calling code used for WhatsApp links of local numbers (05xxxxxxxx → 9665xxxxxxxx) */
export const COUNTRY_CALLING_CODE = '966'

export const ATTACHMENT_MAX_SIZE = 10 * 1024 * 1024 // 10MB
export const ATTACHMENT_ACCEPT = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]
export const ATTACHMENT_ACCEPT_EXT = '.pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.xls,.xlsx'

export const NOTIFICATIONS_POLL_MS = 60 * 1000
export const DEFAULT_PAGE_SIZE = 20

export const STORAGE_KEYS = {
  token: 'wasl_token',
  language: 'wasl_lang',
  sidebarCollapsed: 'wasl_sidebar_collapsed',
}
