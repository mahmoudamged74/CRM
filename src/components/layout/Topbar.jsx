import { useState } from 'react'
import { Dropdown } from 'react-bootstrap'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/context/AuthContext'
import Avatar from '@/components/common/Avatar'
import { LogoMark } from '@/components/common/Logo'
import NotificationBell from './NotificationBell'
import LanguageSwitcher from './LanguageSwitcher'

function QuickSearch() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  return (
    <form
      className="topbar-search d-none d-md-flex"
      onSubmit={(e) => {
        e.preventDefault()
        navigate(q.trim() ? `/clients?search=${encodeURIComponent(q.trim())}` : '/clients')
        setQ('')
      }}
    >
      <i className="bi bi-search" />
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('topbar.searchClients')} aria-label={t('topbar.searchClients')} />
      <kbd>↵</kbd>
    </form>
  )
}

function UserMenu() {
  const { t } = useTranslation()
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  return (
    <Dropdown align="end">
      <Dropdown.Toggle as="button" className="topbar-user" aria-label={t('nav.account')}>
        <Avatar name={user?.name} tone="brand" />
        <span className="topbar-user-text d-none d-xl-flex">
          <span className="topbar-user-name">{user?.name}</span>
          <span className="topbar-user-role">{t(`users.roles.${user?.role}`)}</span>
        </span>
        <i className="bi bi-chevron-down topbar-user-caret d-none d-sm-inline" />
      </Dropdown.Toggle>
      <Dropdown.Menu className="user-menu">
        <div className="user-menu-head">
          <Avatar name={user?.name} size="lg" tone="brand" />
          <div className="min-w-0">
            <div className="fw-semibold text-truncate">{user?.name}</div>
            <div className="small text-muted-2 text-truncate" dir="ltr" style={{ textAlign: 'start' }}>
              {user?.email}
            </div>
            <span className="badge bg-primary-subtle text-primary-emphasis mt-1">
              <i className={`bi bi-${user?.role === 'admin' ? 'shield-check' : 'person'} me-1`} />
              {t(`users.roles.${user?.role}`)}
            </span>
          </div>
        </div>
        <div className="user-menu-body">
          <Dropdown.Item as={Link} to="/profile" className="user-menu-item">
            <span className="user-menu-icon"><i className="bi bi-person" /></span>
            {t('nav.profile')}
          </Dropdown.Item>
          <Dropdown.Item as={Link} to="/notifications" className="user-menu-item">
            <span className="user-menu-icon"><i className="bi bi-bell" /></span>
            {t('nav.notifications')}
          </Dropdown.Item>
          {user?.role === 'admin' && (
            <Dropdown.Item as={Link} to="/users" className="user-menu-item">
              <span className="user-menu-icon"><i className="bi bi-person-gear" /></span>
              {t('nav.users')}
            </Dropdown.Item>
          )}
        </div>
        <div className="user-menu-foot">
          <Dropdown.Item
            as="button"
            className="user-menu-item danger"
            onClick={async () => {
              await logout()
              navigate('/login', { replace: true })
            }}
          >
            <span className="user-menu-icon"><i className="bi bi-box-arrow-right flip-rtl d-inline-block" /></span>
            {t('auth.logout')}
          </Dropdown.Item>
        </div>
      </Dropdown.Menu>
    </Dropdown>
  )
}

export default function Topbar({ onToggleSidebar, collapsed }) {
  const { t } = useTranslation()

  return (
    <header className="app-topbar">
      <button
        type="button"
        className="topbar-btn"
        onClick={onToggleSidebar}
        aria-label={t('nav.menu')}
        title={collapsed ? t('nav.expand') : t('nav.collapse')}
      >
        <i className="bi bi-layout-sidebar-inset d-none d-lg-inline flip-rtl" />
        <i className="bi bi-list d-lg-none" />
      </button>
      <Link to="/dashboard" className="d-lg-none">
        <LogoMark size={32} />
      </Link>

      <QuickSearch />

      <div className="topbar-actions">
        <Link to="/clients/new" className="btn btn-primary btn-add-client">
          <span className="btn-add-icon"><i className="bi bi-plus-lg" /></span>
          <span className="d-none d-sm-inline">{t('clients.add')}</span>
        </Link>
        <span className="topbar-divider d-none d-sm-block" />
        <LanguageSwitcher className="topbar-btn topbar-lang" />
        <NotificationBell />
        <span className="topbar-divider d-none d-sm-block" />
        <UserMenu />
      </div>
    </header>
  )
}
