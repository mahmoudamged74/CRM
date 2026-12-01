import { authHandlers } from './auth'
import { usersHandlers } from './users'
import { clientsHandlers } from './clients'
import { notesHandlers } from './notes'
import { tasksHandlers } from './tasks'
import { installmentsHandlers } from './installments'
import { attachmentsHandlers } from './attachments'
import { calendarHandlers } from './calendar'
import { notificationsHandlers } from './notifications'
import { dashboardHandlers } from './dashboard'

export const handlers = [
  ...authHandlers,
  ...usersHandlers,
  ...clientsHandlers,
  ...notesHandlers,
  ...tasksHandlers,
  ...installmentsHandlers,
  ...attachmentsHandlers,
  ...calendarHandlers,
  ...notificationsHandlers,
  ...dashboardHandlers,
]
