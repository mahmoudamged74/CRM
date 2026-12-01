import { useState } from 'react'
import { Button, Form } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'
import { notesApi } from '@/api'
import { getErrorMessage } from '@/api/client'
import { useAuth } from '@/context/AuthContext'
import { NOTE_TYPE_ICON } from '@/utils/constants'
import { formatDateTime, fromNow } from '@/utils/format'
import ConfirmModal from '@/components/common/ConfirmModal'
import EmptyState from '@/components/common/EmptyState'

function FollowUpChip({ task }) {
  const { t } = useTranslation()
  const cls = task.status !== 'pending' ? 'done' : task.isOverdue ? 'overdue' : ''
  return (
    <span className={`followup-chip ${cls}`}>
      <i className="bi bi-alarm" />
      {t('notes.nextFollowUp')}: {task.title} · {formatDateTime(task.dueAt)}
    </span>
  )
}

function NoteItem({ note, isAdmin, onDelete, onUpdated }) {
  const { t } = useTranslation()
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(note.content)
  const [saving, setSaving] = useState(false)

  const save = async () => {
    if (!text.trim()) return
    setSaving(true)
    try {
      await notesApi.update(note.id, { content: text })
      toast.success(t('common.saved'))
      setEditing(false)
      onUpdated()
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="timeline-item">
      <span className="timeline-dot">
        <i className={`bi bi-${NOTE_TYPE_ICON[note.type]}`} />
      </span>
      <div className="timeline-body">
        <div className="d-flex flex-wrap align-items-center gap-2 small text-muted-2 mb-1">
          <span className="fw-semibold text-body">{t(`notes.types.${note.type}`)}</span>
          <span>·</span>
          <span title={formatDateTime(note.createdAt)}>{fromNow(note.createdAt)}</span>
          <span>·</span>
          <span>{note.createdBy?.name}</span>
          {note.taskId && (
            <span className="badge bg-success-subtle text-success-emphasis">{t('notes.fromTask')}</span>
          )}
          <span className="ms-auto d-flex gap-1">
            {!editing && (
              <button type="button" className="btn btn-link btn-sm p-0 text-muted-2" onClick={() => setEditing(true)} title={t('common.edit')}>
                <i className="bi bi-pencil" />
              </button>
            )}
            {isAdmin && (
              <button type="button" className="btn btn-link btn-sm p-0 text-danger ms-2" onClick={() => onDelete(note)} title={t('common.delete')}>
                <i className="bi bi-trash3" />
              </button>
            )}
          </span>
        </div>
        {editing ? (
          <>
            <Form.Control as="textarea" rows={3} value={text} onChange={(e) => setText(e.target.value)} />
            <div className="d-flex gap-2 justify-content-end mt-2">
              <Button size="sm" variant="light" onClick={() => { setEditing(false); setText(note.content) }}>
                {t('common.cancel')}
              </Button>
              <Button size="sm" onClick={save} disabled={saving}>
                {t('common.save')}
              </Button>
            </div>
          </>
        ) : (
          <div style={{ whiteSpace: 'pre-wrap' }}>{note.content}</div>
        )}
        {note.followUp && (
          <div className="mt-2">
            <FollowUpChip task={note.followUp} />
          </div>
        )}
      </div>
    </div>
  )
}

export default function NotesTimeline({ notes, onChanged }) {
  const { t } = useTranslation()
  const { isAdmin } = useAuth()
  const [deleting, setDeleting] = useState(null)

  if (!notes?.length) return <EmptyState icon="chat-square-text" title={t('notes.emptyTitle')} text={t('notes.empty')} />

  return (
    <>
      <div className="timeline">
        {notes.map((n) => (
          <NoteItem key={n.id} note={n} isAdmin={isAdmin} onDelete={setDeleting} onUpdated={onChanged} />
        ))}
      </div>
      <ConfirmModal
        show={!!deleting}
        onHide={() => setDeleting(null)}
        title={t('notes.deleteConfirm')}
        onConfirm={async () => {
          try {
            await notesApi.remove(deleting.id)
            toast.success(t('common.deleted'))
            onChanged()
          } catch (err) {
            toast.error(getErrorMessage(err))
          }
        }}
      />
    </>
  )
}
