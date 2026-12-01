import { useEffect, useState } from 'react'
import { Button, Card, Col, Form, Row, Spinner } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'
import { clientsApi } from '@/api'
import { CLIENT_SOURCES, CLIENT_SOURCE_ICON, CLIENT_STATUSES, CLIENT_STATUS_COLOR } from '@/utils/constants'
import AppSelect from '@/components/common/AppSelect'
import { errorText, requiredErrors } from '@/utils/forms'
import { isBlank, isEmail } from '@/utils/validators'
import UserSelect from '@/components/common/UserSelect'
import TagsInput from '@/components/common/TagsInput'
import ContactsEditor from './ContactsEditor'

export const emptyClient = (userId) => ({
  type: 'individual',
  name: '',
  phone: '',
  secondaryPhone: '',
  email: '',
  city: '',
  address: '',
  nationalId: '',
  jobTitle: '',
  industry: '',
  commercialRegister: '',
  taxNumber: '',
  website: '',
  contacts: [],
  status: 'lead',
  source: 'referral',
  assignedToId: userId,
  tags: [],
  description: '',
})

export const clientToForm = (client) => {
  const base = emptyClient('')
  const form = Object.fromEntries(Object.keys(base).map((k) => [k, client[k] ?? base[k]]))
  form.assignedToId = client.assignedTo?.id || ''
  return form
}

function validate(v) {
  const e = requiredErrors(v, ['name', 'phone'])
  if (!isBlank(v.email) && !isEmail(v.email)) e.email = 'invalid_email'
  if (v.type === 'company' && v.contacts.some((c) => isBlank(c.name))) e.contacts = 'contact_name_required'
  return e
}

function TypeOption({ active, icon, title, text, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-100 text-start border rounded-3 p-3 d-flex gap-3 align-items-center bg-white ${active ? 'border-primary shadow-sm' : ''}`}
      style={active ? { outline: '2px solid var(--brand)', outlineOffset: -1 } : undefined}
    >
      <span className={`type-icon ${active ? '' : 'bg-body-tertiary text-muted-2'}`}>
        <i className={`bi bi-${icon}`} />
      </span>
      <span>
        <span className="fw-semibold d-block">{title}</span>
        <span className="small text-muted-2">{text}</span>
      </span>
    </button>
  )
}

const NO_ERRORS = {}

export default function ClientForm({ initial, onSubmit, onCancel, serverErrors = NO_ERRORS, saving }) {
  const { t } = useTranslation()
  const [v, setV] = useState(initial)
  const [errors, setErrors] = useState({})
  const [tagSuggestions, setTagSuggestions] = useState([])

  useEffect(() => {
    clientsApi.tags().then((res) => setTagSuggestions(res.data)).catch(() => {})
  }, [])
  useEffect(() => setErrors(serverErrors), [serverErrors])

  const set = (key) => (e) => setV((s) => ({ ...s, [key]: e?.target ? e.target.value : e }))
  const err = (k) => errorText(t, errors, k)
  const isCompany = v.type === 'company'

  const submit = (e) => {
    e.preventDefault()
    const errs = validate(v)
    setErrors(errs)
    if (Object.keys(errs).length) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    const payload = { ...v, contacts: isCompany ? v.contacts.map(({ key, ...c }) => c) : [] } // eslint-disable-line no-unused-vars
    onSubmit(payload)
  }

  const field = (key, { label, type = 'text', ltr = false, required = false, col = 6, ...rest } = {}) => (
    <Col md={col}>
      <Form.Label>
        {label || t(`clients.fields.${key}`)}
        {required && <span className="text-danger"> *</span>}
      </Form.Label>
      <Form.Control type={type} dir={ltr ? 'ltr' : undefined} value={v[key]} onChange={set(key)} isInvalid={!!err(key)} {...rest} />
      <Form.Control.Feedback type="invalid">{err(key)}</Form.Control.Feedback>
    </Col>
  )

  return (
    <Form onSubmit={submit} noValidate>
      <Card className="mb-4">
        <Card.Header>{t('clients.sections.type')}</Card.Header>
        <Card.Body>
          <Row className="g-3">
            <Col sm={6}>
              <TypeOption
                active={!isCompany}
                icon="person"
                title={t('clients.types.individual')}
                text={t('clients.typeHints.individual')}
                onClick={() => setV((s) => ({ ...s, type: 'individual' }))}
              />
            </Col>
            <Col sm={6}>
              <TypeOption
                active={isCompany}
                icon="building"
                title={t('clients.types.company')}
                text={t('clients.typeHints.company')}
                onClick={() => setV((s) => ({ ...s, type: 'company' }))}
              />
            </Col>
          </Row>
        </Card.Body>
      </Card>

      <Card className="mb-4">
        <Card.Header>{t('clients.sections.basic')}</Card.Header>
        <Card.Body>
          <Row className="g-3">
            {field('name', { label: isCompany ? t('clients.fields.companyName') : t('clients.fields.fullName'), required: true, col: 12 })}
            {field('phone', { type: 'tel', ltr: true, required: true })}
            {field('secondaryPhone', { type: 'tel', ltr: true })}
            {field('email', { type: 'email', ltr: true })}
            {field('city')}
            {field('address', { col: 12 })}
            {!isCompany && (
              <>
                {field('jobTitle')}
                {field('nationalId', { ltr: true })}
              </>
            )}
            {isCompany && (
              <>
                {field('industry')}
                {field('website', { ltr: true, placeholder: 'https://' })}
                {field('commercialRegister', { ltr: true })}
                {field('taxNumber', { ltr: true })}
              </>
            )}
          </Row>
        </Card.Body>
      </Card>

      {isCompany && (
        <Card className="mb-4">
          <Card.Header>{t('clients.sections.contacts')}</Card.Header>
          <Card.Body>
            <ContactsEditor value={v.contacts} onChange={set('contacts')} error={err('contacts')} />
          </Card.Body>
        </Card>
      )}

      <Card className="mb-4">
        <Card.Header>{t('clients.sections.crm')}</Card.Header>
        <Card.Body>
          <Row className="g-3">
            <Col md={4}>
              <Form.Label>{t('clients.fields.status')}</Form.Label>
              <AppSelect
                value={v.status}
                onChange={set('status')}
                options={CLIENT_STATUSES.map((s) => ({ value: s, label: t(`clients.statuses.${s}`), dot: CLIENT_STATUS_COLOR[s] }))}
              />
            </Col>
            <Col md={4}>
              <Form.Label>{t('clients.fields.source')}</Form.Label>
              <AppSelect
                value={v.source}
                onChange={set('source')}
                options={CLIENT_SOURCES.map((s) => ({ value: s, label: t(`clients.sources.${s}`), icon: CLIENT_SOURCE_ICON[s] }))}
              />
            </Col>
            <Col md={4}>
              <Form.Label>{t('clients.fields.assignedTo')}</Form.Label>
              <UserSelect value={v.assignedToId} onChange={set('assignedToId')} />
            </Col>
            <Col xs={12}>
              <Form.Label>{t('clients.fields.tags')}</Form.Label>
              <TagsInput value={v.tags} onChange={set('tags')} suggestions={tagSuggestions} />
            </Col>
            <Col xs={12}>
              <Form.Label>{t('clients.fields.description')}</Form.Label>
              <Form.Control as="textarea" rows={3} value={v.description} onChange={set('description')} placeholder={t('clients.descriptionPlaceholder')} />
            </Col>
          </Row>
        </Card.Body>
      </Card>

      <div className="d-flex gap-2 justify-content-end">
        <Button variant="light" onClick={onCancel}>
          {t('common.cancel')}
        </Button>
        <Button type="submit" disabled={saving} className="px-4">
          {saving && <Spinner size="sm" className="me-1" />}
          {t('common.save')}
        </Button>
      </div>
    </Form>
  )
}
