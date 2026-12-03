/**
 * Simulates the backend notifications scheduler.
 * In the real backend this logic should run in a cron job (every 1-5 minutes)
 * and create notifications in the DB — see docs/API_CONTRACT.md → Notifications.
 */
import dayjs from 'dayjs'
import { db, persist, uid, now } from './db'
import { installmentStatus, round2 } from '@/utils/installments'

const TASK_SOON_MINUTES = 60
const INSTALLMENT_SOON_DAYS = 3

const isActiveUser = (id) => db.users.some((u) => u.id === id && u.isActive)

function push(userId, type, refId, data, link) {
  // never notify a disabled (or unknown) user — they can't sign in to read it
  if (!isActiveUser(userId)) return false
  const key = `${type}:${refId}:${userId}`
  if (db.notificationKeys.includes(key)) return false
  db.notificationKeys.push(key)
  db.notifications.unshift({ id: uid(), userId, type, data, link, isRead: false, createdAt: now() })
  return true
}

const clientName = (id) => db.clients.find((c) => c.id === id)?.name || ''
const adminIds = () => db.users.filter((u) => u.role === 'admin' && u.isActive).map((u) => u.id)

export function notifyTaskAssigned(task, byUser) {
  if (!task.assignedToId || task.assignedToId === byUser.id) return
  push(
    task.assignedToId,
    'task_assigned',
    `${task.id}:${task.assignedToId}:${task.updatedAt}`,
    { taskId: task.id, taskTitle: task.title, clientId: task.clientId, clientName: clientName(task.clientId), dueAt: task.dueAt, byName: byUser.name },
    `/clients/${task.clientId}?tab=tasks`,
  )
  persist()
}

/**
 * Remove notifications that point to deleted records, e.g.
 *   removeNotifications({ taskIds: [id] })  /  removeNotifications({ installmentIds: [...] })
 */
export function removeNotifications({ taskIds = [], installmentIds = [] }) {
  const tasks = new Set(taskIds)
  const insts = new Set(installmentIds)
  db.notifications = db.notifications.filter((n) => !tasks.has(n.data?.taskId) && !insts.has(n.data?.installmentId))
}

export function runScheduler() {
  const n = dayjs()
  let changed = false

  db.tasks
    .filter((t) => t.status === 'pending')
    .forEach((t) => {
      const due = dayjs(t.dueAt)
      const data = { taskId: t.id, taskTitle: t.title, clientId: t.clientId, clientName: clientName(t.clientId), dueAt: t.dueAt }
      const link = `/clients/${t.clientId}?tab=tasks`
      // keys include dueAt so rescheduled tasks notify again
      const ref = `${t.id}:${t.dueAt}`
      if (due.isBefore(n)) {
        changed = push(t.assignedToId, 'task_overdue', ref, data, link) || changed
      } else if (due.diff(n, 'minute') <= TASK_SOON_MINUTES) {
        changed = push(t.assignedToId, 'task_due_soon', ref, data, link) || changed
      } else if (due.isSame(n, 'day')) {
        changed = push(t.assignedToId, 'task_due_today', ref, data, link) || changed
      }
    })

  db.installments.forEach((i) => {
    const status = installmentStatus(i)
    if (status === 'paid') return
    const client = db.clients.find((c) => c.id === i.clientId)
    if (!client) return
    const due = dayjs(i.dueDate)
    const recipients = [...new Set([client.assignedToId, ...adminIds()].filter(Boolean))]
    const data = {
      installmentId: i.id,
      number: i.number,
      amount: round2(i.amount - i.paidAmount),
      dueDate: i.dueDate,
      clientId: client.id,
      clientName: client.name,
    }
    const link = `/clients/${client.id}?tab=installments`
    let type = null
    if (status === 'overdue') type = 'installment_overdue'
    else if (due.diff(n.startOf('day'), 'day') <= INSTALLMENT_SOON_DAYS) type = 'installment_due_soon'
    if (type) recipients.forEach((uidv) => (changed = push(uidv, type, `${i.id}:${i.dueDate}`, data, link) || changed))
  })

  if (changed) persist()
}
