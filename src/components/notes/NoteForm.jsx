import { useState } from 'react'
import { Button, Card, Form, Spinner, ToggleButton, ToggleButtonGroup } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'
import { notesApi } from '@/api'
import { getErrorMessage, getFieldErrors } from '@/api/client'
import { useAuth } from '@/context/AuthContext'
import { NOTE_TYPES, NOTE_TYPE_ICON } from '@/utils/constants'
import { errorText } from '@/utils/forms'
import TaskFields from '@/components/tasks/TaskFields'
import { emptyTask, taskFormToPayload, validateTaskForm } from '@/components/tasks/taskForm'

/** Log an interaction with the client and optionally schedule the next follow-up. */
export default function NoteForm({ clientId, onCreated }) {
  const { t } = useTranslation()
  const { user } = useAuth()
  const [type, setType] = useState('call')
  const [content, setContent] = useState('')
  const [withFollowUp, setWithFollowUp] = useState(false)
  const [followUp, setFollowUp] = useState(emptyTask(user.id))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const reset = () => {
    setContent('')
    setWithFollowUp(false)
    setFollowUp(emptyTask(user.id))
    setErrors({})
  }

  const submit = async (e) => {
    e.preventDefault()
    const errs = content.trim() ? {} : { content: 'required' }
    if (withFollowUp) Object.assign(errs, validateTaskForm(followUp, 'followUp.'))
    setErrors(errs)
    if (Object.keys(errs).length) return
    setSaving(true)
    try {
      const payload = { type, content: content.trim() }
      if (withFollowUp) payload.followUp = taskFormToPayload(followUp)
      const res = await notesApi.create(clientId, payload)
      toast.success(withFollowUp ? t('notes.createdWithFollowUp') : t('notes.created'))
      reset()
      onCreated?.(res.data)
    } catch (err) {
      setErrors(getFieldErrors(err))
      toast.error(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card className="mb-4">
      <Card.Body>
        <Form onSubmit={submit} noValidate>
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
            <span className="fw-semibold">{t('notes.add')}</span>
            <ToggleButtonGroup type="radio" name="note-type" value={type} onChange={setType} size="sm" className="flex-wrap">
              {NOTE_TYPES.map((nt) => (
                <ToggleButton key={nt} id={`nt-${nt}`} value={nt} variant="outline-primary" title={t(`notes.types.${nt}`)}>
                  <i className={`bi bi-${NOTE_TYPE_ICON[nt]}`} />
                  <span className="d-none d-xl-inline ms-1">{t(`notes.types.${nt}`)}</span>
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
          </div>
          <Form.Control
            as="textarea"
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={t('notes.placeholder')}
            isInvalid={!!errors.content}
          />
          <Form.Control.Feedback type="invalid">{errorText(t, errors, 'content')}</Form.Control.Feedback>

          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-3">
            <Form.Check
              type="switch"
              id="note-followup"
              label={
                <span>
                  <i className="bi bi-alarm me-1" />
                  {t('notes.addFollowUp')}
                </span>
              }
              checked={withFollowUp}
              onChange={(e) => setWithFollowUp(e.target.checked)}
            />
            {!withFollowUp && (
              <Button type="submit" disabled={saving}>
                {saving && <Spinner size="sm" className="me-1" />}
                {t('notes.save')}
              </Button>
            )}
          </div>

          {withFollowUp && (
            <>
              <div className="border rounded-3 p-3 mt-3 bg-body-tertiary">
                <TaskFields values={followUp} onChange={setFollowUp} errors={errors} prefix="followUp." compact />
              </div>
              <div className="text-end mt-3">
                <Button type="submit" disabled={saving}>
                  {saving && <Spinner size="sm" className="me-1" />}
                  {t('notes.saveWithFollowUp')}
                </Button>
              </div>
            </>
          )}
        </Form>
      </Card.Body>
    </Card>
  )
}
