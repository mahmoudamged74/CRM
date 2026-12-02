import { useState } from 'react'
import { Button, Modal, Spinner } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'

/** Confirmation dialog. `onConfirm` may return a promise — the button shows a spinner meanwhile. */
export default function ConfirmModal({
  show,
  onHide,
  onConfirm,
  title,
  message,
  confirmText,
  variant = 'danger',
}) {
  const { t } = useTranslation()
  const [busy, setBusy] = useState(false)

  const handleConfirm = async () => {
    setBusy(true)
    try {
      await onConfirm()
      onHide()
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal show={show} onHide={busy ? undefined : onHide} centered size="sm">
      <Modal.Body className="p-4 text-center">
        <div className={`type-icon mx-auto mb-3 ${variant === 'danger' ? 'danger' : ''}`} style={{ width: '3rem', height: '3rem' }}>
          <i className={`bi ${variant === 'danger' ? 'bi-trash3' : 'bi-question-lg'} fs-5`} />
        </div>
        <h6 className="fw-semibold">{title || t('common.areYouSure')}</h6>
        {message && <p className="text-muted-2 small mb-0">{message}</p>}
      </Modal.Body>
      <Modal.Footer className="border-0 pt-0 px-4 pb-4 d-flex gap-2">
        <Button variant="light" className="flex-fill" onClick={onHide} disabled={busy}>
          {t('common.cancel')}
        </Button>
        <Button variant={variant} className="flex-fill" onClick={handleConfirm} disabled={busy}>
          {busy && <Spinner size="sm" className="me-1" />}
          {confirmText || t('common.delete')}
        </Button>
      </Modal.Footer>
    </Modal>
  )
}
