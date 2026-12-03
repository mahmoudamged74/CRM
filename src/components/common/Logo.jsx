import { useId } from 'react'
import { useTranslation } from 'react-i18next'

/** `size` is given in design px (at a 16px root) and rendered in rem, so the logo follows the UI scale. */
const rem = (px) => `${px / 16}rem`

/**
 * CRM mark: a bold open "C" (the company) embracing a gold dot (the client),
 * on the brand teal rounded square. Keep in sync with public/favicon.svg.
 */
export function LogoMark({ size = 34 }) {
  // unique ids per instance: a shared id breaks when the first SVG is inside a hidden element
  const uid = useId().replace(/:/g, '')
  const bg = `crm-bg-${uid}`
  const gold = `crm-gold-${uid}`
  return (
    <svg style={{ width: rem(size), height: rem(size), flexShrink: 0 }} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id={bg} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#159a8d" />
          <stop offset="1" stopColor="#0a4c47" />
        </linearGradient>
        <linearGradient id={gold} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffd27a" />
          <stop offset="1" stopColor="#f0a92e" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${bg})`} />
      <path d="M41.2 20.3 A15 15 0 1 0 41.2 43.7" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
      <circle cx="46" cy="32" r="5.6" fill={`url(#${gold})`} />
    </svg>
  )
}

export default function Logo({ size = 34, light = false }) {
  const { t } = useTranslation()
  return (
    <span className="d-inline-flex align-items-center gap-2">
      <LogoMark size={size} />
      <span className="d-flex flex-column lh-1">
        <span className="fw-bold" style={{ fontSize: rem(size * 0.56), color: light ? '#fff' : 'var(--ink)' }}>
          {t('app.name')}
        </span>
        <span style={{ fontSize: rem(size * 0.3), color: light ? '#8fb3ae' : 'var(--muted)', marginTop: rem(3) }}>
          {t('app.tagline')}
        </span>
      </span>
    </span>
  )
}
