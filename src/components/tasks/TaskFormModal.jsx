import { useEffect, useState } from 'react'
import { Button, Form, Modal, Spinner } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'
import { tasksApi } from '@/api'
import { getErrorMessage, getFieldErrors } from '@/api/client'
import { useAuth } from '@/context/AuthContext'
import { errorText } from '@/utils/forms'
import ClientSelect from '@/components/common/ClientSelect'
import TaskFields from './TaskFields'
import { emptyTask, taskFormToPayload, taskToForm, validateTaskForm } from './taskForm'

/**
 * Create / edit a follow-up.
 *  - `task` → edit mode
 *  - `client` → client is fixed ({ id, name })
 *  - `defaults` → initial form values (e.g. dueAt from a calendar click)
 */
export default function TaskFormModal({ show, onHide, task, client, defaults, onSaved }) {
  const { t } = useTranslation()
  const { user } = useAuth()
  const [values, setValues] = useState(emptyTask(user.id))
  const [selectedClient, setSelectedClient] = useState(null)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!show) return
    setErrors({})
    setValues(task ? taskToForm(task) : emptyTask(user.id, defaults))
    setSelectedClient(task?.client || client || null)
    // reset only when the modal opens (parents may pass new object literals on every render)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show])

  const submit = async (e) => {
    e.preventDefault()
    const errs = validateTaskForm(values)
    if (!selectedClient) errs.clientId = 'required'
    setErrors(errs)
    if (Object.keys(errs).length) return

    setSaving(true)
    try {
      const payload = { ...taskFormToPayload(values), clientId: selectedClient.id }
      const res = task ? await tasksApi.update(task.id, payload) : await tasksApi.create(payload)
      toast.success(task ? t('tasks.updated') : t('tasks.created'))
      onSaved?.(res.data)
      onHide()
    } catch (err) {
      setErrors(getFieldErrors(err))
      toast.error(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered>
      <Form onSubmit={submit} noValidate>
        <Modal.Header closeButton>
          <Modal.Title>{task ? t('tasks.edit') : t('tasks.add')}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form.Group className="mb-3">
            <Form.Label>{t('tasks.fields.client')}</Form.Label>
            <ClientSelect
              value={selectedClient}
              onChange={setSelectedClient}
              disabled={!!client || !!task}
              isInvalid={!!errors.clientId}
            />
            {errors.clientId && <div className="invalid-feedback d-block">{errorText(t, errors, 'clientId')}</div>}
          </Form.Group>
          <TaskFields values={values} onChange={setValues} errors={errors} />
        </Modal.Body>
        <Modal.Footer>
          <Button variant="light" onClick={onHide}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" disabled={saving}>
            {saving && <Spinner size="sm" className="me-1" />}
            {t('common.save')}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
