import { useEffect, useState } from 'react'
import { Button, Form, Modal, Spinner } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'
import { installmentsApi } from '@/api'
import { getErrorMessage, getFieldErrors } from '@/api/client'
import { errorText } from '@/utils/forms'
import DatePicker from '@/components/common/DatePicker'

/** Change the due date / amount of a single installment. */
export default function EditInstallmentModal({ show, onHide, installment, onSaved }) {
  const { t } = useTranslation()
  const [v, setV] = useState({ amount: '', dueDate: '' })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (show && installment) {
      setErrors({})
      setV({ amount: installment.amount, dueDate: installment.dueDate })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, installment?.id])

  if (!installment) return null

  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!(Number(v.amount) > 0) || Number(v.amount) < installment.paidAmount) errs.amount = 'less_than_paid'
    if (!v.dueDate) errs.dueDate = 'required'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setSaving(true)
    try {
      await installmentsApi.update(installment.id, { amount: Number(v.amount), dueDate: v.dueDate })
      toast.success(t('common.saved'))
      onSaved?.()
      onHide()
    } catch (error) {
      setErrors(getFieldErrors(error))
      toast.error(getErrorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered size="sm">
      <Form onSubmit={submit} noValidate>
        <Modal.Header closeButton>
          <Modal.Title>{t('installments.editInstallment')}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form.Group className="mb-3">
            <Form.Label>{t('installments.fields.dueDate')}</Form.Label>
            <DatePicker value={v.dueDate} onChange={(d) => setV((s) => ({ ...s, dueDate: d }))} isInvalid={!!errors.dueDate} />
          </Form.Group>
          <Form.Group>
            <Form.Label>{t('installments.fields.amount')}</Form.Label>
            <Form.Control type="number" step="0.01" value={v.amount} onChange={(e) => setV({ ...v, amount: e.target.value })} isInvalid={!!errors.amount} />
            <Form.Control.Feedback type="invalid">{errorText(t, errors, 'amount')}</Form.Control.Feedback>
            <Form.Text>{t('installments.editAmountHint')}</Form.Text>
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="light" onClick={onHide}>{t('common.cancel')}</Button>
          <Button type="submit" disabled={saving}>
            {saving && <Spinner size="sm" className="me-1" />}
            {t('common.save')}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
