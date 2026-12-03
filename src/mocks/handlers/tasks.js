import { http } from 'msw'
import dayjs from 'dayjs'
import { db, persist, uid, now } from '../db'
import {
  API, route, ok, created, noContent, fail, readJson, validation, notFound, required, isDate,
  paginate, serializeTask, serializeNote, resolveAssignee,
} from '../utils'
import { TASK_TYPES, NOTE_TYPES } from '@/utils/constants'
import { notifyTaskAssigned, removeNotifications } from '../notifier'

export function validateTask(body, partial = false) {
  const errors = partial ? {} : required(body, ['clientId', 'title', 'type', 'dueAt'])
  if (body.clientId !== undefined && !db.clients.some((c) => c.id === body.clientId)) errors.clientId = 'invalid'
  if (body.type !== undefined && !TASK_TYPES.includes(body.type)) errors.type = 'invalid'
  if (body.dueAt !== undefined && !isDate(body.dueAt)) errors.dueAt = 'invalid_date'
  if (body.assignedToId && !db.users.some((u) => u.id === body.assignedToId && u.isActive)) errors.assignedToId = 'invalid'
  return errors
}

export function createTask(body, user) {
  const task = {
    id: uid(),
    clientId: body.clientId,
    noteId: body.noteId || null,
    title: String(body.title).trim(),
    description: String(body.description || '').trim(),
    type: body.type,
    dueAt: dayjs(body.dueAt).toISOString(),
    status: 'pending',
    assignedToId: body.assignedToId || user.id,
    result: '',
    completedAt: null,
    completedById: null,
    createdById: user.id,
    createdAt: now(),
    updatedAt: now(),
  }
  db.tasks.push(task)
  notifyTaskAssigned(task, user)
  return task
}

/** Scope rules — overdue: pending & due before today, today: pending & due today,
 * upcoming: pending & due after today, completed: done or cancelled. */
function inScope(task, scope) {
  const due = dayjs(task.dueAt)
  const today = dayjs()
  switch (scope) {
    case 'today':
      return task.status === 'pending' && due.isSame(today, 'day')
    case 'overdue':
      return task.status === 'pending' && due.isBefore(today, 'day')
    case 'upcoming':
      return task.status === 'pending' && due.isAfter(today, 'day')
    case 'completed':
      return task.status !== 'pending'
    case 'pending':
      return task.status === 'pending'
    default:
      return true
  }
}

function filterTasks(query, user) {
  const assignedToId = resolveAssignee(query.get('assignedToId'), user)
  const clientId = query.get('clientId')
  const type = query.get('type')
  const from = query.get('from')
  const to = query.get('to')
  const search = (query.get('search') || '').trim().toLowerCase()
  return db.tasks.filter((t) => {
    if (assignedToId && t.assignedToId !== assignedToId) return false
    if (clientId && t.clientId !== clientId) return false
    if (type && t.type !== type) return false
    if (from && dayjs(t.dueAt).isBefore(dayjs(from))) return false
    if (to && dayjs(t.dueAt).isAfter(dayjs(to))) return false
    if (search) {
      const clientName = db.clients.find((c) => c.id === t.clientId)?.name || ''
      if (!`${t.title} ${clientName}`.toLowerCase().includes(search)) return false
    }
    return true
  })
}

const findPending = (id) => {
  const task = db.tasks.find((t) => t.id === id)
  if (!task) throw notFound()
  if (task.status !== 'pending') throw fail(409, 'TASK_NOT_PENDING', 'Task is already completed or cancelled')
  return task
}

export const tasksHandlers = [
  http.get(
    `${API}/tasks/counts`,
    route(async ({ query, user }) => {
      const list = filterTasks(query, user)
      return ok({
        today: list.filter((t) => inScope(t, 'today')).length,
        overdue: list.filter((t) => inScope(t, 'overdue')).length,
        upcoming: list.filter((t) => inScope(t, 'upcoming')).length,
        completed: list.filter((t) => inScope(t, 'completed')).length,
      })
    }),
  ),

  http.get(
    `${API}/tasks`,
    route(async ({ query, user }) => {
      const scope = query.get('scope') || 'all'
      const status = query.get('status')
      let list = filterTasks(query, user).filter((t) => inScope(t, scope) && (!status || t.status === status))
      if (scope === 'completed') list.sort((a, b) => (b.completedAt || b.updatedAt).localeCompare(a.completedAt || a.updatedAt))
      else list.sort((a, b) => a.dueAt.localeCompare(b.dueAt))
      return paginate(list.map(serializeTask), query)
    }),
  ),

  http.get(
    `${API}/tasks/:id`,
    route(async ({ params }) => {
      const task = db.tasks.find((t) => t.id === params.id)
      return task ? ok(serializeTask(task)) : notFound()
    }),
  ),

  http.post(
    `${API}/tasks`,
    route(async ({ request, user }) => {
      const body = await readJson(request)
      const errors = validateTask(body)
      if (Object.keys(errors).length) return validation(errors)
      const task = createTask(body, user)
      persist()
      return created(serializeTask(task))
    }),
  ),

  http.patch(
    `${API}/tasks/:id`,
    route(async ({ request, params, user }) => {
      const task = findPending(params.id)
      const body = await readJson(request)
      const errors = validateTask(body, true)
      if (Object.keys(errors).length) return validation(errors)
      const prevAssignee = task.assignedToId
      ;['title', 'description'].forEach((k) => body[k] !== undefined && (task[k] = String(body[k]).trim()))
      if (body.type !== undefined) task.type = body.type
      if (body.clientId !== undefined) task.clientId = body.clientId
      if (body.dueAt !== undefined) task.dueAt = dayjs(body.dueAt).toISOString()
      if (body.assignedToId) task.assignedToId = body.assignedToId
      task.updatedAt = now()
      if (task.assignedToId !== prevAssignee) notifyTaskAssigned(task, user)
      persist()
      return ok(serializeTask(task))
    }),
  ),

  /**
   * Body: { result, noteType?, nextFollowUp?: { title, type, dueAt, assignedToId, description } }
   * Marks the task as done, logs the result as a note in the client timeline
   * and optionally schedules the next follow-up.
   */
  http.post(
    `${API}/tasks/:id/complete`,
    route(async ({ request, params, user }) => {
      const task = findPending(params.id)
      const body = await readJson(request)
      const errors = {}
      if (body.noteType && !NOTE_TYPES.includes(body.noteType)) errors.noteType = 'invalid'
      if (body.nextFollowUp) {
        const fErrors = validateTask({ ...body.nextFollowUp, clientId: task.clientId })
        Object.entries(fErrors).forEach(([k, v]) => (errors[`nextFollowUp.${k}`] = v))
      }
      if (Object.keys(errors).length) return validation(errors)

      task.status = 'done'
      task.result = String(body.result || '').trim()
      task.completedAt = now()
      task.completedById = user.id
      task.updatedAt = now()

      const defaultNoteType = NOTE_TYPES.includes(task.type) ? task.type : 'other'
      const note = {
        id: uid(),
        clientId: task.clientId,
        type: body.noteType || defaultNoteType,
        content: task.result ? `${task.title}: ${task.result}` : task.title,
        taskId: task.id,
        createdById: user.id,
        createdAt: now(),
        updatedAt: now(),
      }
      db.notes.push(note)

      let nextTask = null
      if (body.nextFollowUp) nextTask = createTask({ ...body.nextFollowUp, clientId: task.clientId, noteId: note.id }, user)
      persist()
      return ok({
        task: serializeTask(task),
        note: serializeNote(note),
        nextTask: nextTask ? serializeTask(nextTask) : null,
      })
    }),
  ),

  http.post(
    `${API}/tasks/:id/cancel`,
    route(async ({ params, user }) => {
      const task = findPending(params.id)
      task.status = 'cancelled'
      task.completedAt = now()
      task.completedById = user.id
      task.updatedAt = now()
      persist()
      return ok(serializeTask(task))
    }),
  ),

  http.delete(
    `${API}/tasks/:id`,
    route(
      async ({ params }) => {
        const idx = db.tasks.findIndex((t) => t.id === params.id)
        if (idx === -1) return notFound()
        const [removed] = db.tasks.splice(idx, 1)
        removeNotifications({ taskIds: [removed.id] })
        persist()
        return noContent()
      },
      { admin: true },
    ),
  ),
]
