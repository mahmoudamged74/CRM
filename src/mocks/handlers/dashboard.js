import { http } from 'msw'
import dayjs from 'dayjs'
import { db } from '../db'
import { API, route, ok, serializeTask, serializeClient, serializeInstallment } from '../utils'
import { installmentStatus, round2 } from '@/utils/installments'

/**
 * GET /dashboard/summary?scope=mine|all
 * scope=mine → tasks assigned to me and installments of clients assigned to me.
 */
export const dashboardHandlers = [
  http.get(
    `${API}/dashboard/summary`,
    route(async ({ query, user }) => {
      const scope = query.get('scope') === 'all' ? 'all' : 'mine'
      const today = dayjs()
      const weekEnd = today.add(7, 'day').format('YYYY-MM-DD')
      const todayStr = today.format('YYYY-MM-DD')
      const myClientIds = new Set(db.clients.filter((c) => c.assignedToId === user.id).map((c) => c.id))

      const tasks = db.tasks.filter((t) => t.status === 'pending' && (scope === 'all' || t.assignedToId === user.id))
      const todayTasks = tasks.filter((t) => dayjs(t.dueAt).isSame(today, 'day'))
      const overdueTasks = tasks.filter((t) => dayjs(t.dueAt).isBefore(today, 'day'))

      const insts = db.installments
        .filter((i) => scope === 'all' || myClientIds.has(i.clientId))
        .map((i) => ({ ...i, status: installmentStatus(i) }))
      const upcoming = insts.filter((i) => i.status !== 'paid' && i.status !== 'overdue' && i.dueDate >= todayStr && i.dueDate <= weekEnd)
      const overdue = insts.filter((i) => i.status === 'overdue')
      const sumRemaining = (list) => round2(list.reduce((s, i) => s + (i.amount - i.paidAmount), 0))

      const byDue = (a, b) => a.dueAt.localeCompare(b.dueAt)
      const byDate = (a, b) => a.dueDate.localeCompare(b.dueDate)

      return ok({
        scope,
        counts: {
          clients: db.clients.length,
          myClients: myClientIds.size,
          leads: db.clients.filter((c) => c.status === 'lead').length,
          todayTasks: todayTasks.length,
          overdueTasks: overdueTasks.length,
          upcomingInstallments: upcoming.length,
          overdueInstallments: overdue.length,
        },
        amounts: {
          upcomingInstallments: sumRemaining(upcoming),
          overdueInstallments: sumRemaining(overdue),
        },
        todayTasks: todayTasks.sort(byDue).slice(0, 8).map(serializeTask),
        overdueTasks: overdueTasks.sort(byDue).slice(0, 8).map(serializeTask),
        upcomingInstallments: [...overdue.sort(byDate), ...upcoming.sort(byDate)]
          .slice(0, 8)
          .map((i) => serializeInstallment(db.installments.find((x) => x.id === i.id), { withRefs: true })),
        recentClients: [...db.clients]
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          .slice(0, 5)
          .map(serializeClient),
      })
    }),
  ),
]
