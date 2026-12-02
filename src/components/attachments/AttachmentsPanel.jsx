import { useRef, useState } from 'react'
import { Button, Card, Form, ProgressBar } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'
import { attachmentsApi } from '@/api'
import { getErrorMessage } from '@/api/client'
import { useApi } from '@/hooks/useApi'
import { useAuth } from '@/context/AuthContext'
import { ATTACHMENT_ACCEPT, ATTACHMENT_ACCEPT_EXT, ATTACHMENT_MAX_SIZE } from '@/utils/constants'
import { formatDateTime, formatFileSize } from '@/utils/format'
import ConfirmModal from '@/components/common/ConfirmModal'
import EmptyState from '@/components/common/EmptyState'
import Loader from '@/components/common/Loader'
import ErrorState from '@/components/common/ErrorState'

const fileIcon = (mime) => {
  if (mime.startsWith('image/')) return 'file-earmark-image'
  if (mime === 'application/pdf') return 'file-earmark-pdf'
  if (mime.includes('word')) return 'file-earmark-word'
  if (mime.includes('sheet') || mime.includes('excel')) return 'file-earmark-excel'
  return 'file-earmark'
}

export default function AttachmentsPanel({ clientId, onChanged }) {
  const { t } = useTranslation()
  const { isAdmin } = useAuth()
  const { data, loading, error, reload } = useApi(() => attachmentsApi.list(clientId), [clientId])
  const [file, setFile] = useState(null)
  const [description, setDescription] = useState('')
  const [progress, setProgress] = useState(null)
  const [dragging, setDragging] = useState(false)
  const [deleting, setDeleting] = useState(null)
  const inputRef = useRef(null)

  const pick = (f) => {
    if (!f) return
    if (!ATTACHMENT_ACCEPT.includes(f.type)) return toast.error(t('attachments.unsupported'))
    if (f.size > ATTACHMENT_MAX_SIZE) return toast.error(t('attachments.tooLarge'))
    setFile(f)
  }

  const upload = async () => {
    setProgress(0)
    try {
      await attachmentsApi.upload(clientId, file, description, setProgress)
      toast.success(t('attachments.uploaded'))
      setFile(null)
      setDescription('')
      reload()
      onChanged?.()
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setProgress(null)
    }
  }

  const open = async (a) => {
    try {
      const blob = await attachmentsApi.download(a.id)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      if (a.mimeType.startsWith('image/') || a.mimeType === 'application/pdf') link.target = '_blank'
      else link.download = a.fileName
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }

  return (
    <>
      <Card className="mb-4">
        <Card.Body>
          {!file ? (
            <div
              className={`dropzone ${dragging ? 'active' : ''}`}
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault()
                setDragging(true)
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault()
                setDragging(false)
                pick(e.dataTransfer.files?.[0])
              }}
            >
              <i className="bi bi-cloud-arrow-up fs-3 text-primary" />
              <div className="fw-semibold mt-1">{t('attachments.dropHere')}</div>
              <div className="small text-muted-2">{t('attachments.limits')}</div>
              <input
                ref={inputRef}
                type="file"
                hidden
                accept={ATTACHMENT_ACCEPT_EXT}
                onChange={(e) => {
                  pick(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
            </div>
          ) : (
            <div>
              <div className="d-flex align-items-center gap-2 mb-3">
                <i className={`bi bi-${fileIcon(file.type)} fs-4 text-primary`} />
                <div className="min-w-0 flex-fill">
                  <div className="fw-semibold text-truncate">{file.name}</div>
                  <div className="small text-muted-2">{formatFileSize(file.size)}</div>
                </div>
                <Button variant="light" size="sm" onClick={() => setFile(null)} disabled={progress !== null}>
                  {t('common.cancel')}
                </Button>
              </div>
              <Form.Control
                className="mb-3"
                placeholder={t('attachments.descriptionPlaceholder')}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              {progress !== null && <ProgressBar now={progress} className="mb-3" style={{ height: '0.375rem' }} />}
              <Button onClick={upload} disabled={progress !== null}>
                <i className="bi bi-upload me-1" />
                {t('attachments.upload')}
              </Button>
            </div>
          )}
        </Card.Body>
      </Card>

      <Card>
        {loading && <Loader />}
        {error && <ErrorState message={error} onRetry={reload} />}
        {!loading && !error && data?.data.length === 0 && <EmptyState icon="paperclip" text={t('attachments.empty')} />}
        {!loading &&
          data?.data.map((a) => (
            <div key={a.id} className="list-row align-items-center">
              <span className="type-icon">
                <i className={`bi bi-${fileIcon(a.mimeType)}`} />
              </span>
              <div className="flex-fill min-w-0">
                <button type="button" className="btn btn-link p-0 fw-semibold text-decoration-none text-truncate d-block mw-100" onClick={() => open(a)}>
                  {a.fileName}
                </button>
                {a.description && <div className="small">{a.description}</div>}
                <div className="small text-muted-2">
                  {formatFileSize(a.size)} · {a.uploadedBy?.name} · {formatDateTime(a.createdAt)}
                </div>
              </div>
              <button type="button" className="icon-btn" onClick={() => open(a)} title={t('attachments.download')}>
                <i className="bi bi-download fs-6" />
              </button>
              {isAdmin && (
                <button type="button" className="icon-btn text-danger" onClick={() => setDeleting(a)} title={t('common.delete')}>
                  <i className="bi bi-trash3 fs-6" />
                </button>
              )}
            </div>
          ))}
      </Card>

      <ConfirmModal
        show={!!deleting}
        onHide={() => setDeleting(null)}
        title={t('attachments.deleteConfirm')}
        message={deleting?.fileName}
        onConfirm={async () => {
          try {
            await attachmentsApi.remove(deleting.id)
            toast.success(t('common.deleted'))
            reload()
            onChanged?.()
          } catch (err) {
            toast.error(getErrorMessage(err))
          }
        }}
      />
    </>
  )
}
