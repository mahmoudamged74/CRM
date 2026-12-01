import { http } from 'msw'
import { del as idbDel } from 'idb-keyval'
import { db, persist, uid, now } from '../db'
import {
  API, route, ok, created, noContent, readJson, validation, notFound, required, isEmail, isBlank,
  paginate, serializeClient, resolveAssignee, planSummary,
} from '../utils'
import { CLIENT_TYPES, CLIENT_STATUSES, CLIENT_SOURCES } from '@/utils/constants'
import { round2 } from '@/utils/installments'

const TEXT_FIELDS = [
  'name', 'phone', 'secondaryPhone', 'email', 'address', 'city', 'nationalId', 'jobTitle',
  'commercialRegister', 'taxNumber', 'industry', 'website', 'description',
]

function validateClient(body, partial = false) {
  const errors = partial ? {} : required(body, ['type', 'name', 'phone'])
  if (partial) ['name', 'phone'].forEach((f) => body[f] !== undefined && isBlank(body[f]) && (errors[f] = 'required'))
  if (body.type !== undefined && !CLIENT_TYPES.includes(body.type)) errors.type = 'invalid'
  if (body.status !== undefined && !CLIENT_STATUSES.includes(body.status)) errors.status = 'invalid'
  if (body.source && !CLIENT_SOURCES.includes(body.source)) errors.source = 'invalid'
  if (!isBlank(body.email) && !isEmail(body.email)) errors.email = 'invalid_email'
  if (body.assignedToId && !db.users.some((u) => u.id === body.assignedToId)) errors.assignedToId = 'invalid'
  if (body.contacts !== undefined) {
    if (!Array.isArray(body.contacts)) errors.contacts = 'invalid'
    else if (body.contacts.some((c) => isBlank(c.name))) errors.contacts = 'contact_name_required'
  }
  return errors
}

function applyClient(client, body) {
  TEXT_FIELDS.forEach((f) => body[f] !== undefined && (client[f] = String(body[f] ?? '').trim()))
  if (body.type !== undefined) client.type = body.type
  if (body.status !== undefined) client.status = body.status
  if (body.source !== undefined) client.source = body.source || 'other'
  if (body.assignedToId !== undefined) client.assignedToId = body.assignedToId || null
  if (body.tags !== undefined) client.tags = [...new Set((body.tags || []).map((t) => String(t).trim()).filter(Boolean))]
  if (body.contacts !== undefined) {
    client.contacts = body.contacts.map((c) => ({
      id: c.id || uid(),
      name: String(c.name || '').trim(),
      position: String(c.position || '').trim(),
      phone: String(c.phone || '').trim(),
      email: String(c.email || '').trim(),
    }))
  }
}

function clientStats(clientId) {
  const plans = db.plans.filter((p) => p.clientId === clientId).map(planSummary)
  return {
    notesCount: db.notes.filter((n) => n.clientId === clientId).length,
    pendingTasks: db.tasks.filter((t) => t.clientId === clientId && t.status === 'pending').length,
    attachmentsCount: db.attachments.filter((a) => a.clientId === clientId).length,
    totalAmount: round2(plans.reduce((s, p) => s + p.totalAmount, 0)),
    paidAmount: round2(plans.reduce((s, p) => s + p.paidAmount, 0)),
    remainingAmount: round2(plans.reduce((s, p) => s + p.remainingAmount, 0)),
    overdueAmount: round2(plans.reduce((s, p) => s + p.overdueAmount, 0)),
  }
}

export const clientsHandlers = [
  http.get(
    `${API}/clients/tags`,
    route(async () => ok([...new Set(db.clients.flatMap((c) => c.tags || []))].sort())),
  ),

  http.get(
    `${API}/clients`,
    route(async ({ query, user }) => {
      const search = (query.get('search') || '').trim().toLowerCase()
      const type = query.get('type')
      const status = query.get('status')
      const tag = query.get('tag')
      const assignedToId = resolveAssignee(query.get('assignedToId'), user)
      const sort = query.get('sort') || 'newest'

      const matches = (c) => {
        if (!search) return true
        const hay = [c.name, c.phone, c.secondaryPhone, c.email, c.city, ...(c.contacts || []).flatMap((x) => [x.name, x.phone])]
          .join(' ')
          .toLowerCase()
        return hay.includes(search)
      }

      let list = db.clients.filter(
        (c) =>
          matches(c) &&
          (!type || c.type === type) &&
          (!status || c.status === status) &&
          (!tag || (c.tags || []).includes(tag)) &&
          (!assignedToId || c.assignedToId === assignedToId),
      )
      list = list.map(serializeClient)
      if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'ar'))
      else if (sort === 'nextFollowUp')
        list.sort((a, b) => (a.nextFollowUp?.dueAt || '9999').localeCompare(b.nextFollowUp?.dueAt || '9999'))
      else list.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      return paginate(list, query)
    }),
  ),

  http.get(
    `${API}/clients/:id`,
    route(async ({ params }) => {
      const client = db.clients.find((c) => c.id === params.id)
      if (!client) return notFound()
      return ok({ ...serializeClient(client), stats: clientStats(client.id) })
    }),
  ),

  http.post(
    `${API}/clients`,
    route(async ({ request, user }) => {
      const body = await readJson(request)
      const errors = validateClient(body)
      if (Object.keys(errors).length) return validation(errors)
      const client = {
        id: uid(),
        contacts: [],
        tags: [],
        status: 'lead',
        source: 'other',
        assignedToId: user.id,
        createdById: user.id,
        createdAt: now(),
      }
      TEXT_FIELDS.forEach((f) => (client[f] = ''))
      applyClient(client, body)
      client.updatedAt = client.createdAt
      db.clients.push(client)
      persist()
      return created(serializeClient(client))
    }),
  ),

  http.patch(
    `${API}/clients/:id`,
    route(async ({ request, params }) => {
      const client = db.clients.find((c) => c.id === params.id)
      if (!client) return notFound()
      const body = await readJson(request)
      const errors = validateClient(body, true)
      if (Object.keys(errors).length) return validation(errors)
      applyClient(client, body)
      client.updatedAt = now()
      persist()
      return ok(serializeClient(client))
    }),
  ),

  // Admin only — deletes the client and everything related to it
  http.delete(
    `${API}/clients/:id`,
    route(
      async ({ params }) => {
        const idx = db.clients.findIndex((c) => c.id === params.id)
        if (idx === -1) return notFound()
        const id = params.id
        db.clients.splice(idx, 1)
        db.notes = db.notes.filter((n) => n.clientId !== id)
        db.tasks = db.tasks.filter((t) => t.clientId !== id)
        db.plans = db.plans.filter((p) => p.clientId !== id)
        db.installments = db.installments.filter((i) => i.clientId !== id)
        db.payments = db.payments.filter((p) => p.clientId !== id)
        db.attachments.filter((a) => a.clientId === id).forEach((a) => idbDel(`file:${a.id}`))
        db.attachments = db.attachments.filter((a) => a.clientId !== id)
        db.notifications = db.notifications.filter((n) => n.data?.clientId !== id)
        persist()
        return noContent()
      },
      { admin: true },
    ),
  ),
]
