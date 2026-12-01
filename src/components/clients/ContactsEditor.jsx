import { Button, Col, Form, Row } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'
import { uuid } from '@/utils/id'

const emptyContact = () => ({ id: undefined, key: uuid(), name: '', position: '', phone: '', email: '' })

/** Contact persons of a company client */
export default function ContactsEditor({ value, onChange, error }) {
  const { t } = useTranslation()
  const update = (idx, key, val) => onChange(value.map((c, i) => (i === idx ? { ...c, [key]: val } : c)))

  return (
    <div>
      {value.length === 0 && <div className="small text-muted-2 mb-2">{t('clients.noContacts')}</div>}
      {value.map((c, idx) => (
        <div key={c.id || c.key} className="border rounded-3 p-3 mb-2 position-relative bg-body-tertiary">
          <Row className="g-2">
            <Col md={6} lg={3}>
              <Form.Control
                size="sm"
                placeholder={t('clients.contact.name')}
                value={c.name}
                onChange={(e) => update(idx, 'name', e.target.value)}
                isInvalid={!!error && !c.name.trim()}
              />
            </Col>
            <Col md={6} lg={3}>
              <Form.Control size="sm" placeholder={t('clients.contact.position')} value={c.position} onChange={(e) => update(idx, 'position', e.target.value)} />
            </Col>
            <Col md={6} lg={3}>
              <Form.Control size="sm" dir="ltr" placeholder={t('clients.contact.phone')} value={c.phone} onChange={(e) => update(idx, 'phone', e.target.value)} />
            </Col>
            <Col md={6} lg={3} className="d-flex gap-2">
              <Form.Control size="sm" dir="ltr" type="email" placeholder={t('clients.contact.email')} value={c.email} onChange={(e) => update(idx, 'email', e.target.value)} />
              <Button size="sm" variant="light" className="text-danger" onClick={() => onChange(value.filter((_, i) => i !== idx))} aria-label={t('common.remove')}>
                <i className="bi bi-x-lg" />
              </Button>
            </Col>
          </Row>
        </div>
      ))}
      {error && <div className="invalid-feedback d-block mb-2">{error}</div>}
      <Button size="sm" variant="light" onClick={() => onChange([...value, emptyContact()])}>
        <i className="bi bi-plus-lg me-1" />
        {t('clients.addContact')}
      </Button>
    </div>
  )
}
