import { useState } from 'react'
import { Button, Dropdown } from 'react-bootstrap'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'
import { tasksApi } from '@/api'
import { getErrorMessage } from '@/api/client'
import { useAuth } from '@/context/AuthContext'
import { TASK_TYPE_ICON } from '@/utils/constants'
import { formatDateTime, fromNow } from '@/utils/format'
import { TaskStatusBadge } from '@/components/common/Badges'
import ConfirmModal from '@/components/common/ConfirmModal'
import EmptyState from '@/components/common/EmptyState'
import CompleteTaskModal from './CompleteTaskModal'
import TaskFormModal from './TaskFormModal'

function TaskRow({ task, showClient, onComplete, onEdit, onCancel, onDelete, isAdmin }) {
  const { t } = useTranslation()
  const pending = task.status === 'pending'
  const tone = !pending ? '' : task.isOverdue ? 'danger' : task.type === 'payment' ? 'warning' : ''

  return (
    <div className="list-row">
      <span className={`type-icon ${tone}`}>
        <i className={`bi bi-${TASK_TYPE_ICON[task.type] || 'flag'}`} />
      </span>
      <div className="flex-fill min-w-0">
        <div className="d-flex flex-wrap align-items-center gap-2">
          <span className={`fw-semibold ${pending ? '' : 'text-decoration-line-through text-muted-2'}`}>{task.title}</span>
          <TaskStatusBadge task={task} />
        </div>
        <div className="small text-muted-2 d-flex flex-wrap gap-x-3 column-gap-3 mt-1">
          {showClient && task.client && (
            <Link to={`/clients/${task.client.id}`} className="text-decoration-none">
              <i className="bi bi-person me-1" />
              {task.client.name}
            </Link>
          )}
          <span className={task.isOverdue ? 'text-danger' : ''}>
            <i className="bi bi-clock me-1" />
            {formatDateTime(task.dueAt)} {pending && <span>({fromNow(task.dueAt)})</span>}
          </span>
          {task.assignedTo && (
            <span>
              <i className="bi bi-person-badge me-1" />
              {task.assignedTo.name}
            </span>
          )}
        </div>
        {task.description && <div className="small mt-1">{task.description}</div>}
        {task.result && (
          <div className="small mt-1">
            <span className="text-muted-2">{t('tasks.result')}: </span>
            {task.result}
          </div>
        )}
      </div>
      {pending && (
        <div className="d-flex align-items-center gap-1 flex-shrink-0">
          <Button size="sm" variant="outline-primary" onClick={() => onComplete(task)} className="d-none d-sm-inline-block">
            <i className="bi bi-check2 me-1" />
            {t('tasks.done')}
          </Button>
          <Dropdown align="end">
            <Dropdown.Toggle as="button" className="icon-btn" style={{ width: '2rem', height: '2rem' }} aria-label={t('common.actions')}>
              <i className="bi bi-three-dots-vertical" />
            </Dropdown.Toggle>
            <Dropdown.Menu>
              <Dropdown.Item className="d-sm-none" onClick={() => onComplete(task)}>
                <i className="bi bi-check2 me-2" />
                {t('tasks.done')}
              </Dropdown.Item>
              <Dropdown.Item onClick={() => onEdit(task)}>
                <i className="bi bi-pencil me-2" />
                {t('tasks.editOrReschedule')}
              </Dropdown.Item>
              <Dropdown.Item onClick={() => onCancel(task)}>
                <i className="bi bi-x-circle me-2" />
                {t('tasks.cancelTask')}
              </Dropdown.Item>
              {isAdmin && (
                <Dropdown.Item className="text-danger" onClick={() => onDelete(task)}>
                  <i className="bi bi-trash3 me-2" />
                  {t('common.delete')}
                </Dropdown.Item>
              )}
            </Dropdown.Menu>
          </Dropdown>
        </div>
      )}
      {!pending && isAdmin && (
        <button type="button" className="icon-btn text-danger" style={{ width: '2rem', height: '2rem' }} onClick={() => onDelete(task)}>
          <i className="bi bi-trash3 fs-6" />
        </button>
      )}
    </div>
  )
}

/** List of follow-ups with all actions (complete / edit / cancel / delete). */
export default function TaskList({ tasks, onChanged, showClient = true, emptyText, emptyIcon = 'check2-circle' }) {
  const { t } = useTranslation()
  const { isAdmin } = useAuth()
  const [completing, setCompleting] = useState(null)
  const [editing, setEditing] = useState(null)
  const [cancelling, setCancelling] = useState(null)
  const [deleting, setDeleting] = useState(null)

  const run = async (fn, msg) => {
    try {
      await fn()
      toast.success(msg)
      onChanged?.()
    } catch (err) {
      toast.error(getErrorMessage(err))
      throw err
    }
  }

  if (!tasks?.length) return <EmptyState icon={emptyIcon} text={emptyText || t('tasks.empty')} />

  return (
    <>
      {tasks.map((task) => (
        <TaskRow
          key={task.id}
          task={task}
          showClient={showClient}
          isAdmin={isAdmin}
          onComplete={setCompleting}
          onEdit={setEditing}
          onCancel={setCancelling}
          onDelete={setDeleting}
        />
      ))}

      <CompleteTaskModal show={!!completing} task={completing} onHide={() => setCompleting(null)} onDone={onChanged} />
      <TaskFormModal show={!!editing} task={editing} onHide={() => setEditing(null)} onSaved={onChanged} />
      <ConfirmModal
        show={!!cancelling}
        onHide={() => setCancelling(null)}
        variant="warning"
        title={t('tasks.cancelConfirm')}
        confirmText={t('tasks.cancelTask')}
        onConfirm={() => run(() => tasksApi.cancel(cancelling.id), t('tasks.cancelled'))}
      />
      <ConfirmModal
        show={!!deleting}
        onHide={() => setDeleting(null)}
        title={t('tasks.deleteConfirm')}
        onConfirm={() => run(() => tasksApi.remove(deleting.id), t('common.deleted'))}
      />
    </>
  )
}
