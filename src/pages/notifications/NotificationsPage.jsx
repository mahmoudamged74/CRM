import { useState } from 'react'
import { Button, Card } from 'react-bootstrap'
import Segmented from '@/components/common/Segmented'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { notificationsApi } from '@/api'
import { useApi } from '@/hooks/useApi'
import { useNotifications } from '@/context/NotificationsContext'
import PageHeader from '@/components/common/PageHeader'
import Loader from '@/components/common/Loader'
import ErrorState from '@/components/common/ErrorState'
import EmptyState from '@/components/common/EmptyState'
import AppPagination from '@/components/common/AppPagination'
import NotificationItem from '@/components/common/NotificationItem'

export default function NotificationsPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { markRead, markAllRead, unreadCount } = useNotifications()
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [page, setPage] = useState(1)
  const { data, loading, error, reload } = useApi(
    () => notificationsApi.list({ unreadOnly, page, pageSize: 20 }),
    [unreadOnly, page],
  )

  const open = async (n) => {
    if (!n.isRead) await markRead(n.id).catch(() => {})
    if (n.link) navigate(n.link)
    else reload()
  }

  return (
    <div style={{ maxWidth: '51.25rem' }} className="mx-auto">
      <PageHeader
        icon="bell"
        title={t('notifications.title')}
        subtitle={t('notifications.subtitle')}
        actions={
          unreadCount > 0 && (
            <Button variant="light" onClick={() => markAllRead().then(reload)}>
              <i className="bi bi-check2-all me-1" />
              {t('notifications.markAllRead')}
            </Button>
          )
        }
      />
      <Card>
        <Card.Body className="border-bottom py-2">
          <Segmented
            value={unreadOnly}
            onChange={(v) => {
              setUnreadOnly(v)
              setPage(1)
            }}
            options={[
              { value: false, label: t('common.all'), icon: 'inbox' },
              { value: true, label: `${t('notifications.unread')}${unreadCount > 0 ? ` (${unreadCount})` : ''}`, icon: 'envelope' },
            ]}
          />
        </Card.Body>
        {loading && <Loader />}
        {error && <ErrorState message={error} onRetry={reload} />}
        {!loading && !error && data?.data.length === 0 && <EmptyState icon="bell-slash" text={t('notifications.empty')} />}
        {!loading && data?.data.map((n) => <NotificationItem key={n.id} n={n} onClick={() => open(n)} />)}
        <AppPagination meta={data?.meta} onChange={setPage} />
      </Card>
    </div>
  )
}
