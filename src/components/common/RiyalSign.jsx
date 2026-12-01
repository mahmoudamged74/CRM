import { useTranslation } from 'react-i18next'
import { RIYAL_SIGN } from '@/utils/constants'

/** Official Saudi Riyal sign (U+20C1) with an accessible label */
export default function RiyalSign({ className = '' }) {
  const { t } = useTranslation()
  return (
    <span className={`riyal ${className}`} title={t('currency.SAR')} aria-label={t('currency.SAR')} role="img">
      {RIYAL_SIGN}
    </span>
  )
}
