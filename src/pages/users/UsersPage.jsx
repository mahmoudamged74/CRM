import { useState } from 'react'
import { Badge, Button, Card, Col, Dropdown, Form, InputGroup, Row, Table } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'
import { usersApi } from '@/api'
import { getErrorMessage } from '@/api/client'
import { useApi } from '@/hooks/useApi'
import { useDebounce } from '@/hooks/useDebounce'
import { useAuth } from '@/context/AuthContext'
import { clearUsersLookup } from '@/hooks/useUsersLookup'
import { formatDateTime } from '@/utils/format'
import { ROLE_ICON } from '@/utils/constants'
import AppSelect from '@/components/common/AppSelect'
import PageHeader from '@/components/common/PageHeader'
import Loader from '@/components/common/Loader'
import ErrorState from '@/components/common/ErrorState'
import EmptyState from '@/components/common/EmptyState'
import Avatar from '@/components/common/Avatar'
import AppPagination from '@/components/common/AppPagination'
import ConfirmModal from '@/components/common/ConfirmModal'
import UserFormModal from '@/components/users/UserFormModal'
import ResetPasswordModal from '@/components/users/ResetPasswordModal'

export default function UsersPage() {
  const { t } = useTranslation()
  const { user: me } = useAuth()
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('')
  const [page, setPage] = useState(1)
  const [form, setForm] = useState(null) // null | {} (new) | user
  const [resetting, setResetting] = useState(null)
  const [toggling, setToggling] = useState(null)
  const debounced = useDebounce(search)

  const { data, loading, error, reload } = useApi(
    () => usersApi.list({ search: debounced || undefined, role: role || undefined, page, pageSize: 20 }),
    [debounced, role, page],
  )

  return (
    <>
      <PageHeader
        icon="person-gear"
        title={t('users.title')}
        subtitle={t('users.subtitle')}
        actions={
          <Button onClick={() => setForm({})}>
            <i className="bi bi-person-plus me-1" />
            {t('users.add')}
          </Button>
        }
      />

      <Card>
        <Card.Body className="border-bottom">
          <Row className="g-2">
            <Col md={5} lg={4}>
              <InputGroup>
                <InputGroup.Text className="bg-white">
                  <i className="bi bi-search" />
                </InputGroup.Text>
                <Form.Control placeholder={t('users.searchPlaceholder')} value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} />
              </InputGroup>
            </Col>
            <Col xs={6} md={3} lg={2}>
              <AppSelect
                value={role}
                onChange={(v) => {
                  setRole(v)
                  setPage(1)
                }}
                options={[
                  { value: '', label: t('users.allRoles'), icon: 'people' },
                  { value: 'admin', label: t('users.roles.admin'), icon: ROLE_ICON.admin },
                  { value: 'employee', label: t('users.roles.employee'), icon: ROLE_ICON.employee },
                ]}
              />
            </Col>
          </Row>
        </Card.Body>

        {loading && <Loader />}
        {error && <ErrorState message={error} onRetry={reload} />}
        {!loading && !error && data?.data.length === 0 && <EmptyState icon="people" text={t('common.noResults')} />}
        {!loading && !error && data?.data.length > 0 && (
          <>
            <div className="table-responsive">
              <Table hover>
                <thead>
                  <tr>
                    <th>{t('users.fields.name')}</th>
                    <th>{t('users.fields.role')}</th>
                    <th>{t('common.status')}</th>
                    <th className="d-none d-lg-table-cell">{t('users.lastLogin')}</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {data.data.map((u) => (
                    <tr key={u.id} className={u.isActive ? '' : 'opacity-75'}>
                      <td>
                        <div className="d-flex align-items-center gap-2">
                          <Avatar name={u.name} />
                          <div className="min-w-0">
                            <div className="fw-semibold">
                              {u.name} {u.id === me.id && <span className="small text-muted-2">({t('users.you')})</span>}
                            </div>
                            <div className="small text-muted-2" dir="ltr" style={{ textAlign: 'start' }}>{u.email}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <Badge bg={u.role === 'admin' ? 'primary' : 'light'} text={u.role === 'admin' ? undefined : 'dark'} className={u.role === 'admin' ? '' : 'border'}>
                          {t(`users.roles.${u.role}`)}
                        </Badge>
                      </td>
                      <td>
                        {u.isActive ? (
                          <Badge bg="success-subtle" text="success-emphasis">{t('users.active')}</Badge>
                        ) : (
                          <Badge bg="secondary-subtle" text="secondary-emphasis">{t('users.disabled')}</Badge>
                        )}
                      </td>
                      <td className="d-none d-lg-table-cell small text-muted-2">{u.lastLoginAt ? formatDateTime(u.lastLoginAt) : t('users.never')}</td>
                      <td className="text-end">
                        <Dropdown align="end">
                          <Dropdown.Toggle as="button" className="icon-btn" aria-label={t('common.actions')}>
                            <i className="bi bi-three-dots-vertical fs-6" />
                          </Dropdown.Toggle>
                          <Dropdown.Menu>
                            <Dropdown.Item onClick={() => setForm(u)}>
                              <i className="bi bi-pencil me-2" />
                              {t('common.edit')}
                            </Dropdown.Item>
                            <Dropdown.Item onClick={() => setResetting(u)}>
                              <i className="bi bi-key me-2" />
                              {t('users.resetPassword')}
                            </Dropdown.Item>
                            {u.id !== me.id && (
                              <Dropdown.Item className={u.isActive ? 'text-danger' : 'text-success'} onClick={() => setToggling(u)}>
                                <i className={`bi bi-${u.isActive ? 'slash-circle' : 'check-circle'} me-2`} />
                                {u.isActive ? t('users.disable') : t('users.enable')}
                              </Dropdown.Item>
                            )}
                          </Dropdown.Menu>
                        </Dropdown>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
            <AppPagination meta={data.meta} onChange={setPage} />
          </>
        )}
      </Card>

      <UserFormModal show={!!form} user={form?.id ? form : null} onHide={() => setForm(null)} onSaved={reload} />
      <ResetPasswordModal show={!!resetting} user={resetting} onHide={() => setResetting(null)} />
      <ConfirmModal
        show={!!toggling}
        onHide={() => setToggling(null)}
        variant={toggling?.isActive ? 'danger' : 'success'}
        title={toggling?.isActive ? t('users.disableConfirm', { name: toggling?.name }) : t('users.enableConfirm', { name: toggling?.name })}
        message={toggling?.isActive ? t('users.disableHint') : null}
        confirmText={toggling?.isActive ? t('users.disable') : t('users.enable')}
        onConfirm={async () => {
          try {
            await usersApi.setStatus(toggling.id, !toggling.isActive)
            toast.success(t('common.saved'))
            clearUsersLookup()
            reload()
          } catch (err) {
            toast.error(getErrorMessage(err))
          }
        }}
      />
    </>
  )
}
