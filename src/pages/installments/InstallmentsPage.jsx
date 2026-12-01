import { useState } from 'react'
import { Button, Card, Col, Form, InputGroup, Nav, Row, Table } from 'react-bootstrap'
import { Link, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { installmentsApi } from '@/api'
import { useApi } from '@/hooks/useApi'
import { useDebounce } from '@/hooks/useDebounce'
import { INSTALLMENT_SCOPES, DEFAULT_PAGE_SIZE } from '@/utils/constants'
import { formatDate, formatMoney, fromNow } from '@/utils/format'
import PageHeader from '@/components/common/PageHeader'
import Loader from '@/components/common/Loader'
import ErrorState from '@/components/common/ErrorState'
import EmptyState from '@/components/common/EmptyState'
import AppPagination from '@/components/common/AppPagination'
import { InstallmentStatusBadge } from '@/components/common/Badges'
import PaymentModal from '@/components/installments/PaymentModal'

const SCOPE_ICON = { upcoming: 'hourglass-split', overdue: 'exclamation-circle', paid: 'check2-all' }

export default function InstallmentsPage() {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [paying, setPaying] = useState(null)
  const debouncedSearch = useDebounce(search)

  const scope = INSTALLMENT_SCOPES.includes(params.get('scope')) ? params.get('scope') : 'upcoming'
  const mine = params.get('mine') === '1'
  const page = Number(params.get('page') || 1)

  const update = (key, value) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'page') next.delete('page')
    setParams(next, { replace: true })
  }

  const { data, loading, error, reload } = useApi(
    () =>
      installmentsApi.list({
        scope,
        page,
        pageSize: DEFAULT_PAGE_SIZE,
        search: debouncedSearch || undefined,
        assignedToId: mine ? 'me' : undefined,
      }),
    [scope, page, debouncedSearch, mine],
  )

  return (
    <>
      <PageHeader icon="cash-coin" title={t('installments.title')} subtitle={t('installments.subtitle')} />

      <Card>
        <Card.Body className="border-bottom">
          <Row className="g-2 align-items-center">
            <Col md={5} lg={4}>
              <InputGroup>
                <InputGroup.Text className="bg-white">
                  <i className="bi bi-search" />
                </InputGroup.Text>
                <Form.Control placeholder={t('installments.searchPlaceholder')} value={search} onChange={(e) => setSearch(e.target.value)} />
              </InputGroup>
            </Col>
            <Col xs="auto">
              <Form.Check
                type="switch"
                id="mine-only"
                label={t('installments.myClientsOnly')}
                checked={mine}
                onChange={(e) => update('mine', e.target.checked ? '1' : '')}
              />
            </Col>
            {data?.meta && (
              <Col className="text-md-end small">
                <span className="text-muted-2">{scope === 'paid' ? t('installments.totalCollected') : t('installments.totalDue')}: </span>
                <span className={`fw-bold ${scope === 'overdue' ? 'text-danger' : ''}`}>{formatMoney(data.meta.totalAmount)}</span>
              </Col>
            )}
          </Row>
        </Card.Body>

        <Nav variant="underline" className="px-3 border-bottom" activeKey={scope} onSelect={(k) => update('scope', k)}>
          {INSTALLMENT_SCOPES.map((s) => (
            <Nav.Item key={s}>
              <Nav.Link eventKey={s} className="px-2">
                <i className={`bi bi-${SCOPE_ICON[s]} me-1`} />
                {t(`installments.scopes.${s}`)}
              </Nav.Link>
            </Nav.Item>
          ))}
        </Nav>

        {loading && <Loader />}
        {error && <ErrorState message={error} onRetry={reload} />}
        {!loading && !error && data?.data.length === 0 && <EmptyState icon="wallet2" text={t(`installments.emptyScopes.${scope}`)} />}
        {!loading && !error && data?.data.length > 0 && (
          <>
            <div className="table-responsive">
              <Table hover>
                <thead>
                  <tr>
                    <th>{t('installments.client')}</th>
                    <th className="d-none d-md-table-cell">{t('installments.plan')}</th>
                    <th>{t('installments.fields.dueDate')}</th>
                    <th>{scope === 'paid' ? t('installments.fields.amount') : t('installments.remaining')}</th>
                    <th className="d-none d-sm-table-cell">{t('common.status')}</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {data.data.map((i) => (
                    <tr key={i.id}>
                      <td>
                        <Link to={`/clients/${i.client.id}?tab=installments`} className="fw-semibold text-decoration-none">
                          {i.client.name}
                        </Link>
                        <div className="small text-muted-2 d-md-none">{i.plan?.title}</div>
                      </td>
                      <td className="d-none d-md-table-cell small">
                        {i.plan?.title}
                        <div className="text-muted-2">
                          {i.isDownPayment ? t('installments.downPayment') : t('installments.installmentNo', { number: i.number })}
                        </div>
                      </td>
                      <td className="text-nowrap">
                        {formatDate(i.dueDate)}
                        {scope !== 'paid' && <div className={`small ${i.status === 'overdue' ? 'text-danger' : 'text-muted-2'}`}>{fromNow(i.dueDate)}</div>}
                      </td>
                      <td className="text-nowrap fw-semibold">{formatMoney(scope === 'paid' ? i.amount : i.remainingAmount)}</td>
                      <td className="d-none d-sm-table-cell">
                        <InstallmentStatusBadge status={i.status} />
                      </td>
                      <td className="text-end">
                        {i.status !== 'paid' && (
                          <Button size="sm" variant="outline-success" onClick={() => setPaying(i)}>
                            <i className="bi bi-cash" />
                            <span className="d-none d-md-inline ms-1">{t('installments.pay')}</span>
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
            <AppPagination meta={data.meta} onChange={(p) => update('page', String(p))} />
          </>
        )}
      </Card>

      <PaymentModal show={!!paying} installment={paying} clientName={paying?.client?.name} onHide={() => setPaying(null)} onPaid={reload} />
    </>
  )
}
