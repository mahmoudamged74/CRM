import { useEffect, useState } from 'react'
import { Button, Col, Form, InputGroup, Modal, Row, Spinner } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'
import dayjs from 'dayjs'
import { installmentsApi } from '@/api'
import { getErrorMessage, getFieldErrors } from '@/api/client'
import { PAYMENT_METHODS, PAYMENT_METHOD_ICON } from '@/utils/constants'
import AppSelect from '@/components/common/AppSelect'
import RiyalSign from '@/components/common/RiyalSign'
import DatePicker from '@/components/common/DatePicker'
import { formatDate, formatMoney } from '@/utils/format'
import { errorText } from '@/utils/forms'

/** Record a (full or partial) payment for an installment. */
export default function PaymentModal({ show, onHide, installment, clientName, onPaid }) {
  const { t } = useTranslation()
  const [v, setV] = useState({ amount: '', paidAt: '', method: 'cash', note: '' })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (show && installment) {
      setErrors({})
      setV({ amount: installment.remainingAmount, paidAt: dayjs().format('YYYY-MM-DD'), method: 'cash', note: '' })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, installment?.id])

  if (!installment) return null
  const set = (key) => (e) => setV((s) => ({ ...s, [key]: e.target.value }))
  const err = (k) => errorText(t, errors, k)

  const submit = async (e) => {
    e.preventDefault()
    const amount = Number(v.amount)
    const errs = {}
    if (!(amount > 0)) errs.amount = 'positive'
    else if (amount > installment.remainingAmount) errs.amount = 'exceeds_remaining'
    if (!v.paidAt) errs.paidAt = 'required'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setSaving(true)
    try {
      const res = await installmentsApi.pay(installment.id, { ...v, amount })
      toast.success(t('installments.paymentRecorded'))
      onPaid?.(res.data)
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
          <Modal.Title>{t('installments.recordPayment')}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <div className="p-3 rounded-3 bg-body-tertiary mb-3 small">
            {clientName && <div className="fw-semibold mb-1">{clientName}</div>}
            <div className="d-flex flex-wrap column-gap-3">
              <span>
                {installment.isDownPayment ? t('installments.downPayment') : t('installments.installmentNo', { number: installment.number })}
              </span>
              <span>{t('installments.fields.dueDate')}: {formatDate(installment.dueDate)}</span>
            </div>
            <div className="d-flex flex-wrap column-gap-3 mt-1">
              <span>{t('installments.fields.amount')}: {formatMoney(installment.amount)}</span>
              <span>{t('installments.paid')}: {formatMoney(installment.paidAmount)}</span>
              <span className="fw-semibold">{t('installments.remaining')}: {formatMoney(installment.remainingAmount)}</span>
            </div>
          </div>
          <Row className="g-3">
            <Col sm={6}>
              <Form.Label>{t('installments.fields.paymentAmount')}</Form.Label>
              <InputGroup hasValidation>
                <Form.Control type="number" step="0.01" min="0" value={v.amount} onChange={set('amount')} isInvalid={!!err('amount')} />
                <InputGroup.Text><RiyalSign /></InputGroup.Text>
                <Form.Control.Feedback type="invalid">{err('amount')}</Form.Control.Feedback>
              </InputGroup>
            </Col>
            <Col sm={6}>
              <Form.Label>{t('installments.fields.paidAt')}</Form.Label>
              <DatePicker value={v.paidAt} onChange={(d) => setV((s) => ({ ...s, paidAt: d }))} isInvalid={!!err('paidAt')} align="end" />
            </Col>
            <Col sm={6}>
              <Form.Label>{t('installments.fields.method')}</Form.Label>
              <AppSelect
                value={v.method}
                onChange={(method) => setV((s) => ({ ...s, method }))}
                options={PAYMENT_METHODS.map((m) => ({ value: m, label: t(`installments.methods.${m}`), icon: PAYMENT_METHOD_ICON[m] }))}
              />
            </Col>
            <Col xs={12}>
              <Form.Label>
                {t('installments.fields.note')} <span className="text-muted-2 fw-normal">({t('common.optional')})</span>
              </Form.Label>
              <Form.Control value={v.note} onChange={set('note')} placeholder={t('installments.notePlaceholder')} />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="light" onClick={onHide}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" variant="success" disabled={saving}>
            {saving ? <Spinner size="sm" className="me-1" /> : <i className="bi bi-cash me-1" />}
            {t('installments.confirmPayment')}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
