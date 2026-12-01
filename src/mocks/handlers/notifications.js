import { http } from 'msw'
import { db, persist } from '../db'
import { API, route, ok, notFound, paginate } from '../utils'
import { runScheduler } from '../notifier'

const mine = (user) => db.notifications.filter((n) => n.userId === user.id)

export const notificationsHandlers = [
  http.get(
    `${API}/notifications/unread-count`,
    route(async ({ user }) => {
      runScheduler()
      return ok({ count: mine(user).filter((n) => !n.isRead).length })
    }),
  ),

  http.get(
    `${API}/notifications`,
    route(async ({ query, user }) => {
      runScheduler()
      const unreadOnly = query.get('unreadOnly') === 'true'
      const list = mine(user)
        .filter((n) => !unreadOnly || !n.isRead)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      return paginate(list, query, { unreadCount: mine(user).filter((n) => !n.isRead).length })
    }),
  ),

  http.patch(
    `${API}/notifications/:id/read`,
    route(async ({ params, user }) => {
      const n = db.notifications.find((x) => x.id === params.id && x.userId === user.id)
      if (!n) return notFound()
      n.isRead = true
      persist()
      return ok(n)
    }),
  ),

  http.post(
    `${API}/notifications/read-all`,
    route(async ({ user }) => {
      mine(user).forEach((n) => (n.isRead = true))
      persist()
      return ok({ success: true })
    }),
  ),
]
