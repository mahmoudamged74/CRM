import { http } from 'msw'
import { db, persist, uid, now } from '../db'
import { API, route, ok, created, noContent, readJson, validation, notFound, isBlank, serializeNote } from '../utils'
import { NOTE_TYPES } from '@/utils/constants'
import { createTask, validateTask } from './tasks'

export const notesHandlers = [
  http.get(
    `${API}/clients/:id/notes`,
    route(async ({ params }) => {
      if (!db.clients.some((c) => c.id === params.id)) return notFound()
      const list = db.notes
        .filter((n) => n.clientId === params.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map(serializeNote)
      return ok(list)
    }),
  ),

  /**
   * Body: { type, content, followUp?: { title, type, dueAt, assignedToId, description } }
   * When `followUp` is sent, a task is created and linked to the note.
   */
  http.post(
    `${API}/clients/:id/notes`,
    route(async ({ request, params, user }) => {
      const client = db.clients.find((c) => c.id === params.id)
      if (!client) return notFound()
      const body = await readJson(request)
      const errors = {}
      if (!NOTE_TYPES.includes(body.type)) errors.type = 'invalid'
      if (isBlank(body.content)) errors.content = 'required'
      if (body.followUp) {
        const fErrors = validateTask({ ...body.followUp, clientId: client.id })
        Object.entries(fErrors).forEach(([k, v]) => (errors[`followUp.${k}`] = v))
      }
      if (Object.keys(errors).length) return validation(errors)

      const note = {
        id: uid(),
        clientId: client.id,
        type: body.type,
        content: String(body.content).trim(),
        taskId: null,
        createdById: user.id,
        createdAt: now(),
        updatedAt: now(),
      }
      db.notes.push(note)
      if (body.followUp) createTask({ ...body.followUp, clientId: client.id, noteId: note.id }, user)
      persist()
      return created(serializeNote(note))
    }),
  ),

  http.patch(
    `${API}/notes/:id`,
    route(async ({ request, params }) => {
      const note = db.notes.find((n) => n.id === params.id)
      if (!note) return notFound()
      const body = await readJson(request)
      if (body.content !== undefined && isBlank(body.content)) return validation({ content: 'required' })
      if (body.type !== undefined && !NOTE_TYPES.includes(body.type)) return validation({ type: 'invalid' })
      if (body.content !== undefined) note.content = String(body.content).trim()
      if (body.type !== undefined) note.type = body.type
      note.updatedAt = now()
      persist()
      return ok(serializeNote(note))
    }),
  ),

  http.delete(
    `${API}/notes/:id`,
    route(
      async ({ params }) => {
        const idx = db.notes.findIndex((n) => n.id === params.id)
        if (idx === -1) return notFound()
        db.notes.splice(idx, 1)
        db.tasks.forEach((t) => t.noteId === params.id && (t.noteId = null))
        persist()
        return noContent()
      },
      { admin: true },
    ),
  ),
]
