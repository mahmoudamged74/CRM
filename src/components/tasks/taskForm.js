import dayjs from 'dayjs'
import { fromDateTimeInput, toDateTimeInput } from '@/utils/format'
import { requiredErrors } from '@/utils/forms'

/** Default values for a new follow-up (tomorrow 10:00, assigned to me) */
export function emptyTask(userId, over = {}) {
  return {
    title: '',
    type: 'call',
    dueAt: toDateTimeInput(dayjs().add(1, 'day').hour(10).minute(0).toISOString()),
    assignedToId: userId,
    description: '',
    ...over,
  }
}

export function taskToForm(task) {
  return {
    title: task.title,
    type: task.type,
    dueAt: toDateTimeInput(task.dueAt),
    assignedToId: task.assignedTo?.id,
    description: task.description || '',
  }
}

export function validateTaskForm(values, prefix = '') {
  const errors = requiredErrors(values, ['title', 'dueAt'])
  return Object.fromEntries(Object.entries(errors).map(([k, v]) => [`${prefix}${k}`, v]))
}

export function taskFormToPayload(values) {
  return { ...values, title: values.title.trim(), dueAt: fromDateTimeInput(values.dueAt) }
}
