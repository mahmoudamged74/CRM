import { useState } from 'react'
import { Button, Spinner } from 'react-bootstrap'
import { useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/context/AuthContext'
import { getErrorMessage } from '@/api/client'
import Logo, { LogoMark } from '@/components/common/Logo'

const DEMO = import.meta.env.VITE_USE_MOCK_API === 'true'
const DEMO_ACCOUNTS = [
  { role: 'admin', icon: 'shield-check', email: 'admin@crm.app', password: 'Admin@123' },
  { role: 'employee', icon: 'person', email: 'sara@crm.app', password: 'Employee@123' },
]

function AuthField({ id, label, icon, error, children, end }) {
  return (
    <div className="auth-field">
      <label htmlFor={id} className="form-label">
        {label}
      </label>
      <div className={`auth-input ${error ? 'is-invalid' : ''}`}>
        <i className={`bi bi-${icon} auth-input-icon`} />
        {children}
        {end}
      </div>
    </div>
  )
}

export default function LoginPage() {
  const { t, i18n } = useTranslation()
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (!email.trim() || !password) return setError(t('auth.fillAll'))
    setLoading(true)
    setError(null)
    try {
      await login(email.trim(), password)
      navigate(location.state?.from?.pathname || '/dashboard', { replace: true })
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const switchLanguage = () => i18n.changeLanguage(i18n.language === 'ar' ? 'en' : 'ar')

  return (
    <div className="auth-page">
      <aside className="auth-aside">
        <Logo size={44} light />
        <div>
          <h2 className="mb-4">{t('auth.heroTitle')}</h2>
          {[
            ['person-vcard', 'feature1'],
            ['alarm', 'feature2'],
            ['cash-coin', 'feature3'],
          ].map(([icon, key]) => (
            <div key={key} className="auth-feature">
              <span className="auth-feature-icon">
                <i className={`bi bi-${icon}`} />
              </span>
              <span>{t(`auth.${key}`)}</span>
            </div>
          ))}
        </div>
        <div className="small" style={{ color: 'var(--sidebar-muted)' }}>
          © {new Date().getFullYear()} {t('app.name')}
        </div>
      </aside>

      <main className="auth-form-wrap">
        <button type="button" className="auth-lang" onClick={switchLanguage} title={t('common.switchLanguage')}>
          <i className="bi bi-translate" />
          {i18n.language === 'ar' ? 'English' : 'العربية'}
        </button>

        <div className="auth-card">
          <div className="auth-card-head">
            <span className="auth-card-logo">
              <LogoMark size={52} />
            </span>
            <h1>{t('auth.welcome')}</h1>
            <p>{t('auth.subtitle')}</p>
          </div>

          {error && (
            <div className="auth-alert" role="alert">
              <i className="bi bi-exclamation-circle-fill" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={submit} noValidate className="auth-form">
            <AuthField id="email" label={t('auth.email')} icon="envelope" error={!!error && !email.trim()}>
              <input
                id="email"
                type="email"
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
                placeholder="name@company.com"
                autoFocus
              />
            </AuthField>

            <AuthField
              id="password"
              label={t('auth.password')}
              icon="lock"
              error={!!error && !password}
              end={
                <button
                  type="button"
                  className="auth-input-action"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={t('auth.togglePassword')}
                  title={t('auth.togglePassword')}
                >
                  <i className={`bi bi-${showPassword ? 'eye-slash' : 'eye'}`} />
                </button>
              }
            >
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                placeholder="••••••••"
              />
            </AuthField>

            <Button type="submit" className="auth-submit" disabled={loading}>
              {loading ? <Spinner size="sm" /> : <i className="bi bi-box-arrow-in-left flip-rtl d-inline-block" />}
              <span>{t('auth.login')}</span>
            </Button>
          </form>

          <div className="auth-note">
            <i className="bi bi-shield-lock" />
            <span>{t('auth.noSignupHint')}</span>
          </div>

          {DEMO && (
            <div className="auth-demo">
              <div className="auth-demo-title">
                <span>{t('auth.demoAccounts')}</span>
              </div>
              <div className="auth-demo-list">
                {DEMO_ACCOUNTS.map((a) => (
                  <button
                    key={a.role}
                    type="button"
                    className={`auth-demo-item ${email === a.email ? 'active' : ''}`}
                    onClick={() => {
                      setEmail(a.email)
                      setPassword(a.password)
                      setError(null)
                    }}
                  >
                    <span className="auth-demo-icon">
                      <i className={`bi bi-${a.icon}`} />
                    </span>
                    <span className="min-w-0 text-start">
                      <span className="d-block fw-semibold">{t(`users.roles.${a.role}`)}</span>
                      <span className="d-block small text-muted-2 text-truncate" dir="ltr">
                        {a.email}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="auth-footer d-lg-none">
          <Logo size={28} />
        </div>
      </main>
    </div>
  )
}
