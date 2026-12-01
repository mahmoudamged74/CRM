import { useState } from 'react'
import { Card, Col, Row } from 'react-bootstrap'
import Segmented from '@/components/common/Segmented'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { dashboardApi } from '@/api'
import { useApi } from '@/hooks/useApi'
import { useAuth } from '@/context/AuthContext'
import { formatDate, formatMoney, formatNumber, intlLocale } from '@/utils/format'
import PageHeader from '@/components/common/PageHeader'
import Loader from '@/components/common/Loader'
import ErrorState from '@/components/common/ErrorState'
import EmptyState from '@/components/common/EmptyState'
import Avatar from '@/components/common/Avatar'
import { ClientStatusBadge, InstallmentStatusBadge } from '@/components/common/Badges'
import TaskList from '@/components/tasks/TaskList'

function StatCard({ to, icon, color, bg, value, label, sub }) {
  return (
    <Col xs={6} xl={3}>
      <Link to={to} className="stat-card">
        <span className="stat-icon" style={{ background: bg, color }}>
          <i className={`bi bi-${icon}`} />
        </span>
        <div className="min-w-0">
          <div className="stat-value">{value}</div>
          <div className="stat-label">{label}</div>
          {sub && <div className="small fw-medium" style={{ color }}>{sub}</div>}
        </div>
      </Link>
    </Col>
  )
}

export default function DashboardPage() {
  const { t } = useTranslation()
  const { user, isAdmin } = useAuth()
  const [scope, setScope] = useState('mine')
  const { data, loading, error, reload } = useApi(() => dashboardApi.summary({ scope }), [scope])
  const d = data?.data

  const hour = new Date().getHours()
  const greeting = hour < 12 ? t('dashboard.goodMorning') : t('dashboard.goodEvening')

  return (
    <>
      <PageHeader
        icon={hour < 12 ? 'brightness-high' : 'moon-stars'}
        title={t('dashboard.greeting', { greeting, name: user.name.split(' ')[0] })}
        subtitle={t('dashboard.subtitle')}
        meta={
          <>
            <span className="page-header-chip">
              <i className="bi bi-calendar3" />
              {new Intl.DateTimeFormat(intlLocale(), {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              }).format(new Date())}
            </span>
            {d && (
              <span className="page-header-chip brand">
                <i className="bi bi-check2-square" />
                {t('dashboard.todayCount', { count: d.counts.todayTasks })}
              </span>
            )}
            {d?.counts.overdueTasks > 0 && (
              <span className="page-header-chip warn">
                <i className="bi bi-exclamation-circle" />
                {t('dashboard.overdueCount', { count: d.counts.overdueTasks })}
              </span>
            )}
          </>
        }
        actions={
          <Segmented
            value={scope}
            onChange={setScope}
            options={[
              { value: 'mine', label: t('dashboard.mine'), icon: 'person' },
              { value: 'all', label: isAdmin ? t('dashboard.allTeam') : t('dashboard.all'), icon: 'people' },
            ]}
          />
        }
      />

      {loading && <Loader />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {d && !loading && (
        <>
          <Row className="g-3 mb-4">
            <StatCard
              to="/follow-ups?scope=today"
              icon="calendar-check"
              color="#0f6e66"
              bg="#e3f2f0"
              value={formatNumber(d.counts.todayTasks)}
              label={t('dashboard.todayTasks')}
            />
            <StatCard
              to="/follow-ups?scope=overdue"
              icon="exclamation-octagon"
              color="#c0392b"
              bg="#fdecea"
              value={formatNumber(d.counts.overdueTasks)}
              label={t('dashboard.overdueTasks')}
            />
            <StatCard
              to="/installments?scope=upcoming"
              icon="cash-coin"
              color="#b7791f"
              bg="#fdf3e1"
              value={formatNumber(d.counts.upcomingInstallments)}
              label={t('dashboard.upcomingInstallments')}
              sub={formatMoney(d.amounts.upcomingInstallments)}
            />
            <StatCard
              to="/installments?scope=overdue"
              icon="cash-stack"
              color="#b42318"
              bg="#fdecea"
              value={formatNumber(d.counts.overdueInstallments)}
              label={t('dashboard.overdueInstallments')}
              sub={formatMoney(d.amounts.overdueInstallments)}
            />
          </Row>

          <Row className="g-4">
            <Col xl={7}>
              <Card className="mb-4">
                <Card.Header className="d-flex align-items-center">
                  <i className="bi bi-calendar-day me-2 text-primary" />
                  {t('dashboard.todayAgenda')}
                  <Link to="/follow-ups?scope=today" className="ms-auto small fw-normal text-decoration-none">
                    {t('common.viewAll')}
                  </Link>
                </Card.Header>
                <TaskList tasks={d.todayTasks} onChanged={reload} emptyText={t('dashboard.noTasksToday')} emptyIcon="cup-hot" />
              </Card>

              {d.overdueTasks.length > 0 && (
                <Card className="mb-4 border-danger-subtle">
                  <Card.Header className="d-flex align-items-center text-danger">
                    <i className="bi bi-exclamation-circle me-2" />
                    {t('dashboard.overdueTasks')}
                    <Link to="/follow-ups?scope=overdue" className="ms-auto small fw-normal text-decoration-none">
                      {t('common.viewAll')}
                    </Link>
                  </Card.Header>
                  <TaskList tasks={d.overdueTasks} onChanged={reload} />
                </Card>
              )}
            </Col>

            <Col xl={5}>
              <Card className="mb-4">
                <Card.Header className="d-flex align-items-center">
                  <i className="bi bi-cash-coin me-2 text-warning" />
                  {t('dashboard.paymentsToCollect')}
                  <Link to="/installments" className="ms-auto small fw-normal text-decoration-none">
                    {t('common.viewAll')}
                  </Link>
                </Card.Header>
                {d.upcomingInstallments.length === 0 && <EmptyState icon="wallet2" text={t('dashboard.noPayments')} />}
                {d.upcomingInstallments.map((i) => (
                  <Link key={i.id} to={`/clients/${i.client.id}?tab=installments`} className="list-row text-decoration-none text-body align-items-center">
                    <div className="flex-fill min-w-0">
                      <div className="fw-semibold text-truncate">{i.client.name}</div>
                      <div className="small text-muted-2 text-truncate">
                        {i.plan?.title} · {formatDate(i.dueDate)}
                      </div>
                    </div>
                    <div className="text-end">
                      <div className="fw-semibold">{formatMoney(i.remainingAmount)}</div>
                      <InstallmentStatusBadge status={i.status} />
                    </div>
                  </Link>
                ))}
              </Card>

              <Card>
                <Card.Header className="d-flex align-items-center">
                  <i className="bi bi-person-plus me-2 text-primary" />
                  {t('dashboard.recentClients')}
                  <Link to="/clients" className="ms-auto small fw-normal text-decoration-none">
                    {t('common.viewAll')}
                  </Link>
                </Card.Header>
                {d.recentClients.map((c) => (
                  <Link key={c.id} to={`/clients/${c.id}`} className="list-row text-decoration-none text-body align-items-center">
                    <Avatar name={c.name} company={c.type === 'company'} />
                    <div className="flex-fill min-w-0">
                      <div className="fw-semibold text-truncate">{c.name}</div>
                      <div className="small text-muted-2">{formatDate(c.createdAt)}</div>
                    </div>
                    <ClientStatusBadge status={c.status} />
                  </Link>
                ))}
              </Card>
            </Col>
          </Row>
        </>
      )}
    </>
  )
}
