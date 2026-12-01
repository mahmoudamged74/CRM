import { useState } from 'react'
import { Badge, Button, Card, Col, Form, InputGroup, Nav, Row } from 'react-bootstrap'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { tasksApi } from '@/api'
import { useApi } from '@/hooks/useApi'
import { useDebounce } from '@/hooks/useDebounce'
import { TASK_SCOPES, TASK_TYPES, TASK_TYPE_ICON, DEFAULT_PAGE_SIZE } from '@/utils/constants'
import AppSelect from '@/components/common/AppSelect'
import PageHeader from '@/components/common/PageHeader'
import Loader from '@/components/common/Loader'
import ErrorState from '@/components/common/ErrorState'
import AppPagination from '@/components/common/AppPagination'
import UserSelect from '@/components/common/UserSelect'
import TaskList from '@/components/tasks/TaskList'
import TaskFormModal from '@/components/tasks/TaskFormModal'

const SCOPE_META = {
  today: { icon: 'calendar-day', bg: 'primary' },
  overdue: { icon: 'exclamation-circle', bg: 'danger' },
  upcoming: { icon: 'calendar-week', bg: 'secondary' },
  completed: { icon: 'check2-all', bg: 'success' },
}

export default function TasksPage() {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const [adding, setAdding] = useState(false)
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search)

  const scope = TASK_SCOPES.includes(params.get('scope')) ? params.get('scope') : 'today'
  const assignedToId = params.get('assignedToId') ?? 'me'
  const type = params.get('type') || ''
  const page = Number(params.get('page') || 1)

  const update = (key, value) => {
    const next = new URLSearchParams(params)
    next.set(key, value)
    if (key !== 'page') next.delete('page')
    setParams(next, { replace: true })
  }

  const filters = { assignedToId: assignedToId || undefined, type: type || undefined, search: debouncedSearch || undefined }
  const list = useApi(
    () => tasksApi.list({ ...filters, scope, page, pageSize: DEFAULT_PAGE_SIZE }),
    [scope, assignedToId, type, debouncedSearch, page],
  )
  const counts = useApi(() => tasksApi.counts(filters), [assignedToId, type, debouncedSearch])

  const refresh = () => {
    list.reload()
    counts.reload()
  }

  return (
    <>
      <PageHeader
        icon="check2-square"
        title={t('tasks.title')}
        subtitle={t('tasks.subtitle')}
        actions={
          <Button onClick={() => setAdding(true)}>
            <i className="bi bi-plus-lg me-1" />
            {t('tasks.add')}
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
                <Form.Control placeholder={t('tasks.searchPlaceholder')} value={search} onChange={(e) => setSearch(e.target.value)} />
              </InputGroup>
            </Col>
            <Col xs={6} md={3}>
              <AppSelect
                value={assignedToId === 'me' ? 'me' : ''}
                onChange={(v) => update('assignedToId', v)}
                options={[
                  { value: 'me', label: t('tasks.assignedToMe'), icon: 'person' },
                  { value: '', label: t('tasks.everyone'), icon: 'people' },
                ]}
              />
            </Col>
            {assignedToId !== 'me' && (
              <Col xs={6} md={4} lg={3}>
                <UserSelect value={assignedToId} onChange={(v) => update('assignedToId', v)} allowEmpty emptyLabel={t('tasks.allEmployees')} />
              </Col>
            )}
            <Col xs={6} md={3} lg={2}>
              <AppSelect
                value={type}
                onChange={(v) => update('type', v)}
                options={[
                  { value: '', label: t('tasks.allTypes'), icon: 'grid' },
                  ...TASK_TYPES.map((x) => ({ value: x, label: t(`tasks.types.${x}`), icon: TASK_TYPE_ICON[x] })),
                ]}
              />
            </Col>
          </Row>
        </Card.Body>

        <Nav variant="underline" className="px-3 border-bottom flex-nowrap overflow-auto" activeKey={scope} onSelect={(k) => update('scope', k)}>
          {TASK_SCOPES.map((s) => (
            <Nav.Item key={s}>
              <Nav.Link eventKey={s} className="text-nowrap px-2">
                <i className={`bi bi-${SCOPE_META[s].icon} me-1`} />
                {t(`tasks.scopes.${s}`)}
                {counts.data && s !== 'completed' && counts.data.data[s] > 0 && (
                  <Badge bg={SCOPE_META[s].bg} pill className="ms-1">
                    {counts.data.data[s]}
                  </Badge>
                )}
              </Nav.Link>
            </Nav.Item>
          ))}
        </Nav>

        {list.loading && <Loader />}
        {list.error && <ErrorState message={list.error} onRetry={list.reload} />}
        {!list.loading && !list.error && (
          <>
            <TaskList tasks={list.data?.data} onChanged={refresh} emptyText={t(`tasks.emptyScopes.${scope}`)} />
            <AppPagination meta={list.data?.meta} onChange={(p) => update('page', String(p))} />
          </>
        )}
      </Card>

      <TaskFormModal show={adding} onHide={() => setAdding(false)} onSaved={refresh} />
    </>
  )
}
