import { useTranslation } from 'react-i18next'
import { NOTIFICATION_ICON, notificationText } from '@/utils/notifications'
import { fromNow } from '@/utils/format'

export default function NotificationItem({ n, onClick }) {
  const { t } = useTranslation()
  const meta = NOTIFICATION_ICON[n.type] || { icon: 'bell', variant: 'primary' }
  const tone = meta.variant === 'danger' ? 'danger' : meta.variant === 'warning' ? 'warning' : ''
  return (
    <div className={`notif-item ${n.isRead ? '' : 'unread'}`} onClick={onClick} role="button" tabIndex={0}>
      <span className={`type-icon ${tone}`}>
        <i className={`bi bi-${meta.icon}`} />
      </span>
      <div className="min-w-0 flex-fill">
        <div className="small">{notificationText(t, n)}</div>
        <div className="small text-muted-2 mt-1">{fromNow(n.createdAt)}</div>
      </div>
      {!n.isRead && <span className="mt-1 rounded-circle bg-primary flex-shrink-0" style={{ width: '0.5rem', height: '0.5rem' }} />}
    </div>
  )
}
