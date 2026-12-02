import { Card, Col, Row } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'
import { formatDateTime, whatsappLink } from '@/utils/format'
import EmptyState from '@/components/common/EmptyState'
import Avatar from '@/components/common/Avatar'

function Info({ label, value, ltr }) {
  return (
    <Col sm={6} lg={4}>
      <dt>{label}</dt>
      <dd dir={ltr && value ? 'ltr' : undefined} className={ltr ? 'text-start' : ''}>
        {value || <span className="text-muted-2">—</span>}
      </dd>
    </Col>
  )
}

export default function ClientOverview({ client }) {
  const { t } = useTranslation()
  const isCompany = client.type === 'company'
  const f = (k) => t(`clients.fields.${k}`)

  return (
    <Row className="g-4">
      <Col xl={isCompany ? 7 : 12}>
        <Card className="h-100">
          <Card.Header>{t('clients.sections.basic')}</Card.Header>
          <Card.Body>
            <Row as="dl" className="info-grid mb-0">
              <Info label={f('phone')} value={client.phone} ltr />
              <Info label={f('secondaryPhone')} value={client.secondaryPhone} ltr />
              <Info label={f('email')} value={client.email} ltr />
              <Info label={f('city')} value={client.city} />
              <Info label={f('address')} value={client.address} />
              {!isCompany && <Info label={f('jobTitle')} value={client.jobTitle} />}
              {!isCompany && <Info label={f('nationalId')} value={client.nationalId} ltr />}
              {isCompany && <Info label={f('industry')} value={client.industry} />}
              {isCompany && <Info label={f('commercialRegister')} value={client.commercialRegister} ltr />}
              {isCompany && <Info label={f('taxNumber')} value={client.taxNumber} ltr />}
              {isCompany && (
                <Info
                  label={f('website')}
                  ltr
                  value={client.website && <a href={client.website} target="_blank" rel="noreferrer">{client.website}</a>}
                />
              )}
              <Info label={f('source')} value={t(`clients.sources.${client.source}`)} />
              <Info label={t('common.createdAt')} value={`${formatDateTime(client.createdAt)} · ${client.createdBy?.name || ''}`} />
              <Info label={t('common.updatedAt')} value={formatDateTime(client.updatedAt)} />
            </Row>
            {client.description && (
              <>
                <div className="small-label mb-1">{f('description')}</div>
                <div style={{ whiteSpace: 'pre-wrap' }}>{client.description}</div>
              </>
            )}
          </Card.Body>
        </Card>
      </Col>
      {isCompany && (
        <Col xl={5}>
          <Card className="h-100">
            <Card.Header>{t('clients.sections.contacts')}</Card.Header>
            {client.contacts?.length ? (
              client.contacts.map((c) => (
                <div key={c.id} className="list-row align-items-center">
                  <Avatar name={c.name} />
                  <div className="flex-fill min-w-0">
                    <div className="fw-semibold">{c.name}</div>
                    {c.position && <div className="small text-muted-2">{c.position}</div>}
                    <div className="small d-flex flex-wrap column-gap-3">
                      {c.phone && <a href={`tel:${c.phone}`} dir="ltr" className="text-decoration-none">{c.phone}</a>}
                      {c.email && <a href={`mailto:${c.email}`} className="text-decoration-none">{c.email}</a>}
                    </div>
                  </div>
                  {c.phone && (
                    <a className="icon-btn text-success" href={whatsappLink(c.phone)} target="_blank" rel="noreferrer" title="WhatsApp">
                      <i className="bi bi-whatsapp fs-6" />
                    </a>
                  )}
                </div>
              ))
            ) : (
              <EmptyState icon="person-lines-fill" text={t('clients.noContacts')} />
            )}
          </Card>
        </Col>
      )}
    </Row>
  )
}
