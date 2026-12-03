import { useEffect, useState } from 'react'
import { Button, Form, InputGroup, Modal, Spinner } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'
import dayjs from 'dayjs'
import { installmentsApi, plansApi } from '@/api'
import { getErrorMessage, getFieldErrors } from '@/api/client'
import { errorText } from '@/utils/forms'
import DatePicker from '@/components/common/DatePicker'
import RiyalSign from '@/components/common/RiyalSign'

/**
 * Add a payment to an existing plan (`plan`) or edit one installment (`installment`):
 * amount, due date and note. The plan total follows the change.
 */
export default function EditInstallmentModal({ show, onHide, installment, plan, onSaved }) {
  const { t } = useTranslation()
  const isAdd = !installment
  const [v, setV] = useState({ amount: '', dueDate: '', note: '' })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!show) return
    setErrors({})
    if (installment) {
      setV({ amount: installment.amount, dueDate: installment.dueDate, note: installment.note || '' })
    } else {
      // default date: one month after the last installment of the plan
      const last = plan?.installments?.map((i) => i.dueDate).sort().at(-1)
      setV({ amount: '', dueDate: (last ? dayjs(last).add(1, 'month') : dayjs()).format('YYYY-MM-DD'), note: '' })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, installment?.id, plan?.id])

  if (!installment && !plan) return null

  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    const amount = Number(v.amount)
    if (isAdd && !(amount > 0)) errs.amount = 'positive'
    if (!isAdd && (!(amount > 0) || amount < installment.paidAmount)) errs.amount = 'less_than_paid'
    if (!v.dueDate) errs.dueDate = 'required'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setSaving(true)
    try {
      const payload = { amount, dueDate: v.dueDate, note: v.note.trim() }
      if (isAdd) await plansApi.addInstallment(plan.id, payload)
      else await installmentsApi.update(installment.id, payload)
      toast.success(isAdd ? t('installments.paymentAdded') : t('common.saved'))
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
    <Modal show={show} onHide={onHide} centered>
      <Form onSubmit={submit} noValidate>
        <Modal.Header closeButton>
          <Modal.Title>{isAdd ? t('installments.addPaymentToPlan') : t('installments.editInstallment')}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {isAdd && <div className="p-2 px-3 rounded-3 bg-body-tertiary small mb-3">{plan.title}</div>}
          <Form.Group className="mb-3">
            <Form.Label>{t('installments.fields.amount')}</Form.Label>
            <InputGroup hasValidation>
              <Form.Control
                type="number"
                step="0.01"
                min="0"
                value={v.amount}
                onChange={(e) => setV((s) => ({ ...s, amount: e.target.value }))}
                isInvalid={!!errors.amount}
                autoFocus={isAdd}
              />
              <InputGroup.Text>
                <RiyalSign />
              </InputGroup.Text>
              <Form.Control.Feedback type="invalid">{errorText(t, errors, 'amount')}</Form.Control.Feedback>
            </InputGroup>
            <Form.Text>{isAdd ? t('installments.addPaymentHint') : t('installments.editAmountHint')}</Form.Text>
          </Form.Group>
          <Form.Group className="mb-3">
            <Form.Label>{t('installments.fields.dueDate')}</Form.Label>
            <DatePicker value={v.dueDate} onChange={(d) => setV((s) => ({ ...s, dueDate: d }))} isInvalid={!!errors.dueDate} />
            {errors.dueDate && <div className="invalid-feedback d-block">{errorText(t, errors, 'dueDate')}</div>}
          </Form.Group>
          <Form.Group>
            <Form.Label>
              {t('installments.fields.note')} <span className="text-muted-2 fw-normal">({t('common.optional')})</span>
            </Form.Label>
            <Form.Control
              value={v.note}
              onChange={(e) => setV((s) => ({ ...s, note: e.target.value }))}
              placeholder={t('installments.paymentNotePlaceholder')}
            />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="light" onClick={onHide}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" disabled={saving}>
            {saving && <Spinner size="sm" className="me-1" />}
            {isAdd ? t('installments.addPayment') : t('common.save')}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
