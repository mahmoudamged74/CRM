import { useState } from 'react'
import { Button, Card, Col, Form, Row, Spinner } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'
import { authApi } from '@/api'
import { getErrorMessage, getFieldErrors } from '@/api/client'
import { useAuth } from '@/context/AuthContext'
import { errorText } from '@/utils/forms'
import PageHeader from '@/components/common/PageHeader'
import Avatar from '@/components/common/Avatar'
import PasswordField from '@/components/users/PasswordField'

export default function ProfilePage() {
  const { t } = useTranslation()
  const { user, setUser } = useAuth()
  const [profile, setProfile] = useState({ name: user.name, phone: user.phone || '' })
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' })
  const [pwErrors, setPwErrors] = useState({})
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingPw, setSavingPw] = useState(false)

  const saveProfile = async (e) => {
    e.preventDefault()
    if (!profile.name.trim()) return
    setSavingProfile(true)
    try {
      const res = await authApi.updateProfile(profile)
      setUser(res.data)
      toast.success(t('common.saved'))
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setSavingProfile(false)
    }
  }

  const savePassword = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!pw.currentPassword) errs.currentPassword = 'required'
    if (pw.newPassword.length < 8) errs.newPassword = 'min_8'
    if (pw.newPassword !== pw.confirm) errs.confirm = 'password_mismatch'
    setPwErrors(errs)
    if (Object.keys(errs).length) return
    setSavingPw(true)
    try {
      await authApi.changePassword({ currentPassword: pw.currentPassword, newPassword: pw.newPassword })
      toast.success(t('profile.passwordChanged'))
      setPw({ currentPassword: '', newPassword: '', confirm: '' })
    } catch (err) {
      setPwErrors(getFieldErrors(err))
      toast.error(getErrorMessage(err))
    } finally {
      setSavingPw(false)
    }
  }

  return (
    <div style={{ maxWidth: '51.25rem' }} className="mx-auto">
      <PageHeader icon="person-circle" title={t('profile.title')} subtitle={user.email} />
      <Card className="mb-4">
        <Card.Body className="d-flex align-items-center gap-3">
          <Avatar name={user.name} size="lg" tone="brand" />
          <div>
            <div className="fw-semibold fs-5">{user.name}</div>
            <div className="text-muted-2 small" dir="ltr" style={{ textAlign: 'start' }}>{user.email}</div>
            <span className="badge bg-primary-subtle text-primary-emphasis mt-1">{t(`users.roles.${user.role}`)}</span>
          </div>
        </Card.Body>
      </Card>

      <Row className="g-4">
        <Col lg={6}>
          <Card className="h-100">
            <Card.Header>{t('profile.info')}</Card.Header>
            <Card.Body>
              <Form onSubmit={saveProfile}>
                <Form.Group className="mb-3">
                  <Form.Label>{t('users.fields.name')}</Form.Label>
                  <Form.Control value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} isInvalid={!profile.name.trim()} />
                </Form.Group>
                <Form.Group className="mb-3">
                  <Form.Label>{t('users.fields.phone')}</Form.Label>
                  <Form.Control dir="ltr" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
                </Form.Group>
                <Form.Group className="mb-3">
                  <Form.Label>{t('users.fields.email')}</Form.Label>
                  <Form.Control dir="ltr" value={user.email} disabled />
                  <Form.Text>{t('profile.emailHint')}</Form.Text>
                </Form.Group>
                <Button type="submit" disabled={savingProfile}>
                  {savingProfile && <Spinner size="sm" className="me-1" />}
                  {t('common.save')}
                </Button>
              </Form>
            </Card.Body>
          </Card>
        </Col>
        <Col lg={6}>
          <Card className="h-100">
            <Card.Header>{t('profile.changePassword')}</Card.Header>
            <Card.Body>
              <Form onSubmit={savePassword} noValidate>
                <Form.Group className="mb-3">
                  <Form.Label>{t('profile.currentPassword')}</Form.Label>
                  <PasswordField withGenerate={false} value={pw.currentPassword} onChange={(v) => setPw({ ...pw, currentPassword: v })} isInvalid={!!pwErrors.currentPassword} feedback={errorText(t, pwErrors, 'currentPassword')} autoComplete="current-password" />
                </Form.Group>
                <Form.Group className="mb-3">
                  <Form.Label>{t('profile.newPassword')}</Form.Label>
                  <PasswordField withGenerate={false} value={pw.newPassword} onChange={(v) => setPw({ ...pw, newPassword: v })} isInvalid={!!pwErrors.newPassword} feedback={errorText(t, pwErrors, 'newPassword')} />
                </Form.Group>
                <Form.Group className="mb-3">
                  <Form.Label>{t('profile.confirmPassword')}</Form.Label>
                  <PasswordField withGenerate={false} value={pw.confirm} onChange={(v) => setPw({ ...pw, confirm: v })} isInvalid={!!pwErrors.confirm} feedback={errorText(t, pwErrors, 'confirm')} />
                </Form.Group>
                <Button type="submit" disabled={savingPw}>
                  {savingPw && <Spinner size="sm" className="me-1" />}
                  {t('profile.updatePassword')}
                </Button>
              </Form>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </div>
  )
}
