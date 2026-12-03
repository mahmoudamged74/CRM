import { useEffect, useMemo, useState } from 'react'
import { Button, Col, Form, InputGroup, Modal, Row, Spinner, Table } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'
import dayjs from 'dayjs'
import { plansApi } from '@/api'
import { getErrorMessage, getFieldErrors } from '@/api/client'
import { PAYMENT_METHODS, PAYMENT_METHOD_ICON, PLAN_FREQUENCIES } from '@/utils/constants'
import AppSelect from '@/components/common/AppSelect'
import RiyalSign from '@/components/common/RiyalSign'
import DatePicker from '@/components/common/DatePicker'
import Segmented from '@/components/common/Segmented'
import { formatDate, formatMoney } from '@/utils/format'
import { errorText } from '@/utils/forms'
import { generateSchedule, round2 } from '@/utils/installments'
import ManualPaymentsEditor, { defaultPaymentRows, validatePayments } from './ManualPaymentsEditor'

const empty = () => ({
  mode: 'auto',
  title: '',
  totalAmount: '',
  notes: '',
  // auto
  downPayment: '',
  downPaymentPaid: true,
  downPaymentMethod: 'cash',
  startDate: dayjs().format('YYYY-MM-DD'),
  installmentsCount: 6,
  frequency: 'monthly',
  firstDueDate: dayjs().add(1, 'month').format('YYYY-MM-DD'),
  // manual
  manual: { rows: defaultPaymentRows(), firstPaid: false, firstPaidMethod: 'cash' },
})

function validate(v) {
  const e = {}
  const total = Number(v.totalAmount)
  if (!v.title.trim()) e.title = 'required'
  if (!(total > 0)) e.totalAmount = 'positive'

  if (v.mode === 'manual') return { ...e, ...validatePayments(v.manual.rows, v.totalAmount) }

  const down = Number(v.downPayment || 0)
  if (down < 0 || down > total) e.downPayment = 'invalid'
  if (!v.startDate) e.startDate = 'required'
  if (round2(total - down) > 0) {
    const count = Number(v.installmentsCount)
    if (!Number.isInteger(count) || count < 1 || count > 120) e.installmentsCount = 'range_1_120'
    if (!v.firstDueDate) e.firstDueDate = 'required'
  }
  return e
}

function toPayload(v) {
  const base = { mode: v.mode, title: v.title.trim(), totalAmount: Number(v.totalAmount), notes: v.notes }
  if (v.mode === 'manual') {
    return {
      ...base,
      payments: v.manual.rows.map((r) => ({ amount: Number(r.amount), dueDate: r.dueDate, note: r.note.trim() })),
      firstPaymentPaid: v.manual.firstPaid,
      firstPaymentMethod: v.manual.firstPaidMethod,
    }
  }
  const hasRest = round2(Number(v.totalAmount || 0) - Number(v.downPayment || 0)) > 0
  return {
    ...base,
    downPayment: Number(v.downPayment || 0),
    downPaymentPaid: v.downPaymentPaid,
    downPaymentMethod: v.downPaymentMethod,
    startDate: v.startDate,
    installmentsCount: hasRest ? Number(v.installmentsCount) : 0,
    frequency: v.frequency,
    firstDueDate: v.firstDueDate,
  }
}

export default function PaymentPlanFormModal({ show, onHide, clientId, onSaved }) {
  const { t } = useTranslation()
  const [v, setV] = useState(empty())
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (show) {
      setV(empty())
      setErrors({})
    }
  }, [show])

  const set = (key) => (e) => setV((s) => ({ ...s, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))
  const err = (k) => errorText(t, errors, k)
  const isManual = v.mode === 'manual'
  const schedule = useMemo(() => (!isManual && Number(v.totalAmount) > 0 ? generateSchedule(v) : []), [v, isManual])
  const hasRest = round2(Number(v.totalAmount || 0) - Number(v.downPayment || 0)) > 0

  const submit = async (e) => {
    e.preventDefault()
    const errs = validate(v)
    setErrors(errs)
    if (Object.keys(errs).length) return
    setSaving(true)
    try {
      const res = await plansApi.create(clientId, toPayload(v))
      toast.success(t('installments.planCreated'))
      onSaved?.(res.data)
      onHide()
    } catch (error) {
      setErrors(getFieldErrors(error))
      toast.error(getErrorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered size="lg">
      <Form onSubmit={submit} noValidate>
        <Modal.Header closeButton>
          <Modal.Title>{t('installments.addPlan')}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {/* mode */}
          <div className="mb-3">
            <Segmented
              value={v.mode}
              onChange={(mode) => {
                setV((s) => ({ ...s, mode }))
                setErrors({})
              }}
              options={[
                { value: 'auto', label: t('installments.modes.auto'), icon: 'magic' },
                { value: 'manual', label: t('installments.modes.manual'), icon: 'list-check' },
              ]}
            />
            <div className="small text-muted-2 mt-2">{isManual ? t('installments.modeHints.manual') : t('installments.modeHints.auto')}</div>
          </div>

          <Row className="g-3">
            <Col sm={isManual ? 7 : 12}>
              <Form.Label>{t('installments.fields.title')}</Form.Label>
              <Form.Control value={v.title} onChange={set('title')} placeholder={t('installments.titlePlaceholder')} isInvalid={!!err('title')} />
              <Form.Control.Feedback type="invalid">{err('title')}</Form.Control.Feedback>
            </Col>
            <Col sm={isManual ? 5 : 6}>
              <Form.Label>{t('installments.fields.totalAmount')}</Form.Label>
              <InputGroup hasValidation>
                <Form.Control type="number" min="0" step="0.01" value={v.totalAmount} onChange={set('totalAmount')} isInvalid={!!err('totalAmount')} />
                <InputGroup.Text><RiyalSign /></InputGroup.Text>
                <Form.Control.Feedback type="invalid">{err('totalAmount')}</Form.Control.Feedback>
              </InputGroup>
            </Col>

            {!isManual && (
              <>
                <Col sm={6}>
                  <Form.Label>{t('installments.fields.startDate')}</Form.Label>
                  <DatePicker value={v.startDate} onChange={(d) => setV((s) => ({ ...s, startDate: d }))} isInvalid={!!err('startDate')} />
                  <Form.Text>{t('installments.startDateHint')}</Form.Text>
                </Col>
                <Col sm={6}>
                  <Form.Label>
                    {t('installments.fields.downPayment')} <span className="text-muted-2 fw-normal">({t('common.optional')})</span>
                  </Form.Label>
                  <InputGroup hasValidation>
                    <Form.Control type="number" min="0" step="0.01" value={v.downPayment} onChange={set('downPayment')} isInvalid={!!err('downPayment')} />
                    <InputGroup.Text><RiyalSign /></InputGroup.Text>
                    <Form.Control.Feedback type="invalid">{err('downPayment')}</Form.Control.Feedback>
                  </InputGroup>
                </Col>
                <Col sm={6} className="d-flex flex-column justify-content-end">
                  {Number(v.downPayment) > 0 && (
                    <div className="d-flex align-items-center gap-2 flex-wrap">
                      <Form.Check type="switch" id="dp-paid" label={t('installments.downPaymentPaid')} checked={v.downPaymentPaid} onChange={set('downPaymentPaid')} />
                      {v.downPaymentPaid && (
                        <AppSelect
                          size="sm"
                          style={{ width: '10.625rem' }}
                          value={v.downPaymentMethod}
                          onChange={(m) => setV((s) => ({ ...s, downPaymentMethod: m }))}
                          options={PAYMENT_METHODS.map((m) => ({ value: m, label: t(`installments.methods.${m}`), icon: PAYMENT_METHOD_ICON[m] }))}
                        />
                      )}
                    </div>
                  )}
                </Col>

                {hasRest && (
                  <>
                    <Col sm={4}>
                      <Form.Label>{t('installments.fields.installmentsCount')}</Form.Label>
                      <Form.Control type="number" min="1" max="120" value={v.installmentsCount} onChange={set('installmentsCount')} isInvalid={!!err('installmentsCount')} />
                      <Form.Control.Feedback type="invalid">{err('installmentsCount')}</Form.Control.Feedback>
                    </Col>
                    <Col sm={4}>
                      <Form.Label>{t('installments.fields.frequency')}</Form.Label>
                      <AppSelect
                        value={v.frequency}
                        onChange={(f) => setV((s) => ({ ...s, frequency: f }))}
                        options={PLAN_FREQUENCIES.map((f) => ({ value: f, label: t(`installments.frequencies.${f}`), icon: 'arrow-repeat' }))}
                      />
                    </Col>
                    <Col sm={4}>
                      <Form.Label>{t('installments.fields.firstDueDate')}</Form.Label>
                      <DatePicker value={v.firstDueDate} onChange={(d) => setV((s) => ({ ...s, firstDueDate: d }))} isInvalid={!!err('firstDueDate')} />
                    </Col>
                  </>
                )}
              </>
            )}

            {isManual && (
              <Col xs={12}>
                <Form.Label>{t('installments.paymentsList')}</Form.Label>
                <ManualPaymentsEditor
                  value={v.manual}
                  onChange={(manual) => setV((s) => ({ ...s, manual }))}
                  totalAmount={v.totalAmount}
                  errors={errors}
                />
              </Col>
            )}

            <Col xs={12}>
              <Form.Label>
                {t('installments.fields.notes')} <span className="text-muted-2 fw-normal">({t('common.optional')})</span>
              </Form.Label>
              <Form.Control as="textarea" rows={2} value={v.notes} onChange={set('notes')} />
            </Col>
          </Row>

          {schedule.length > 0 && (
            <div className="mt-4">
              <div className="fw-semibold mb-2">
                <i className="bi bi-table me-1" />
                {t('installments.schedulePreview')}
              </div>
              <div className="border rounded-3 overflow-auto" style={{ maxHeight: '15rem' }}>
                <Table size="sm" className="mb-0">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>{t('installments.fields.dueDate')}</th>
                      <th className="text-end">{t('installments.fields.amount')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {schedule.map((row) => (
                      <tr key={row.number}>
                        <td>{row.isDownPayment ? t('installments.downPayment') : row.number}</td>
                        <td>{formatDate(row.dueDate)}</td>
                        <td className="text-end">{formatMoney(row.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="light" onClick={onHide}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" disabled={saving}>
            {saving && <Spinner size="sm" className="me-1" />}
            {t('installments.createPlan')}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
