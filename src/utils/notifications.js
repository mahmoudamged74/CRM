import { formatDate, formatMoney, formatTime } from './format'

export const NOTIFICATION_ICON = {
  task_assigned: { icon: 'person-check', variant: 'primary' },
  task_due_today: { icon: 'calendar-event', variant: 'info' },
  task_due_soon: { icon: 'alarm', variant: 'warning' },
  task_overdue: { icon: 'exclamation-circle', variant: 'danger' },
  installment_due_soon: { icon: 'cash-coin', variant: 'warning' },
  installment_overdue: { icon: 'cash-stack', variant: 'danger' },
}

/** Builds the translated message of a notification from its `type` + `data` */
export function notificationText(t, n) {
  const d = n.data || {}
  return t(`notifications.types.${n.type}`, {
    client: d.clientName,
    task: d.taskTitle,
    time: d.dueAt ? formatTime(d.dueAt) : '',
    date: d.dueDate ? formatDate(d.dueDate) : d.dueAt ? formatDate(d.dueAt) : '',
    amount: d.amount !== undefined ? formatMoney(d.amount) : '',
    number: d.number,
    by: d.byName,
    defaultValue: n.type,
  })
}
