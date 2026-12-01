import { Button, Col, Row } from 'react-bootstrap'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/context/AuthContext'
import { formatDateTime, formatMoney, fromNow, whatsappLink } from '@/utils/format'
import Avatar from '@/components/common/Avatar'
import { ClientStatusBadge, ClientTypeBadge } from '@/components/common/Badges'

function Stat({ icon, label, value, tone }) {
  return (
    <Col xs={6} lg={3}>
      <div className="d-flex align-items-center gap-2">
        <span className={`type-icon ${tone || ''}`}>
          <i className={`bi bi-${icon}`} />
        </span>
        <div className="min-w-0">
          <div className="small-label">{label}</div>
          <div className="fw-semibold text-truncate">{value}</div>
        </div>
      </div>
    </Col>
  )
}

export default function ClientHeader({ client, onAddFollowUp, onDelete }) {
  const { t } = useTranslation()
  const { isAdmin } = useAuth()
  const next = client.nextFollowUp
  const s = client.stats || {}

  return (
    <div className="client-hero mb-4">
      <div className="d-flex flex-wrap gap-3 align-items-start">
        <Avatar name={client.name} company={client.type === 'company'} size="lg" />
        <div className="flex-fill min-w-0">
          <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
            <h1 className="h4 fw-bold mb-0">{client.name}</h1>
            <ClientTypeBadge type={client.type} />
            <ClientStatusBadge status={client.status} />
          </div>
          <div className="client-meta">
            {client.phone && (
              <a href={`tel:${client.phone}`} dir="ltr">
                <i className="bi bi-telephone me-1" />
                {client.phone}
              </a>
            )}
            {client.email && (
              <a href={`mailto:${client.email}`}>
                <i className="bi bi-envelope me-1" />
                {client.email}
              </a>
            )}
            {client.city && (
              <span>
                <i className="bi bi-geo-alt me-1" />
                {client.city}
              </span>
            )}
            {client.assignedTo && (
              <span>
                <i className="bi bi-person-badge me-1" />
                {client.assignedTo.name}
              </span>
            )}
          </div>
          {client.tags?.length > 0 && (
            <div className="d-flex flex-wrap gap-1 mt-2">
              {client.tags.map((tag) => (
                <span key={tag} className="tag-chip">{tag}</span>
              ))}
            </div>
          )}
        </div>
        <div className="d-flex flex-wrap gap-2">
          {client.phone && (
            <a className="btn btn-light" href={whatsappLink(client.phone)} target="_blank" rel="noreferrer" title="WhatsApp">
              <i className="bi bi-whatsapp text-success" />
            </a>
          )}
          <Button variant="outline-primary" onClick={onAddFollowUp}>
            <i className="bi bi-alarm me-1" />
            {t('tasks.add')}
          </Button>
          <Link to={`/clients/${client.id}/edit`} className="btn btn-light">
            <i className="bi bi-pencil me-1" />
            {t('common.edit')}
          </Link>
          {isAdmin && (
            <Button variant="light" className="text-danger" onClick={onDelete} title={t('common.delete')}>
              <i className="bi bi-trash3" />
            </Button>
          )}
        </div>
      </div>

      {next && (
        <div className={`mt-3 p-2 px-3 rounded-3 d-flex flex-wrap align-items-center gap-2 ${next.isOverdue ? 'bg-danger-subtle text-danger-emphasis' : 'bg-primary-subtle text-primary-emphasis'}`}>
          <i className="bi bi-alarm" />
          <span className="fw-semibold">{t('clients.nextFollowUp')}:</span>
          <span>{next.title}</span>
          <span className="small">
            — {formatDateTime(next.dueAt)} ({fromNow(next.dueAt)})
          </span>
        </div>
      )}

      <hr className="my-3" />
      <Row className="g-3">
        <Stat icon="check2-square" label={t('clients.stats.pendingTasks')} value={s.pendingTasks ?? 0} />
        <Stat icon="chat-square-text" label={t('clients.stats.notes')} value={s.notesCount ?? 0} />
        <Stat icon="wallet2" label={t('clients.stats.remaining')} value={formatMoney(s.remainingAmount || 0)} />
        <Stat
          icon="exclamation-triangle"
          label={t('clients.stats.overdue')}
          value={formatMoney(s.overdueAmount || 0)}
          tone={s.overdueAmount > 0 ? 'danger' : ''}
        />
      </Row>
    </div>
  )
}
