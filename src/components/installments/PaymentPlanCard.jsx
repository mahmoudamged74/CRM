import { Fragment, useState } from 'react'
import { Button, Card, Col, Dropdown, Row, Table } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'
import { installmentsApi, plansApi } from '@/api'
import { getErrorMessage } from '@/api/client'
import { useAuth } from '@/context/AuthContext'
import { formatDate, formatMoney } from '@/utils/format'
import { InstallmentStatusBadge } from '@/components/common/Badges'
import ConfirmModal from '@/components/common/ConfirmModal'
import PaymentModal from './PaymentModal'
import EditInstallmentModal from './EditInstallmentModal'

function Summary({ label, value, className = '' }) {
  return (
    <Col xs={6} md={3}>
      <div className="small-label">{label}</div>
      <div className={`fw-semibold ${className}`}>{value}</div>
    </Col>
  )
}

export default function PaymentPlanCard({ plan, clientName, onChanged }) {
  const { t } = useTranslation()
  const { isAdmin } = useAuth()
  const [paying, setPaying] = useState(null)
  const [editing, setEditing] = useState(null)
  const [expanded, setExpanded] = useState(null)
  const [deletingPlan, setDeletingPlan] = useState(false)
  const [deletingPayment, setDeletingPayment] = useState(null)
  const [adding, setAdding] = useState(false)
  const [deletingInst, setDeletingInst] = useState(null)
  const s = plan.summary
  const progress = s.totalAmount ? Math.round((s.paidAmount / s.totalAmount) * 100) : 0

  return (
    <Card className="mb-4">
      <Card.Header className="d-flex flex-wrap align-items-center gap-2">
        <div className="min-w-0">
          <div className="fw-semibold">{plan.title}</div>
          <div className="small text-muted-2 fw-normal">
            {plan.mode === 'manual' ? (
              <>
                <i className="bi bi-list-check me-1" />
                {t('installments.manualPlanLabel', { count: plan.installments.length })}
              </>
            ) : (
              t(`installments.frequencies.${plan.frequency}`)
            )}{' '}
            · {t('installments.startedOn', { date: formatDate(plan.startDate) })}
          </div>
        </div>
        <div className="ms-auto d-flex align-items-center gap-1">
          <Button variant="outline-primary" size="sm" onClick={() => setAdding(true)}>
            <i className="bi bi-plus-lg me-1" />
            {t('installments.addPayment')}
          </Button>
          {isAdmin && (
            <Button variant="link" size="sm" className="text-danger" onClick={() => setDeletingPlan(true)}>
              <i className="bi bi-trash3 me-1" />
              {t('installments.deletePlan')}
            </Button>
          )}
        </div>
      </Card.Header>
      <Card.Body className="border-bottom">
        <Row className="g-3 mb-3">
          <Summary label={t('installments.total')} value={formatMoney(s.totalAmount)} />
          <Summary label={t('installments.paid')} value={formatMoney(s.paidAmount)} className="text-success" />
          <Summary label={t('installments.remaining')} value={formatMoney(s.remainingAmount)} />
          <Summary
            label={t('installments.overdueAmount')}
            value={formatMoney(s.overdueAmount)}
            className={s.overdueAmount > 0 ? 'text-danger' : ''}
          />
        </Row>
        <div className="d-flex align-items-center gap-2">
          <div className="money-bar flex-fill">
            <span style={{ width: `${progress}%` }} />
          </div>
          <span className="small text-muted-2">{progress}%</span>
        </div>
        {plan.notes && <div className="small text-muted-2 mt-2">{plan.notes}</div>}
      </Card.Body>
      <div className="table-responsive">
        <Table hover>
          <thead>
            <tr>
              <th>#</th>
              <th>{t('installments.fields.dueDate')}</th>
              <th>{t('installments.fields.amount')}</th>
              <th className="d-none d-md-table-cell">{t('installments.paid')}</th>
              <th>{t('installments.remaining')}</th>
              <th>{t('common.status')}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {plan.installments.map((i) => (
              <Fragment key={i.id}>
                <tr>
                  <td>
                    <span className="text-nowrap">{i.isDownPayment ? t('installments.downPayment') : i.number}</span>
                    {i.note && <div className="small text-muted-2 text-truncate" style={{ maxWidth: '9rem' }}>{i.note}</div>}
                  </td>
                  <td className="text-nowrap">{formatDate(i.dueDate)}</td>
                  <td className="text-nowrap">{formatMoney(i.amount)}</td>
                  <td className="text-nowrap d-none d-md-table-cell">{formatMoney(i.paidAmount)}</td>
                  <td className="text-nowrap fw-semibold">{formatMoney(i.remainingAmount)}</td>
                  <td>
                    <InstallmentStatusBadge status={i.status} />
                  </td>
                  <td className="text-end text-nowrap">
                    {i.status !== 'paid' && (
                      <Button size="sm" variant="outline-success" onClick={() => setPaying(i)}>
                        <i className="bi bi-cash me-1" />
                        {t('installments.pay')}
                      </Button>
                    )}
                    <Dropdown align="end" className="d-inline-block ms-1">
                      <Dropdown.Toggle as="button" className="icon-btn" style={{ width: '1.875rem', height: '1.875rem' }} aria-label={t('common.actions')}>
                        <i className="bi bi-three-dots-vertical fs-6" />
                      </Dropdown.Toggle>
                      <Dropdown.Menu>
                        {i.payments.length > 0 && (
                          <Dropdown.Item onClick={() => setExpanded(expanded === i.id ? null : i.id)}>
                            <i className="bi bi-receipt me-2" />
                            {t('installments.showPayments', { count: i.payments.length })}
                          </Dropdown.Item>
                        )}
                        {i.status !== 'paid' && (
                          <Dropdown.Item onClick={() => setEditing(i)}>
                            <i className="bi bi-pencil me-2" />
                            {t('installments.editInstallment')}
                          </Dropdown.Item>
                        )}
                        {isAdmin && i.payments.length === 0 && plan.installments.length > 1 && (
                          <Dropdown.Item className="text-danger" onClick={() => setDeletingInst(i)}>
                            <i className="bi bi-trash3 me-2" />
                            {t('installments.deleteInstallment')}
                          </Dropdown.Item>
                        )}
                        {i.payments.length === 0 && i.status === 'paid' && !isAdmin && (
                          <Dropdown.ItemText className="small text-muted-2">{t('common.noActions')}</Dropdown.ItemText>
                        )}
                      </Dropdown.Menu>
                    </Dropdown>
                  </td>
                </tr>
                {expanded === i.id && (
                  <tr>
                    <td colSpan={7} className="bg-body-tertiary">
                      {i.payments.map((p) => (
                        <div key={p.id} className="d-flex flex-wrap align-items-center gap-3 small py-1">
                          <i className="bi bi-check2-circle text-success" />
                          <span className="fw-semibold">{formatMoney(p.amount)}</span>
                          <span>{formatDate(p.paidAt)}</span>
                          <span>{t(`installments.methods.${p.method}`)}</span>
                          <span className="text-muted-2">{p.createdBy?.name}</span>
                          {p.note && <span className="text-muted-2">— {p.note}</span>}
                          {isAdmin && (
                            <button type="button" className="btn btn-link btn-sm p-0 text-danger ms-auto" onClick={() => setDeletingPayment(p)}>
                              <i className="bi bi-trash3" />
                            </button>
                          )}
                        </div>
                      ))}
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </Table>
      </div>

      <PaymentModal show={!!paying} installment={paying} clientName={clientName} onHide={() => setPaying(null)} onPaid={onChanged} />
      <EditInstallmentModal show={!!editing} installment={editing} onHide={() => setEditing(null)} onSaved={onChanged} />
      <EditInstallmentModal show={adding} plan={plan} onHide={() => setAdding(false)} onSaved={onChanged} />
      <ConfirmModal
        show={!!deletingInst}
        onHide={() => setDeletingInst(null)}
        title={t('installments.deleteInstallmentConfirm', {
          label: deletingInst?.isDownPayment ? t('installments.downPayment') : t('installments.paymentNo', { number: deletingInst?.number }),
        })}
        message={deletingInst ? t('installments.deleteInstallmentHint', { amount: formatMoney(deletingInst.amount) }) : null}
        onConfirm={async () => {
          try {
            await installmentsApi.remove(deletingInst.id)
            toast.success(t('installments.paymentRemoved'))
            onChanged()
          } catch (err) {
            toast.error(getErrorMessage(err))
          }
        }}
      />
      <ConfirmModal
        show={deletingPlan}
        onHide={() => setDeletingPlan(false)}
        title={t('installments.deletePlanConfirm')}
        message={t('installments.deletePlanHint')}
        onConfirm={async () => {
          try {
            await plansApi.remove(plan.id)
            toast.success(t('common.deleted'))
            onChanged()
          } catch (err) {
            toast.error(getErrorMessage(err))
          }
        }}
      />
      <ConfirmModal
        show={!!deletingPayment}
        onHide={() => setDeletingPayment(null)}
        title={t('installments.deletePaymentConfirm')}
        onConfirm={async () => {
          try {
            await installmentsApi.removePayment(deletingPayment.id)
            toast.success(t('common.deleted'))
            onChanged()
          } catch (err) {
            toast.error(getErrorMessage(err))
          }
        }}
      />
    </Card>
  )
}
