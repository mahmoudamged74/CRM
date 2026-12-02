import { useEffect, useState } from 'react'
import { Button, Form, Modal, Spinner } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'
import { tasksApi } from '@/api'
import { getErrorMessage, getFieldErrors } from '@/api/client'
import { useAuth } from '@/context/AuthContext'
import { NOTE_TYPES, NOTE_TYPE_ICON } from '@/utils/constants'
import AppSelect from '@/components/common/AppSelect'
import { formatDateTime } from '@/utils/format'
import TaskFields from './TaskFields'
import { emptyTask, taskFormToPayload, validateTaskForm } from './taskForm'

/** Complete a follow-up: write the result and (optionally) schedule the next one. */
export default function CompleteTaskModal({ show, onHide, task, onDone }) {
  const { t } = useTranslation()
  const { user } = useAuth()
  const [result, setResult] = useState('')
  const [noteType, setNoteType] = useState('call')
  const [scheduleNext, setScheduleNext] = useState(true)
  const [next, setNext] = useState(emptyTask(user.id))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!show || !task) return
    setResult('')
    setErrors({})
    setNoteType(NOTE_TYPES.includes(task.type) ? task.type : 'other')
    setScheduleNext(task.type !== 'payment')
    setNext(emptyTask(user.id, { type: task.type, assignedToId: task.assignedTo?.id || user.id }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, task?.id])

  const submit = async (e) => {
    e.preventDefault()
    const errs = scheduleNext ? validateTaskForm(next, 'nextFollowUp.') : {}
    setErrors(errs)
    if (Object.keys(errs).length) return
    setSaving(true)
    try {
      const payload = { result, noteType }
      if (scheduleNext) payload.nextFollowUp = taskFormToPayload(next)
      const res = await tasksApi.complete(task.id, payload)
      toast.success(t('tasks.completed'))
      onDone?.(res.data)
      onHide()
    } catch (err) {
      setErrors(getFieldErrors(err))
      toast.error(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  if (!task) return null

  return (
    <Modal show={show} onHide={onHide} centered size="lg">
      <Form onSubmit={submit} noValidate>
        <Modal.Header closeButton>
          <Modal.Title>{t('tasks.complete')}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <div className="p-3 rounded-3 bg-body-tertiary mb-3">
            <div className="fw-semibold">{task.title}</div>
            <div className="small text-muted-2">
              {task.client?.name} · {formatDateTime(task.dueAt)}
            </div>
          </div>

          <Form.Group className="mb-3">
            <Form.Label>{t('tasks.result')}</Form.Label>
            <Form.Control
              as="textarea"
              rows={3}
              value={result}
              onChange={(e) => setResult(e.target.value)}
              placeholder={t('tasks.resultPlaceholder')}
              autoFocus
            />
          </Form.Group>
          <Form.Group className="mb-3" style={{ maxWidth: '16.25rem' }}>
            <Form.Label>{t('notes.fields.type')}</Form.Label>
            <AppSelect
              value={noteType}
              onChange={setNoteType}
              options={NOTE_TYPES.map((type) => ({ value: type, label: t(`notes.types.${type}`), icon: NOTE_TYPE_ICON[type] }))}
            />
          </Form.Group>

          <Form.Check
            type="switch"
            id="schedule-next"
            className="mb-3 fw-medium"
            label={t('tasks.scheduleNext')}
            checked={scheduleNext}
            onChange={(e) => setScheduleNext(e.target.checked)}
          />
          {scheduleNext && (
            <div className="border rounded-3 p-3">
              <TaskFields values={next} onChange={setNext} errors={errors} prefix="nextFollowUp." compact />
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="light" onClick={onHide}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" variant="success" disabled={saving}>
            {saving ? <Spinner size="sm" className="me-1" /> : <i className="bi bi-check2-circle me-1" />}
            {t('tasks.markDone')}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
