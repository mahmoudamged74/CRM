import { useEffect, useState } from 'react'
import { Alert, Button, Col, Form, Modal, Row, Spinner } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'
import { usersApi } from '@/api'
import { getErrorMessage, getFieldErrors } from '@/api/client'
import { errorText, requiredErrors } from '@/utils/forms'
import { isBlank, isEmail } from '@/utils/validators'
import { clearUsersLookup } from '@/hooks/useUsersLookup'
import { ROLE_ICON } from '@/utils/constants'
import AppSelect from '@/components/common/AppSelect'
import PasswordField from './PasswordField'

const empty = { name: '', email: '', phone: '', role: 'employee', password: '' }

/** Admin creates an account (email + password) for an employee, or edits an existing user. */
export default function UserFormModal({ show, onHide, user, onSaved }) {
  const { t } = useTranslation()
  const [v, setV] = useState(empty)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [createdCredentials, setCreatedCredentials] = useState(null)

  useEffect(() => {
    if (show) {
      setErrors({})
      setCreatedCredentials(null)
      setV(user ? { name: user.name, email: user.email, phone: user.phone || '', role: user.role, password: '' } : empty)
    }
  }, [show, user])

  const set = (key) => (e) => setV((s) => ({ ...s, [key]: e?.target ? e.target.value : e }))
  const err = (k) => errorText(t, errors, k)

  const submit = async (e) => {
    e.preventDefault()
    const errs = requiredErrors(v, user ? ['name', 'email'] : ['name', 'email', 'password'])
    if (!isBlank(v.email) && !isEmail(v.email)) errs.email = 'invalid_email'
    if (!user && v.password && v.password.length < 8) errs.password = 'min_8'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setSaving(true)
    try {
      if (user) {
        const { password, ...payload } = v // eslint-disable-line no-unused-vars
        await usersApi.update(user.id, payload)
        toast.success(t('users.updated'))
        onHide()
      } else {
        await usersApi.create(v)
        toast.success(t('users.created'))
        setCreatedCredentials({ email: v.email, password: v.password })
      }
      clearUsersLookup()
      onSaved?.()
    } catch (error) {
      setErrors(getFieldErrors(error))
      toast.error(getErrorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const copy = () => {
    navigator.clipboard?.writeText(`${t('auth.email')}: ${createdCredentials.email}\n${t('auth.password')}: ${createdCredentials.password}`)
    toast.info(t('common.copied'))
  }

  if (createdCredentials) {
    return (
      <Modal show={show} onHide={onHide} centered>
        <Modal.Header closeButton>
          <Modal.Title>{t('users.accountCreated')}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Alert variant="success" className="small">{t('users.shareCredentials')}</Alert>
          <div className="border rounded-3 p-3 bg-body-tertiary" dir="ltr">
            <div><span className="text-muted-2">Email:</span> <strong>{createdCredentials.email}</strong></div>
            <div><span className="text-muted-2">Password:</span> <strong>{createdCredentials.password}</strong></div>
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="light" onClick={copy}>
            <i className="bi bi-clipboard me-1" />
            {t('common.copy')}
          </Button>
          <Button onClick={onHide}>{t('common.done')}</Button>
        </Modal.Footer>
      </Modal>
    )
  }

  return (
    <Modal show={show} onHide={onHide} centered>
      <Form onSubmit={submit} noValidate>
        <Modal.Header closeButton>
          <Modal.Title>{user ? t('users.edit') : t('users.add')}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Row className="g-3">
            <Col xs={12}>
              <Form.Label>{t('users.fields.name')}</Form.Label>
              <Form.Control value={v.name} onChange={set('name')} isInvalid={!!err('name')} />
              <Form.Control.Feedback type="invalid">{err('name')}</Form.Control.Feedback>
            </Col>
            <Col sm={6}>
              <Form.Label>{t('users.fields.email')}</Form.Label>
              <Form.Control type="email" dir="ltr" value={v.email} onChange={set('email')} isInvalid={!!err('email')} autoComplete="off" />
              <Form.Control.Feedback type="invalid">{err('email')}</Form.Control.Feedback>
            </Col>
            <Col sm={6}>
              <Form.Label>{t('users.fields.phone')}</Form.Label>
              <Form.Control type="tel" dir="ltr" value={v.phone} onChange={set('phone')} />
            </Col>
            <Col sm={6}>
              <Form.Label>{t('users.fields.role')}</Form.Label>
              <AppSelect
                value={v.role}
                onChange={set('role')}
                isInvalid={!!err('role')}
                options={['employee', 'admin'].map((r) => ({ value: r, label: t(`users.roles.${r}`), icon: ROLE_ICON[r] }))}
              />
              {err('role') && <div className="invalid-feedback d-block">{err('role')}</div>}
            </Col>
            {!user && (
              <Col sm={6}>
                <Form.Label>{t('users.fields.password')}</Form.Label>
                <PasswordField value={v.password} onChange={set('password')} isInvalid={!!err('password')} feedback={err('password')} />
              </Col>
            )}
            <Col xs={12}>
              <div className="small text-muted-2">
                <i className="bi bi-info-circle me-1" />
                {v.role === 'admin' ? t('users.roleHints.admin') : t('users.roleHints.employee')}
              </div>
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="light" onClick={onHide}>{t('common.cancel')}</Button>
          <Button type="submit" disabled={saving}>
            {saving && <Spinner size="sm" className="me-1" />}
            {user ? t('common.save') : t('users.createAccount')}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
