import { Badge } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'
import { CLIENT_STATUS_VARIANT, INSTALLMENT_STATUS_VARIANT } from '@/utils/constants'

export function ClientStatusBadge({ status }) {
  const { t } = useTranslation()
  const variant = CLIENT_STATUS_VARIANT[status] || 'secondary'
  return (
    <Badge bg={`${variant}-subtle`} text={`${variant}-emphasis`} className={`border border-${variant}-subtle`}>
      {t(`clients.statuses.${status}`)}
    </Badge>
  )
}

export function ClientTypeBadge({ type }) {
  const { t } = useTranslation()
  return (
    <Badge bg="light" text="dark" className="border">
      <i className={`bi ${type === 'company' ? 'bi-building' : 'bi-person'} me-1`} />
      {t(`clients.types.${type}`)}
    </Badge>
  )
}

export function InstallmentStatusBadge({ status }) {
  const { t } = useTranslation()
  const variant = INSTALLMENT_STATUS_VARIANT[status] || 'secondary'
  return (
    <Badge bg={`${variant}-subtle`} text={`${variant}-emphasis`} className={`border border-${variant}-subtle`}>
      {t(`installments.statuses.${status}`)}
    </Badge>
  )
}

export function TaskStatusBadge({ task }) {
  const { t } = useTranslation()
  if (task.status === 'done') return <Badge bg="success-subtle" text="success-emphasis">{t('tasks.statuses.done')}</Badge>
  if (task.status === 'cancelled')
    return <Badge bg="secondary-subtle" text="secondary-emphasis">{t('tasks.statuses.cancelled')}</Badge>
  if (task.isOverdue) return <Badge bg="danger-subtle" text="danger-emphasis">{t('tasks.overdue')}</Badge>
  return <Badge bg="primary-subtle" text="primary-emphasis">{t('tasks.statuses.pending')}</Badge>
}
