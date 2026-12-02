import { useEffect, useState } from 'react'
import { Card, Col, Form, InputGroup, Row, Table } from 'react-bootstrap'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'
import { clientsApi } from '@/api'
import { getErrorMessage } from '@/api/client'
import { useApi } from '@/hooks/useApi'
import { useDebounce } from '@/hooks/useDebounce'
import { useAuth } from '@/context/AuthContext'
import { CLIENT_STATUSES, CLIENT_STATUS_COLOR, CLIENT_TYPES, CLIENT_TYPE_ICON, DEFAULT_PAGE_SIZE } from '@/utils/constants'
import AppSelect from '@/components/common/AppSelect'
import { formatDateTime, fromNow } from '@/utils/format'
import PageHeader from '@/components/common/PageHeader'
import Loader from '@/components/common/Loader'
import ErrorState from '@/components/common/ErrorState'
import EmptyState from '@/components/common/EmptyState'
import Avatar from '@/components/common/Avatar'
import AppPagination from '@/components/common/AppPagination'
import UserSelect from '@/components/common/UserSelect'
import ConfirmModal from '@/components/common/ConfirmModal'
import { ClientStatusBadge } from '@/components/common/Badges'

export default function ClientsPage() {
  const { t } = useTranslation()
  const { isAdmin } = useAuth()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState(params.get('search') || '')
  const [deleting, setDeleting] = useState(null)
  const debouncedSearch = useDebounce(search)
  const urlSearch = params.get('search') || ''

  // search submitted from the topbar while already on this page
  useEffect(() => {
    setSearch(urlSearch)
  }, [urlSearch])

  const filters = {
    type: params.get('type') || '',
    status: params.get('status') || '',
    assignedToId: params.get('assignedToId') || '',
    sort: params.get('sort') || 'newest',
    page: Number(params.get('page') || 1),
  }

  const setFilter = (key, value) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'page') next.delete('page')
    setParams(next, { replace: true })
  }

  const { data, loading, error, reload } = useApi(
    () => clientsApi.list({ ...filters, search: debouncedSearch, pageSize: DEFAULT_PAGE_SIZE }),
    [debouncedSearch, params.toString()],
  )

  const hasFilters = search || filters.type || filters.status || filters.assignedToId

  return (
    <>
      <PageHeader
        icon="people"
        title={t('clients.title')}
        subtitle={data ? t('clients.count', { count: data.meta.total }) : ' '}
        actions={
          <Link to="/clients/new" className="btn btn-primary">
            <i className="bi bi-plus-lg me-1" />
            {t('clients.add')}
          </Link>
        }
      />

      <Card>
        <Card.Body className="border-bottom">
          <Row className="g-2">
            <Col lg={4}>
              <InputGroup>
                <InputGroup.Text className="bg-white">
                  <i className="bi bi-search" />
                </InputGroup.Text>
                <Form.Control
                  placeholder={t('clients.searchPlaceholder')}
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value)
                    setFilter('page', '')
                  }}
                />
              </InputGroup>
            </Col>
            <Col xs={6} md={3} lg={2}>
              <AppSelect
                value={filters.type}
                onChange={(v) => setFilter('type', v)}
                options={[
                  { value: '', label: t('clients.allTypes'), icon: 'grid' },
                  ...CLIENT_TYPES.map((type) => ({ value: type, label: t(`clients.types.${type}`), icon: CLIENT_TYPE_ICON[type] })),
                ]}
              />
            </Col>
            <Col xs={6} md={3} lg={2}>
              <AppSelect
                value={filters.status}
                onChange={(v) => setFilter('status', v)}
                options={[
                  { value: '', label: t('clients.allStatuses'), dot: '#cbd5d2' },
                  ...CLIENT_STATUSES.map((s) => ({ value: s, label: t(`clients.statuses.${s}`), dot: CLIENT_STATUS_COLOR[s] })),
                ]}
              />
            </Col>
            <Col xs={6} md={3} lg={2}>
              <UserSelect
                value={filters.assignedToId}
                onChange={(v) => setFilter('assignedToId', v)}
                allowEmpty
                emptyLabel={t('clients.allEmployees')}
              />
            </Col>
            <Col xs={6} md={3} lg={2}>
              <AppSelect
                value={filters.sort}
                onChange={(v) => setFilter('sort', v)}
                align="end"
                options={[
                  { value: 'newest', label: t('clients.sort.newest'), icon: 'clock-history' },
                  { value: 'name', label: t('clients.sort.name'), icon: 'sort-alpha-down' },
                  { value: 'nextFollowUp', label: t('clients.sort.nextFollowUp'), icon: 'alarm' },
                ]}
              />
            </Col>
          </Row>
        </Card.Body>

        {loading && <Loader />}
        {error && <ErrorState message={error} onRetry={reload} />}
        {!loading && !error && data?.data.length === 0 && (
          <EmptyState
            icon="people"
            title={hasFilters ? t('common.noResults') : t('clients.emptyTitle')}
            text={hasFilters ? t('clients.tryOtherFilters') : t('clients.emptyText')}
            action={
              !hasFilters && (
                <Link to="/clients/new" className="btn btn-primary btn-sm">
                  {t('clients.add')}
                </Link>
              )
            }
          />
        )}
        {!loading && !error && data?.data.length > 0 && (
          <>
            <div className="table-responsive">
              <Table hover>
                <thead>
                  <tr>
                    <th>{t('clients.fields.name')}</th>
                    <th className="d-none d-md-table-cell">{t('clients.fields.phone')}</th>
                    <th>{t('clients.fields.status')}</th>
                    <th className="d-none d-lg-table-cell">{t('clients.nextFollowUp')}</th>
                    <th className="d-none d-xl-table-cell">{t('clients.fields.assignedTo')}</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {data.data.map((c) => (
                    <tr key={c.id} className="cursor-pointer" onClick={() => navigate(`/clients/${c.id}`)}>
                      <td>
                        <div className="d-flex align-items-center gap-2">
                          <Avatar name={c.name} company={c.type === 'company'} />
                          <div className="min-w-0">
                            <div className="fw-semibold">{c.name}</div>
                            <div className="small text-muted-2">
                              {t(`clients.types.${c.type}`)}
                              {c.city && ` · ${c.city}`}
                              <span className="d-md-none" dir="ltr"> · {c.phone}</span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="d-none d-md-table-cell" dir="ltr" style={{ textAlign: 'start' }}>
                        {c.phone}
                      </td>
                      <td>
                        <ClientStatusBadge status={c.status} />
                      </td>
                      <td className="d-none d-lg-table-cell small">
                        {c.nextFollowUp ? (
                          <span className={c.nextFollowUp.isOverdue ? 'text-danger' : ''} title={formatDateTime(c.nextFollowUp.dueAt)}>
                            <i className="bi bi-alarm me-1" />
                            {fromNow(c.nextFollowUp.dueAt)}
                            <div className="text-muted-2 text-truncate" style={{ maxWidth: '13.75rem' }}>{c.nextFollowUp.title}</div>
                          </span>
                        ) : (
                          <span className="text-muted-2">—</span>
                        )}
                      </td>
                      <td className="d-none d-xl-table-cell small">{c.assignedTo?.name || '—'}</td>
                      <td className="text-end text-nowrap" onClick={(e) => e.stopPropagation()}>
                        <Link to={`/clients/${c.id}/edit`} className="icon-btn" title={t('common.edit')}>
                          <i className="bi bi-pencil fs-6" />
                        </Link>
                        {isAdmin && (
                          <button type="button" className="icon-btn text-danger" onClick={() => setDeleting(c)} title={t('common.delete')}>
                            <i className="bi bi-trash3 fs-6" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
            <AppPagination meta={data.meta} onChange={(p) => setFilter('page', String(p))} />
          </>
        )}
      </Card>

      <ConfirmModal
        show={!!deleting}
        onHide={() => setDeleting(null)}
        title={t('clients.deleteConfirm', { name: deleting?.name })}
        message={t('clients.deleteHint')}
        onConfirm={async () => {
          try {
            await clientsApi.remove(deleting.id)
            toast.success(t('clients.deleted'))
            reload()
          } catch (err) {
            toast.error(getErrorMessage(err))
          }
        }}
      />
    </>
  )
}
