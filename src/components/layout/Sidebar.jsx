import { Offcanvas, OverlayTrigger, Tooltip } from 'react-bootstrap'
import { NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Logo, { LogoMark } from '@/components/common/Logo'
import Avatar from '@/components/common/Avatar'
import { useAuth } from '@/context/AuthContext'

/** Wraps a nav item with a tooltip — only when the sidebar is collapsed (icons only). */
function WithTooltip({ show, label, children }) {
  const { i18n } = useTranslation()
  if (!show) return children
  return (
    <OverlayTrigger placement={i18n.language === 'ar' ? 'left' : 'right'} overlay={<Tooltip>{label}</Tooltip>}>
      {children}
    </OverlayTrigger>
  )
}

export default function Sidebar({ show, onHide, collapsed, onToggleCollapse, taskCounts }) {
  const { t } = useTranslation()
  const { user, isAdmin } = useAuth()
  const urgent = (taskCounts?.today || 0) + (taskCounts?.overdue || 0)

  const groups = [
    {
      key: 'main',
      label: t('nav.main'),
      links: [
        { to: '/dashboard', icon: 'grid-1x2', label: t('nav.dashboard') },
        { to: '/clients', icon: 'people', label: t('nav.clients') },
        { to: '/follow-ups', icon: 'check2-square', label: t('nav.followUps'), badge: urgent },
        { to: '/calendar', icon: 'calendar3', label: t('nav.calendar') },
        { to: '/installments', icon: 'cash-coin', label: t('nav.installments') },
        { to: '/notifications', icon: 'bell', label: t('nav.notifications') },
      ],
    },
    ...(isAdmin
      ? [{ key: 'admin', label: t('nav.administration'), links: [{ to: '/users', icon: 'person-gear', label: t('nav.users') }] }]
      : []),
  ]

  return (
    <Offcanvas show={show} onHide={onHide} responsive="lg" placement="start" className="app-sidebar">
      <Offcanvas.Body>
        <div className="sidebar-brand">
          <span className="sidebar-logo-full">
            <Logo size={36} light />
          </span>
          <span className="sidebar-logo-mark">
            <LogoMark size={36} />
          </span>
          <button type="button" className="sidebar-close d-lg-none" onClick={onHide} aria-label={t('common.close')}>
            <i className="bi bi-x-lg" />
          </button>
        </div>

        <nav className="sidebar-nav">
          {groups.map((g) => (
            <div key={g.key} className="sidebar-group">
              <div className="sidebar-section">{g.label}</div>
              {g.links.map((l) => (
                <WithTooltip key={l.to} show={collapsed} label={l.label}>
                  <NavLink to={l.to} className="sidebar-link">
                    <span className="sidebar-link-icon">
                      <i className={`bi bi-${l.icon}`} />
                    </span>
                    <span className="sidebar-link-label">{l.label}</span>
                    {l.badge > 0 && <span className="sidebar-badge">{l.badge}</span>}
                  </NavLink>
                </WithTooltip>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <WithTooltip show={collapsed} label={user?.name}>
            <NavLink to="/profile" className="sidebar-user">
              <Avatar name={user?.name} tone="gold" />
              <span className="sidebar-user-text">
                <span className="sidebar-user-name">{user?.name}</span>
                <span className="sidebar-user-role">{t(`users.roles.${user?.role}`)}</span>
              </span>
            </NavLink>
          </WithTooltip>
          <button type="button" className="sidebar-collapse-btn d-none d-lg-flex" onClick={onToggleCollapse}>
            <i className={`bi ${collapsed ? 'bi-chevron-double-right' : 'bi-chevron-double-left'} flip-rtl`} />
            <span className="sidebar-link-label">{t('nav.collapse')}</span>
          </button>
        </div>
      </Offcanvas.Body>
    </Offcanvas>
  )
}
