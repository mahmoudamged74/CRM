import { http } from 'msw'
import dayjs from 'dayjs'
import { db } from '../db'
import { API, route, ok, validation, isDate, clientRef, userRef, resolveAssignee, isTaskOverdue } from '../utils'
import { installmentStatus, round2 } from '@/utils/installments'

/**
 * GET /calendar/events?from&to&assignedToId&kinds=task,installment&includeCompleted=true
 * Returns tasks and installments in one unified list for the calendar.
 */
export const calendarHandlers = [
  http.get(
    `${API}/calendar/events`,
    route(async ({ query, user }) => {
      const from = query.get('from')
      const to = query.get('to')
      if (!isDate(from) || !isDate(to)) return validation({ from: 'invalid_date', to: 'invalid_date' })
      const assignedToId = resolveAssignee(query.get('assignedToId'), user)
      const kinds = (query.get('kinds') || 'task,installment').split(',')
      const includeCompleted = query.get('includeCompleted') !== 'false'
      const start = dayjs(from)
      const end = dayjs(to)
      const events = []

      if (kinds.includes('task')) {
        db.tasks
          .filter((t) => {
            const due = dayjs(t.dueAt)
            if (due.isBefore(start) || !due.isBefore(end)) return false
            if (assignedToId && t.assignedToId !== assignedToId) return false
            if (t.status === 'cancelled') return false
            if (!includeCompleted && t.status !== 'pending') return false
            return true
          })
          .forEach((t) =>
            events.push({
              id: `task_${t.id}`,
              kind: 'task',
              refId: t.id,
              title: t.title,
              start: t.dueAt,
              allDay: false,
              type: t.type,
              status: t.status,
              isOverdue: isTaskOverdue(t),
              client: clientRef(t.clientId),
              assignedTo: userRef(t.assignedToId),
            }),
          )
      }

      if (kinds.includes('installment')) {
        db.installments
          .filter((i) => {
            const due = dayjs(i.dueDate)
            if (due.isBefore(start, 'day') || !due.isBefore(end, 'day')) return false
            const client = db.clients.find((c) => c.id === i.clientId)
            if (!client) return false
            if (assignedToId && client.assignedToId !== assignedToId) return false
            const status = installmentStatus(i)
            if (!includeCompleted && status === 'paid') return false
            return true
          })
          .forEach((i) => {
            const plan = db.plans.find((p) => p.id === i.planId)
            events.push({
              id: `installment_${i.id}`,
              kind: 'installment',
              refId: i.id,
              title: plan?.title || '',
              start: i.dueDate,
              allDay: true,
              number: i.number,
              amount: i.amount,
              remainingAmount: round2(i.amount - i.paidAmount),
              status: installmentStatus(i),
              client: clientRef(i.clientId),
              plan: plan ? { id: plan.id, title: plan.title } : null,
            })
          })
      }

      return ok(events)
    }),
  ),
]
