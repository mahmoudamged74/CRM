import { HttpResponse, delay } from 'msw'
import dayjs from 'dayjs'
import { db } from './db'
import { installmentStatus, round2 } from '@/utils/installments'

export const API = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '')

// ---------- Responses ----------
export const ok = (data, init) => HttpResponse.json({ data }, init)
export const created = (data) => HttpResponse.json({ data }, { status: 201 })
export const noContent = () => new HttpResponse(null, { status: 204 })
export const fail = (status, code, message, errors) =>
  HttpResponse.json({ message, code, ...(errors ? { errors } : {}) }, { status })

export const notFound = () => fail(404, 'NOT_FOUND', 'Resource not found')
export const forbidden = () => fail(403, 'FORBIDDEN', 'You do not have permission to perform this action')
export const validation = (errors) => fail(422, 'VALIDATION_ERROR', 'The given data was invalid', errors)

// ---------- Handler wrapper ----------
/**
 * Wraps a resolver with: network delay, authentication, role check and error handling.
 * Throwing a Response inside a resolver returns it directly.
 */
export const route =
  (resolver, { auth = true, admin = false } = {}) =>
  async (info) => {
    await delay(150 + Math.random() * 250)
    try {
      let user = null
      if (auth) {
        user = authenticate(info.request)
        if (!user) return fail(401, 'UNAUTHENTICATED', 'Unauthenticated')
        if (admin && user.role !== 'admin') return forbidden()
      }
      return await resolver({ ...info, user, query: new URL(info.request.url).searchParams })
    } catch (e) {
      if (e instanceof Response) return e
      console.error('[mock api]', e)
      return fail(500, 'SERVER_ERROR', 'Internal server error')
    }
  }

export function authenticate(request) {
  const header = request.headers.get('Authorization') || ''
  const token = header.replace(/^Bearer\s+/i, '')
  const userId = token && db.sessions[token]
  const user = userId && db.users.find((u) => u.id === userId)
  return user && user.isActive ? user : null
}

export const readJson = async (request) => {
  try {
    return await request.json()
  } catch {
    return {}
  }
}

// ---------- Pagination ----------
export function paginate(list, query, extraMeta = {}) {
  const page = Math.max(1, parseInt(query.get('page'), 10) || 1)
  const pageSize = Math.min(100, Math.max(1, parseInt(query.get('pageSize'), 10) || 20))
  const total = list.length
  return HttpResponse.json({
    data: list.slice((page - 1) * pageSize, page * pageSize),
    meta: { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)), ...extraMeta },
  })
}

// ---------- Validation helpers ----------
export const isBlank = (v) => v === undefined || v === null || String(v).trim() === ''
export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || ''))
export const isDate = (v) => !isBlank(v) && dayjs(v).isValid()

export function required(body, fields) {
  const errors = {}
  fields.forEach((f) => {
    if (isBlank(body[f])) errors[f] = 'required'
  })
  return errors
}

// ---------- Lookups ----------
export const userRef = (id) => {
  const u = db.users.find((x) => x.id === id)
  return u ? { id: u.id, name: u.name } : null
}
export const clientRef = (id) => {
  const c = db.clients.find((x) => x.id === id)
  return c ? { id: c.id, name: c.name, type: c.type, phone: c.phone } : null
}

// ---------- Serializers (shape of API responses) ----------
export function serializeUser(u) {
  const { password, ...rest } = u // eslint-disable-line no-unused-vars
  return rest
}

export function isTaskOverdue(task) {
  return task.status === 'pending' && dayjs(task.dueAt).isBefore(dayjs())
}

export function serializeTask(task) {
  const { assignedToId, createdById, completedById, ...rest } = task
  return {
    ...rest,
    client: clientRef(task.clientId),
    assignedTo: userRef(assignedToId),
    createdBy: userRef(createdById),
    completedBy: completedById ? userRef(completedById) : null,
    isOverdue: isTaskOverdue(task),
  }
}

export function nextFollowUp(clientId) {
  const next = db.tasks
    .filter((t) => t.clientId === clientId && t.status === 'pending')
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt))[0]
  return next ? { id: next.id, title: next.title, type: next.type, dueAt: next.dueAt, isOverdue: isTaskOverdue(next) } : null
}

export function serializeClient(c) {
  const { assignedToId, createdById, ...rest } = c
  return {
    ...rest,
    assignedTo: userRef(assignedToId),
    createdBy: userRef(createdById),
    nextFollowUp: nextFollowUp(c.id),
  }
}

export function serializeNote(n) {
  const { createdById, ...rest } = n
  const followUp = db.tasks.find((t) => t.noteId === n.id)
  return {
    ...rest,
    createdBy: userRef(createdById),
    followUp: followUp ? serializeTask(followUp) : null,
  }
}

export function serializePayment(p) {
  const { createdById, ...rest } = p
  return { ...rest, createdBy: userRef(createdById) }
}

export function serializeInstallment(i, { withRefs = false } = {}) {
  const paidAmount = round2(i.paidAmount)
  const out = {
    ...i,
    note: i.note || '',
    paidAmount,
    remainingAmount: round2(i.amount - paidAmount),
    status: installmentStatus(i),
    payments: db.payments
      .filter((p) => p.installmentId === i.id)
      .sort((a, b) => a.paidAt.localeCompare(b.paidAt))
      .map(serializePayment),
  }
  if (withRefs) {
    const plan = db.plans.find((p) => p.id === i.planId)
    out.client = clientRef(i.clientId)
    out.plan = plan ? { id: plan.id, title: plan.title } : null
  }
  return out
}

export function planSummary(plan) {
  const items = db.installments.filter((i) => i.planId === plan.id).map((i) => serializeInstallment(i))
  const paidAmount = round2(items.reduce((s, i) => s + i.paidAmount, 0))
  const overdue = items.filter((i) => i.status === 'overdue')
  const next = items.filter((i) => i.status !== 'paid').sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0]
  return {
    totalAmount: round2(plan.totalAmount),
    paidAmount,
    remainingAmount: round2(plan.totalAmount - paidAmount),
    overdueAmount: round2(overdue.reduce((s, i) => s + i.remainingAmount, 0)),
    installmentsCount: items.length,
    paidInstallments: items.filter((i) => i.status === 'paid').length,
    nextDue: next ? { id: next.id, number: next.number, dueDate: next.dueDate, amount: next.remainingAmount } : null,
  }
}

export function serializePlan(plan) {
  const { createdById, ...rest } = plan
  const installments = db.installments
    .filter((i) => i.planId === plan.id)
    .sort((a, b) => a.number - b.number)
    .map((i) => serializeInstallment(i))
  return {
    ...rest,
    mode: plan.mode || 'auto', // plans created before custom payments existed are automatic
    createdBy: userRef(createdById),
    installments,
    summary: planSummary(plan),
  }
}

export function serializeAttachment(a) {
  const { uploadedById, ...rest } = a
  return { ...rest, uploadedBy: userRef(uploadedById), downloadUrl: `${API}/attachments/${a.id}/download` }
}

/** Resolves `assignedToId=me` to the current user id */
export const resolveAssignee = (value, user) => (value === 'me' ? user.id : value)
