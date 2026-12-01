import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import EmptyState from '@/components/common/EmptyState'

export default function NotFoundPage() {
  const { t } = useTranslation()
  return (
    <EmptyState
      icon="signpost-split"
      title={t('notFound.title')}
      text={t('notFound.text')}
      action={
        <Link to="/dashboard" className="btn btn-primary btn-sm">
          {t('notFound.back')}
        </Link>
      }
    />
  )
}
