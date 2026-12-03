import { http } from 'msw'
import dayjs from 'dayjs'
import { db, persist, uid, now } from '../db'
import {
  API, route, ok, created, noContent, fail, readJson, validation, notFound, isBlank, isDate,
  paginate, serializePlan, serializeInstallment, resolveAssignee,
} from '../utils'
import { PLAN_FREQUENCIES, PAYMENT_METHODS } from '@/utils/constants'
import { generateSchedule, installmentStatus, round2 } from '@/utils/installments'
import { removeNotifications } from '../notifier'

function validatePlan(b) {
  const errors = {}
  const total = Number(b.totalAmount)
  const down = Number(b.downPayment || 0)
  const count = Number(b.installmentsCount || 0)
  if (isBlank(b.title)) errors.title = 'required'
  if (!(total > 0)) errors.totalAmount = 'positive'
  if (down < 0 || down > total) errors.downPayment = 'invalid'
  if (!isDate(b.startDate)) errors.startDate = 'invalid_date'
  if (round2(total - down) > 0) {
    if (!Number.isInteger(count) || count < 1 || count > 120) errors.installmentsCount = 'range_1_120'
    if (!PLAN_FREQUENCIES.includes(b.frequency)) errors.frequency = 'invalid'
    if (!isDate(b.firstDueDate)) errors.firstDueDate = 'invalid_date'
  }
  return errors
}

/** mode = "manual": the user lists every payment (amount + due date); their sum must equal the total */
function validateManualPlan(b) {
  const errors = {}
  const total = Number(b.totalAmount)
  if (isBlank(b.title)) errors.title = 'required'
  if (!(total > 0)) errors.totalAmount = 'positive'
  const payments = Array.isArray(b.payments) ? b.payments : []
  if (!payments.length) errors.payments = 'min_one_payment'
  if (payments.length > 120) errors.payments = 'range_1_120'
  payments.forEach((p, i) => {
    if (!(Number(p.amount) > 0)) errors[`payments.${i}.amount`] = 'positive'
    if (!isDate(p.dueDate)) errors[`payments.${i}.dueDate`] = 'invalid_date'
  })
  const sum = round2(payments.reduce((s, p) => s + (Number(p.amount) || 0), 0))
  if (payments.length && total > 0 && sum !== round2(total)) errors.payments = 'sum_mismatch'
  if (b.firstPaymentPaid && b.firstPaymentMethod && !PAYMENT_METHODS.includes(b.firstPaymentMethod)) errors.firstPaymentMethod = 'invalid'
  return errors
}

/**
 * After adding / removing / editing installments: total = sum of amounts,
 * regular installments renumbered 1..N by due date (down payment stays #0).
 */
function syncPlan(planId) {
  const plan = db.plans.find((p) => p.id === planId)
  if (!plan) return
  const items = db.installments.filter((i) => i.planId === planId)
  items
    .filter((i) => !i.isDownPayment)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.number - b.number)
    .forEach((i, idx) => (i.number = idx + 1))
  plan.totalAmount = round2(items.reduce((s, i) => s + i.amount, 0))
  plan.installmentsCount = items.filter((i) => !i.isDownPayment).length
  if (plan.mode === 'manual' && items.length) {
    const first = items.map((i) => i.dueDate).sort()[0]
    plan.startDate = first
    plan.firstDueDate = first
  }
}

function addPayment(inst, { amount, paidAt, method, note }, user) {
  const payment = {
    id: uid(),
    installmentId: inst.id,
    planId: inst.planId,
    clientId: inst.clientId,
    amount: round2(amount),
    paidAt: dayjs(paidAt).format('YYYY-MM-DD'),
    method,
    note: String(note || '').trim(),
    createdById: user.id,
    createdAt: now(),
  }
  db.payments.push(payment)
  inst.paidAmount = round2(inst.paidAmount + payment.amount)
  return payment
}

function inScope(inst, scope) {
  const status = installmentStatus(inst)
  switch (scope) {
    case 'upcoming':
      return status !== 'paid' && status !== 'overdue'
    case 'overdue':
      return status === 'overdue'
    case 'paid':
      return status === 'paid'
    case 'unpaid':
      return status !== 'paid'
    default:
      return true
  }
}

export const installmentsHandlers = [
  http.get(
    `${API}/clients/:id/payment-plans`,
    route(async ({ params }) => {
      if (!db.clients.some((c) => c.id === params.id)) return notFound()
      return ok(
        db.plans
          .filter((p) => p.clientId === params.id)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          .map(serializePlan),
      )
    }),
  ),

  http.post(
    `${API}/clients/:id/payment-plans`,
    route(async ({ request, params, user }) => {
      const client = db.clients.find((c) => c.id === params.id)
      if (!client) return notFound()
      const body = await readJson(request)

      // ---------- custom payments ----------
      if (body.mode === 'manual') {
        const errors = validateManualPlan(body)
        if (Object.keys(errors).length) return validation(errors)
        const rows = body.payments
          .map((p) => ({ amount: round2(p.amount), dueDate: dayjs(p.dueDate).format('YYYY-MM-DD'), note: String(p.note || '').trim() }))
          .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        const plan = {
          id: uid(),
          clientId: client.id,
          mode: 'manual',
          title: String(body.title).trim(),
          totalAmount: round2(body.totalAmount),
          downPayment: 0,
          installmentsCount: rows.length,
          frequency: null,
          startDate: rows[0].dueDate,
          firstDueDate: rows[0].dueDate,
          currency: 'SAR',
          notes: String(body.notes || '').trim(),
          createdById: user.id,
          createdAt: now(),
        }
        db.plans.push(plan)
        rows.forEach((row, i) => {
          const inst = { id: uid(), planId: plan.id, clientId: client.id, number: i + 1, isDownPayment: false, ...row, paidAmount: 0 }
          db.installments.push(inst)
          if (i === 0 && body.firstPaymentPaid) {
            const paidAt = dayjs(row.dueDate).isAfter(dayjs(), 'day') ? dayjs() : dayjs(row.dueDate)
            addPayment(inst, { amount: row.amount, paidAt, method: body.firstPaymentMethod || 'cash' }, user)
          }
        })
        persist()
        return created(serializePlan(plan))
      }

      // ---------- automatic schedule ----------
      const errors = validatePlan(body)
      if (Object.keys(errors).length) return validation(errors)

      const plan = {
        mode: 'auto',
        id: uid(),
        clientId: client.id,
        title: String(body.title).trim(),
        totalAmount: round2(body.totalAmount),
        downPayment: round2(body.downPayment || 0),
        installmentsCount: Number(body.installmentsCount || 0),
        frequency: body.frequency || 'monthly',
        startDate: dayjs(body.startDate).format('YYYY-MM-DD'),
        firstDueDate: body.firstDueDate ? dayjs(body.firstDueDate).format('YYYY-MM-DD') : null,
        currency: 'SAR',
        notes: String(body.notes || '').trim(),
        createdById: user.id,
        createdAt: now(),
      }
      db.plans.push(plan)
      generateSchedule(plan).forEach((row) => {
        const inst = { id: uid(), planId: plan.id, clientId: client.id, ...row, paidAmount: 0 }
        db.installments.push(inst)
        if (row.isDownPayment && body.downPaymentPaid) {
          addPayment(inst, { amount: row.amount, paidAt: plan.startDate, method: body.downPaymentMethod || 'cash' }, user)
        }
      })
      persist()
      return created(serializePlan(plan))
    }),
  ),

  http.patch(
    `${API}/payment-plans/:id`,
    route(async ({ request, params }) => {
      const plan = db.plans.find((p) => p.id === params.id)
      if (!plan) return notFound()
      const body = await readJson(request)
      if (body.title !== undefined && isBlank(body.title)) return validation({ title: 'required' })
      if (body.title !== undefined) plan.title = String(body.title).trim()
      if (body.notes !== undefined) plan.notes = String(body.notes || '').trim()
      persist()
      return ok(serializePlan(plan))
    }),
  ),

  http.delete(
    `${API}/payment-plans/:id`,
    route(
      async ({ params }) => {
        const idx = db.plans.findIndex((p) => p.id === params.id)
        if (idx === -1) return notFound()
        db.plans.splice(idx, 1)
        removeNotifications({ installmentIds: db.installments.filter((i) => i.planId === params.id).map((i) => i.id) })
        db.installments = db.installments.filter((i) => i.planId !== params.id)
        db.payments = db.payments.filter((p) => p.planId !== params.id)
        persist()
        return noContent()
      },
      { admin: true },
    ),
  ),

  http.get(
    `${API}/installments`,
    route(async ({ query, user }) => {
      const scope = query.get('scope') || 'all'
      const clientId = query.get('clientId')
      const assignedToId = resolveAssignee(query.get('assignedToId'), user)
      const from = query.get('from')
      const to = query.get('to')
      const search = (query.get('search') || '').trim().toLowerCase()

      let list = db.installments.filter((i) => {
        const client = db.clients.find((c) => c.id === i.clientId)
        if (!client || !inScope(i, scope)) return false
        if (clientId && i.clientId !== clientId) return false
        if (assignedToId && client.assignedToId !== assignedToId) return false
        if (from && i.dueDate < dayjs(from).format('YYYY-MM-DD')) return false
        if (to && i.dueDate > dayjs(to).format('YYYY-MM-DD')) return false
        if (search && !client.name.toLowerCase().includes(search)) return false
        return true
      })
      list = list.map((i) => serializeInstallment(i, { withRefs: true }))
      if (scope === 'paid') list.sort((a, b) => b.dueDate.localeCompare(a.dueDate))
      else list.sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      const totalAmount = round2(list.reduce((s, i) => s + (scope === 'paid' ? i.paidAmount : i.remainingAmount), 0))
      return paginate(list, query, { totalAmount })
    }),
  ),

  // Edit a single installment (amount / due date / note). Plan total and numbering are recalculated.
  http.patch(
    `${API}/installments/:id`,
    route(async ({ request, params }) => {
      const inst = db.installments.find((i) => i.id === params.id)
      if (!inst) return notFound()
      const body = await readJson(request)
      const errors = {}
      if (body.amount !== undefined && !(Number(body.amount) >= inst.paidAmount && Number(body.amount) > 0))
        errors.amount = 'less_than_paid'
      if (body.dueDate !== undefined && !isDate(body.dueDate)) errors.dueDate = 'invalid_date'
      if (Object.keys(errors).length) return validation(errors)
      if (body.amount !== undefined) inst.amount = round2(body.amount)
      if (body.dueDate !== undefined) inst.dueDate = dayjs(body.dueDate).format('YYYY-MM-DD')
      if (body.note !== undefined) inst.note = String(body.note || '').trim()
      syncPlan(inst.planId)
      persist()
      return ok(serializeInstallment(inst, { withRefs: true }))
    }),
  ),

  /** Add an installment to an existing plan. Body: { amount, dueDate, note } — plan total increases. */
  http.post(
    `${API}/payment-plans/:id/installments`,
    route(async ({ request, params }) => {
      const plan = db.plans.find((p) => p.id === params.id)
      if (!plan) return notFound()
      const body = await readJson(request)
      const errors = {}
      if (!(Number(body.amount) > 0)) errors.amount = 'positive'
      if (!isDate(body.dueDate)) errors.dueDate = 'invalid_date'
      if (db.installments.filter((i) => i.planId === plan.id).length >= 120) errors.amount = 'range_1_120'
      if (Object.keys(errors).length) return validation(errors)
      const inst = {
        id: uid(),
        planId: plan.id,
        clientId: plan.clientId,
        number: 0,
        isDownPayment: false,
        amount: round2(body.amount),
        dueDate: dayjs(body.dueDate).format('YYYY-MM-DD'),
        note: String(body.note || '').trim(),
        paidAmount: 0,
      }
      db.installments.push(inst)
      syncPlan(plan.id)
      persist()
      return created(serializePlan(plan))
    }),
  ),

  /** Remove an installment that has no payments (admin). Plan total decreases. */
  http.delete(
    `${API}/installments/:id`,
    route(
      async ({ params }) => {
        const inst = db.installments.find((i) => i.id === params.id)
        if (!inst) return notFound()
        if (inst.paidAmount > 0 || db.payments.some((p) => p.installmentId === inst.id)) {
          return fail(409, 'INSTALLMENT_HAS_PAYMENTS', 'Installment has recorded payments')
        }
        if (db.installments.filter((i) => i.planId === inst.planId).length <= 1) {
          return fail(409, 'PLAN_NEEDS_INSTALLMENT', 'A plan must keep at least one installment')
        }
        db.installments = db.installments.filter((i) => i.id !== inst.id)
        removeNotifications({ installmentIds: [inst.id] })
        syncPlan(inst.planId)
        persist()
        return noContent()
      },
      { admin: true },
    ),
  ),

  /** Body: { amount, paidAt (YYYY-MM-DD), method, note } — partial payments are allowed */
  http.post(
    `${API}/installments/:id/payments`,
    route(async ({ request, params, user }) => {
      const inst = db.installments.find((i) => i.id === params.id)
      if (!inst) return notFound()
      const body = await readJson(request)
      const remaining = round2(inst.amount - inst.paidAmount)
      if (remaining <= 0) return fail(409, 'INSTALLMENT_ALREADY_PAID', 'Installment is already paid')
      const errors = {}
      const amount = Number(body.amount)
      if (!(amount > 0)) errors.amount = 'positive'
      else if (round2(amount) > remaining) errors.amount = 'exceeds_remaining'
      if (!isDate(body.paidAt)) errors.paidAt = 'invalid_date'
      if (!PAYMENT_METHODS.includes(body.method)) errors.method = 'invalid'
      if (Object.keys(errors).length) return validation(errors)
      addPayment(inst, body, user)
      persist()
      return created(serializeInstallment(inst, { withRefs: true }))
    }),
  ),

  http.delete(
    `${API}/payments/:id`,
    route(
      async ({ params }) => {
        const idx = db.payments.findIndex((p) => p.id === params.id)
        if (idx === -1) return notFound()
        const [payment] = db.payments.splice(idx, 1)
        const inst = db.installments.find((i) => i.id === payment.installmentId)
        if (inst) inst.paidAmount = round2(Math.max(0, inst.paidAmount - payment.amount))
        persist()
        return noContent()
      },
      { admin: true },
    ),
  ),
]
