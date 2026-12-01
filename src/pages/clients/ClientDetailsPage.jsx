import { useState } from 'react'
import { Badge, Button, Card, Nav } from 'react-bootstrap'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'
import { clientsApi, notesApi, plansApi, tasksApi } from '@/api'
import { getErrorMessage } from '@/api/client'
import { useApi } from '@/hooks/useApi'
import Loader from '@/components/common/Loader'
import ErrorState from '@/components/common/ErrorState'
import EmptyState from '@/components/common/EmptyState'
import ConfirmModal from '@/components/common/ConfirmModal'
import ClientHeader from '@/components/clients/ClientHeader'
import ClientOverview from '@/components/clients/ClientOverview'
import NoteForm from '@/components/notes/NoteForm'
import NotesTimeline from '@/components/notes/NotesTimeline'
import TaskList from '@/components/tasks/TaskList'
import TaskFormModal from '@/components/tasks/TaskFormModal'
import PaymentPlanCard from '@/components/installments/PaymentPlanCard'
import PaymentPlanFormModal from '@/components/installments/PaymentPlanFormModal'
import AttachmentsPanel from '@/components/attachments/AttachmentsPanel'

const TABS = ['timeline', 'tasks', 'installments', 'attachments', 'info']

function TimelineTab({ clientId, onChanged }) {
  const { data, loading, error, reload } = useApi(() => notesApi.list(clientId), [clientId])
  const refresh = () => {
    reload()
    onChanged()
  }
  return (
    <>
      <NoteForm clientId={clientId} onCreated={refresh} />
      {loading && <Loader />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && !loading && <NotesTimeline notes={data.data} onChanged={refresh} />}
    </>
  )
}

function TasksTab({ client, onChanged }) {
  const { t } = useTranslation()
  const [adding, setAdding] = useState(false)
  const pending = useApi(() => tasksApi.list({ clientId: client.id, scope: 'pending', pageSize: 100 }), [client.id])
  const done = useApi(() => tasksApi.list({ clientId: client.id, scope: 'completed', pageSize: 50 }), [client.id])
  const refresh = () => {
    pending.reload()
    done.reload()
    onChanged()
  }

  return (
    <>
      <Card className="mb-4">
        <Card.Header className="d-flex align-items-center">
          {t('tasks.pending')}
          <Button size="sm" className="ms-auto" onClick={() => setAdding(true)}>
            <i className="bi bi-plus-lg me-1" />
            {t('tasks.add')}
          </Button>
        </Card.Header>
        {pending.loading ? <Loader /> : <TaskList tasks={pending.data?.data} onChanged={refresh} showClient={false} emptyText={t('tasks.noPendingForClient')} />}
      </Card>
      <Card>
        <Card.Header>{t('tasks.history')}</Card.Header>
        {done.loading ? <Loader /> : <TaskList tasks={done.data?.data} onChanged={refresh} showClient={false} emptyText={t('tasks.noHistory')} emptyIcon="clock-history" />}
      </Card>
      <TaskFormModal show={adding} onHide={() => setAdding(false)} client={client} onSaved={refresh} />
    </>
  )
}

function InstallmentsTab({ client, onChanged }) {
  const { t } = useTranslation()
  const [adding, setAdding] = useState(false)
  const { data, loading, error, reload } = useApi(() => plansApi.listByClient(client.id), [client.id])
  const refresh = () => {
    reload()
    onChanged()
  }
  return (
    <>
      <div className="d-flex justify-content-end mb-3">
        <Button onClick={() => setAdding(true)}>
          <i className="bi bi-plus-lg me-1" />
          {t('installments.addPlan')}
        </Button>
      </div>
      {loading && <Loader />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data?.data.length === 0 && (
        <Card>
          <EmptyState icon="wallet2" title={t('installments.noPlansTitle')} text={t('installments.noPlans')} />
        </Card>
      )}
      {data?.data.map((plan) => (
        <PaymentPlanCard key={plan.id} plan={plan} clientName={client.name} onChanged={refresh} />
      ))}
      <PaymentPlanFormModal show={adding} onHide={() => setAdding(false)} clientId={client.id} onSaved={refresh} />
    </>
  )
}

export default function ClientDetailsPage() {
  const { id } = useParams()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const tab = TABS.includes(params.get('tab')) ? params.get('tab') : 'timeline'
  const [addingTask, setAddingTask] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [tasksKey, setTasksKey] = useState(0)
  const { data, loading, error, reload } = useApi(() => clientsApi.get(id), [id])

  if (loading) return <Loader />
  if (error) return <ErrorState message={error} onRetry={reload} />
  const client = data.data
  const s = client.stats || {}

  const tabLabel = {
    timeline: { icon: 'clock-history', count: s.notesCount },
    tasks: { icon: 'check2-square', count: s.pendingTasks },
    installments: { icon: 'cash-coin' },
    attachments: { icon: 'paperclip', count: s.attachmentsCount },
    info: { icon: 'info-circle' },
  }

  return (
    <>
      <Link to="/clients" className="small text-decoration-none d-inline-block mb-3">
        <i className="bi bi-arrow-left flip-rtl d-inline-block me-1" />
        {t('clients.backToList')}
      </Link>

      <ClientHeader client={client} onAddFollowUp={() => setAddingTask(true)} onDelete={() => setDeleting(true)} />

      <Nav variant="underline" className="mb-4 flex-nowrap overflow-auto border-bottom" activeKey={tab} onSelect={(k) => setParams({ tab: k }, { replace: true })}>
        {TABS.map((k) => (
          <Nav.Item key={k}>
            <Nav.Link eventKey={k} className="text-nowrap px-2">
              <i className={`bi bi-${tabLabel[k].icon} me-1`} />
              {t(`clients.tabs.${k}`)}
              {tabLabel[k].count > 0 && (
                <Badge bg="light" text="dark" pill className="ms-1 border">
                  {tabLabel[k].count}
                </Badge>
              )}
            </Nav.Link>
          </Nav.Item>
        ))}
      </Nav>

      {tab === 'timeline' && <TimelineTab clientId={client.id} onChanged={reload} />}
      {tab === 'tasks' && <TasksTab key={tasksKey} client={client} onChanged={reload} />}
      {tab === 'installments' && <InstallmentsTab client={client} onChanged={reload} />}
      {tab === 'attachments' && <AttachmentsPanel clientId={client.id} onChanged={reload} />}
      {tab === 'info' && <ClientOverview client={client} />}

      <TaskFormModal
        show={addingTask}
        onHide={() => setAddingTask(false)}
        client={{ id: client.id, name: client.name }}
        onSaved={() => {
          reload()
          setTasksKey((k) => k + 1)
        }}
      />
      <ConfirmModal
        show={deleting}
        onHide={() => setDeleting(false)}
        title={t('clients.deleteConfirm', { name: client.name })}
        message={t('clients.deleteHint')}
        onConfirm={async () => {
          try {
            await clientsApi.remove(client.id)
            toast.success(t('clients.deleted'))
            navigate('/clients', { replace: true })
          } catch (err) {
            toast.error(getErrorMessage(err))
          }
        }}
      />
    </>
  )
}
