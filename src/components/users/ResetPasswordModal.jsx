import { useEffect, useState } from 'react'
import { Button, Form, Modal, Spinner } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'
import { usersApi } from '@/api'
import { getErrorMessage } from '@/api/client'
import PasswordField, { generatePassword } from './PasswordField'

export default function ResetPasswordModal({ show, onHide, user }) {
  const { t } = useTranslation()
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (show) {
      setPassword(generatePassword())
      setError(null)
    }
  }, [show])

  const submit = async (e) => {
    e.preventDefault()
    if (password.length < 8) return setError(t('validation.min_8'))
    setSaving(true)
    try {
      await usersApi.resetPassword(user.id, password)
      navigator.clipboard?.writeText(password)
      toast.success(t('users.passwordReset'))
      onHide()
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered>
      <Form onSubmit={submit} noValidate>
        <Modal.Header closeButton>
          <Modal.Title>{t('users.resetPassword')}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p className="small text-muted-2">{t('users.resetPasswordHint', { name: user?.name })}</p>
          <Form.Label>{t('users.fields.newPassword')}</Form.Label>
          <PasswordField value={password} onChange={setPassword} isInvalid={!!error} feedback={error} />
        </Modal.Body>
        <Modal.Footer>
          <Button variant="light" onClick={onHide}>{t('common.cancel')}</Button>
          <Button type="submit" disabled={saving}>
            {saving && <Spinner size="sm" className="me-1" />}
            {t('users.resetAndCopy')}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
