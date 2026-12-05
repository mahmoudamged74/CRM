import { useTranslation } from 'react-i18next'
import expavioMark from '@/assets/expavio-mark.png'

/** `size` is given in design px (at a 16px root) and rendered in rem, so the logo follows the UI scale. */
const rem = (px) => `${px / 16}rem`

/**
 * Expavio mark (icon only, without the wordmark) on a navy rounded square.
 * Source: expavio.co logo. Keep in sync with public/icons/* (favicon).
 */
export function LogoMark({ size = 34 }) {
  return (
    <span className="logo-mark" style={{ width: rem(size), height: rem(size) }} aria-hidden="true">
      <img src={expavioMark} alt="" draggable="false" />
    </span>
  )
}

export default function Logo({ size = 34, light = false }) {
  const { t } = useTranslation()
  return (
    <span className="d-inline-flex align-items-center gap-2">
      <LogoMark size={size} />
      <span className="d-flex flex-column lh-1">
        <span className="fw-bold text-nowrap" style={{ fontSize: rem(size * 0.5), color: light ? '#fff' : 'var(--ink)' }}>
          {t('app.name')}
        </span>
        <span style={{ fontSize: rem(size * 0.3), color: light ? 'var(--sidebar-muted)' : 'var(--muted)', marginTop: rem(3) }}>
          {t('app.tagline')}
        </span>
      </span>
    </span>
  )
}
