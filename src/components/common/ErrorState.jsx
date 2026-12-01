import { Button } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'

export default function ErrorState({ message, onRetry }) {
  const { t } = useTranslation()
  return (
    <div className="empty-state">
      <i className="bi bi-exclamation-triangle text-danger" />
      <div className="fw-semibold text-body mb-1">{t('errors.title')}</div>
      <div className="small">{message || t('errors.generic')}</div>
      {onRetry && (
        <Button size="sm" variant="light" className="mt-3" onClick={onRetry}>
          <i className="bi bi-arrow-clockwise me-1" />
          {t('common.retry')}
        </Button>
      )}
    </div>
  )
}
