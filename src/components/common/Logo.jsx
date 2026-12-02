import { useId } from 'react'
import { useTranslation } from 'react-i18next'

/** `size` is given in design px (at a 16px root) and rendered in rem, so the logo follows the UI scale. */
const rem = (px) => `${px / 16}rem`

/** Wasl mark: two nodes (team & client) joined by an arc. */
export function LogoMark({ size = 34 }) {
  // unique id per instance: a shared id breaks when the first SVG is inside a hidden element
  const gradientId = `wasl-g-${useId().replace(/:/g, '')}`
  return (
    <svg style={{ width: rem(size), height: rem(size), flexShrink: 0 }} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#14897e" />
          <stop offset="1" stopColor="#0a4c47" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${gradientId})`} />
      <path d="M18 41c0-15 28-15 28 0" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      <circle cx="18" cy="42" r="6.5" fill="#fff" />
      <circle cx="46" cy="42" r="6.5" fill="#f5b544" />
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
