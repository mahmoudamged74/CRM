import { http, HttpResponse } from 'msw'
import { get as idbGet, set as idbSet, del as idbDel } from 'idb-keyval'
import { db, persist, uid, now } from '../db'
import { API, route, ok, created, noContent, fail, validation, notFound, serializeAttachment } from '../utils'
import { ATTACHMENT_ACCEPT, ATTACHMENT_MAX_SIZE } from '@/utils/constants'

export const attachmentsHandlers = [
  http.get(
    `${API}/clients/:id/attachments`,
    route(async ({ params }) => {
      if (!db.clients.some((c) => c.id === params.id)) return notFound()
      return ok(
        db.attachments
          .filter((a) => a.clientId === params.id)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          .map(serializeAttachment),
      )
    }),
  ),

  /** multipart/form-data: file (required), description (optional) */
  http.post(
    `${API}/clients/:id/attachments`,
    route(async ({ request, params, user }) => {
      if (!db.clients.some((c) => c.id === params.id)) return notFound()
      const form = await request.formData()
      const file = form.get('file')
      if (!file || typeof file === 'string') return validation({ file: 'required' })
      if (file.size > ATTACHMENT_MAX_SIZE) return fail(413, 'FILE_TOO_LARGE', 'File exceeds 10MB')
      if (!ATTACHMENT_ACCEPT.includes(file.type)) return validation({ file: 'unsupported_type' })

      const attachment = {
        id: uid(),
        clientId: params.id,
        fileName: file.name,
        mimeType: file.type,
        size: file.size,
        description: String(form.get('description') || '').trim(),
        uploadedById: user.id,
        createdAt: now(),
      }
      await idbSet(`file:${attachment.id}`, new Blob([await file.arrayBuffer()], { type: file.type }))
      db.attachments.push(attachment)
      persist()
      return created(serializeAttachment(attachment))
    }),
  ),

  http.get(
    `${API}/attachments/:id/download`,
    route(async ({ params }) => {
      const attachment = db.attachments.find((a) => a.id === params.id)
      if (!attachment) return notFound()
      const blob = await idbGet(`file:${attachment.id}`)
      if (!blob) return notFound()
      return new HttpResponse(blob, {
        headers: {
          'Content-Type': attachment.mimeType,
          'Content-Disposition': `attachment; filename="${encodeURIComponent(attachment.fileName)}"`,
        },
      })
    }),
  ),

  http.delete(
    `${API}/attachments/:id`,
    route(
      async ({ params }) => {
        const idx = db.attachments.findIndex((a) => a.id === params.id)
        if (idx === -1) return notFound()
        db.attachments.splice(idx, 1)
        await idbDel(`file:${params.id}`)
        persist()
        return noContent()
      },
      { admin: true },
    ),
  ),
]
