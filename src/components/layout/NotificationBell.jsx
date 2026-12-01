import { Dropdown } from 'react-bootstrap'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useNotifications } from '@/context/NotificationsContext'
import NotificationItem from '@/components/common/NotificationItem'

export default function NotificationBell() {
  const { t } = useTranslation()
  const { items, unreadCount, markRead, markAllRead } = useNotifications()
  const navigate = useNavigate()

  const open = async (n) => {
    if (!n.isRead) markRead(n.id).catch(() => {})
    if (n.link) navigate(n.link)
  }

  return (
    <Dropdown align="end">
      <Dropdown.Toggle as="button" className="topbar-btn" aria-label={t('nav.notifications')}>
        <i className={`bi ${unreadCount > 0 ? 'bi-bell-fill' : 'bi-bell'}`} />
        {unreadCount > 0 && <span className="topbar-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>}
      </Dropdown.Toggle>
      <Dropdown.Menu className="notif-menu">
        <div className="d-flex align-items-center justify-content-between px-3 py-3 border-bottom">
          <span className="fw-semibold">
            {t('nav.notifications')}
            {unreadCount > 0 && <span className="badge rounded-pill bg-primary-subtle text-primary-emphasis ms-2">{unreadCount}</span>}
          </span>
          {unreadCount > 0 && (
            <button type="button" className="btn btn-link btn-sm p-0 text-decoration-none" onClick={markAllRead}>
              {t('notifications.markAllRead')}
            </button>
          )}
        </div>
        <div className="notif-list">
          {items.length === 0 && (
            <div className="text-center text-muted-2 small py-4">
              <i className="bi bi-bell-slash d-block fs-4 mb-1" />
              {t('notifications.empty')}
            </div>
          )}
          {items.slice(0, 8).map((n) => (
            <Dropdown.Item as="div" key={n.id} className="p-0">
              <NotificationItem n={n} onClick={() => open(n)} />
            </Dropdown.Item>
          ))}
        </div>
        <Link to="/notifications" className="d-block text-center small py-2 border-top text-decoration-none">
          {t('notifications.viewAll')}
        </Link>
      </Dropdown.Menu>
    </Dropdown>
  )
}
