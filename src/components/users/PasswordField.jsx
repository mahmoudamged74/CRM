import { useState } from 'react'
import { Button, Form, InputGroup } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'

export function generatePassword(length = 10) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789@#$%'
  const values = crypto.getRandomValues(new Uint32Array(length))
  return Array.from(values, (v) => chars[v % chars.length]).join('')
}

export default function PasswordField({ value, onChange, isInvalid, feedback, withGenerate = true, ...props }) {
  const { t } = useTranslation()
  const [visible, setVisible] = useState(false)
  return (
    <InputGroup hasValidation>
      <Form.Control
        type={visible ? 'text' : 'password'}
        dir="ltr"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        isInvalid={isInvalid}
        autoComplete="new-password"
        {...props}
      />
      <Button variant="light" onClick={() => setVisible((v) => !v)} aria-label={t('auth.togglePassword')}>
        <i className={`bi bi-${visible ? 'eye-slash' : 'eye'}`} />
      </Button>
      {withGenerate && (
        <Button
          variant="light"
          onClick={() => {
            onChange(generatePassword())
            setVisible(true)
          }}
          title={t('users.generatePassword')}
        >
          <i className="bi bi-magic" />
        </Button>
      )}
      <Form.Control.Feedback type="invalid">{feedback}</Form.Control.Feedback>
    </InputGroup>
  )
}
