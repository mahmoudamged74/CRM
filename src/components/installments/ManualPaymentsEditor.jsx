import { Button, Form, InputGroup } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'
import dayjs from 'dayjs'
import { PAYMENT_METHODS, PAYMENT_METHOD_ICON } from '@/utils/constants'
import { formatMoney } from '@/utils/format'
import { errorText } from '@/utils/forms'
import { round2 } from '@/utils/installments'
import { uuid } from '@/utils/id'
import AppSelect from '@/components/common/AppSelect'
import DatePicker from '@/components/common/DatePicker'
import RiyalSign from '@/components/common/RiyalSign'

export const newPaymentRow = (over = {}) => ({ key: uuid(), amount: '', dueDate: '', note: '', ...over })

/** Two starter rows: today + one month later */
export const defaultPaymentRows = () => [
  newPaymentRow({ dueDate: dayjs().format('YYYY-MM-DD') }),
  newPaymentRow({ dueDate: dayjs().add(1, 'month').format('YYYY-MM-DD') }),
]

export const paymentsSum = (rows) => round2(rows.reduce((s, r) => s + (Number(r.amount) || 0), 0))

/** Validation for the manual schedule (errors use the API's field paths: payments.<i>.<field>) */
export function validatePayments(rows, totalAmount) {
  const e = {}
  if (!rows.length) e.payments = 'min_one_payment'
  rows.forEach((r, i) => {
    if (!(Number(r.amount) > 0)) e[`payments.${i}.amount`] = 'positive'
    if (!r.dueDate) e[`payments.${i}.dueDate`] = 'required'
  })
  const total = Number(totalAmount)
  if (rows.length && total > 0 && paymentsSum(rows) !== round2(total)) e.payments = 'sum_mismatch'
  return e
}

/**
 * Editable list of custom payments (amount + due date + optional note).
 * value = { rows, firstPaid, firstPaidMethod }
 */
export default function ManualPaymentsEditor({ value, onChange, totalAmount, errors = {} }) {
  const { t } = useTranslation()
  const { rows, firstPaid, firstPaidMethod } = value
  const total = round2(Number(totalAmount) || 0)
  const sum = paymentsSum(rows)
  const remaining = round2(total - sum)
  const err = (k) => errorText(t, errors, k)

  const setRows = (next) => onChange({ ...value, rows: next })
  const updateRow = (key, patch) => setRows(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)))
  const nextDate = () => {
    const last = [...rows].reverse().find((r) => r.dueDate)?.dueDate
    return (last ? dayjs(last).add(1, 'month') : dayjs()).format('YYYY-MM-DD')
  }

  const status = total <= 0 ? 'idle' : remaining === 0 ? 'ok' : remaining > 0 ? 'under' : 'over'

  return (
    <div className="mp">
      <div className="mp-list">
        {rows.map((r, i) => (
          <div key={r.key} className={`mp-row ${i === 0 && firstPaid ? 'paid' : ''}`}>
            <span className="mp-index">{i + 1}</span>
            <div className="mp-fields">
              <div className="mp-amount">
                <InputGroup size="sm" hasValidation>
                  <Form.Control
                    type="number"
                    min="0"
                    step="0.01"
                    inputMode="decimal"
                    placeholder={t('installments.fields.amount')}
                    value={r.amount}
                    onChange={(e) => updateRow(r.key, { amount: e.target.value })}
                    isInvalid={!!err(`payments.${i}.amount`)}
                    aria-label={t('installments.paymentNo', { number: i + 1 })}
                  />
                  <InputGroup.Text>
                    <RiyalSign />
                  </InputGroup.Text>
                </InputGroup>
              </div>
              <div className="mp-date">
                <DatePicker value={r.dueDate} onChange={(d) => updateRow(r.key, { dueDate: d })} isInvalid={!!err(`payments.${i}.dueDate`)} />
              </div>
              <div className="mp-note">
                <Form.Control
                  size="sm"
                  placeholder={t('installments.paymentNotePlaceholder')}
                  value={r.note}
                  onChange={(e) => updateRow(r.key, { note: e.target.value })}
                />
              </div>
            </div>
            <button
              type="button"
              className="mp-remove"
              onClick={() => setRows(rows.filter((x) => x.key !== r.key))}
              disabled={rows.length === 1}
              title={t('common.remove')}
              aria-label={t('common.remove')}
            >
              <i className="bi bi-trash3" />
            </button>
          </div>
        ))}
      </div>

      <div className="mp-actions">
        <Button size="sm" variant="light" onClick={() => setRows([...rows, newPaymentRow({ dueDate: nextDate() })])}>
          <i className="bi bi-plus-lg me-1" />
          {t('installments.addPayment')}
        </Button>
        {remaining > 0 && (
          <Button size="sm" variant="outline-primary" onClick={() => setRows([...rows, newPaymentRow({ amount: String(remaining), dueDate: nextDate() })])}>
            <i className="bi bi-magic me-1" />
            {t('installments.addRemaining', { amount: formatMoney(remaining) })}
          </Button>
        )}
      </div>

      {/* totals */}
      <div className={`mp-summary ${status}`}>
        <div>
          <span className="small-label">{t('installments.total')}</span>
          <strong>{formatMoney(total)}</strong>
        </div>
        <div>
          <span className="small-label">{t('installments.paymentsSum')}</span>
          <strong>{formatMoney(sum)}</strong>
        </div>
        <div className="mp-diff">
          <span className="small-label">{status === 'over' ? t('installments.overBy') : t('installments.difference')}</span>
          <strong>
            {status === 'ok' ? (
              <>
                <i className="bi bi-check-circle-fill me-1" />
                {t('installments.balanced')}
              </>
            ) : (
              formatMoney(Math.abs(remaining))
            )}
          </strong>
        </div>
      </div>
      {err('payments') && <div className="invalid-feedback d-block">{err('payments')}</div>}

      {/* first payment already received */}
      <div className="d-flex align-items-center gap-2 flex-wrap mt-3">
        <Form.Check
          type="switch"
          id="mp-first-paid"
          label={t('installments.firstPaymentPaid')}
          checked={firstPaid}
          onChange={(e) => onChange({ ...value, firstPaid: e.target.checked })}
        />
        {firstPaid && (
          <AppSelect
            size="sm"
            style={{ width: '10.625rem' }}
            value={firstPaidMethod}
            onChange={(m) => onChange({ ...value, firstPaidMethod: m })}
            options={PAYMENT_METHODS.map((m) => ({ value: m, label: t(`installments.methods.${m}`), icon: PAYMENT_METHOD_ICON[m] }))}
          />
        )}
      </div>
    </div>
  )
}
