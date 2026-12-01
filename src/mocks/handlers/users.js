import { http } from 'msw'
import { db, persist, uid, now } from '../db'
import {
  API, route, ok, created, fail, readJson, validation, notFound, serializeUser,
  required, isEmail, paginate,
} from '../utils'

function validateUser(body, { partial = false, currentId = null } = {}) {
  const errors = partial ? {} : required(body, ['name', 'email', 'role', 'password'])
  if (body.email !== undefined) {
    if (!isEmail(body.email)) errors.email = 'invalid_email'
    else if (db.users.some((u) => u.id !== currentId && u.email.toLowerCase() === body.email.toLowerCase()))
      errors.email = 'email_taken'
  }
  if (body.role !== undefined && !['admin', 'employee'].includes(body.role)) errors.role = 'invalid'
  if (!partial && body.password && String(body.password).length < 8) errors.password = 'min_8'
  return errors
}

export const usersHandlers = [
  // Minimal list of active users — available to every logged-in user (assignment dropdowns)
  http.get(
    `${API}/users/lookup`,
    route(async () =>
      ok(db.users.filter((u) => u.isActive).map((u) => ({ id: u.id, name: u.name, role: u.role }))),
    ),
  ),

  http.get(
    `${API}/users`,
    route(
      async ({ query }) => {
        const search = (query.get('search') || '').trim().toLowerCase()
        const role = query.get('role')
        const isActive = query.get('isActive')
        let list = db.users.filter(
          (u) =>
            (!search || u.name.toLowerCase().includes(search) || u.email.toLowerCase().includes(search)) &&
            (!role || u.role === role) &&
            (isActive === null || isActive === '' || String(u.isActive) === isActive),
        )
        list = list.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(serializeUser)
        return paginate(list, query)
      },
      { admin: true },
    ),
  ),

  http.post(
    `${API}/users`,
    route(
      async ({ request }) => {
        const body = await readJson(request)
        const errors = validateUser(body)
        if (Object.keys(errors).length) return validation(errors)
        const user = {
          id: uid(),
          name: body.name.trim(),
          email: body.email.trim().toLowerCase(),
          phone: (body.phone || '').trim(),
          role: body.role,
          isActive: true,
          password: body.password,
          lastLoginAt: null,
          createdAt: now(),
        }
        db.users.push(user)
        persist()
        return created(serializeUser(user))
      },
      { admin: true },
    ),
  ),

  http.patch(
    `${API}/users/:id`,
    route(
      async ({ request, params, user: me }) => {
        const user = db.users.find((u) => u.id === params.id)
        if (!user) return notFound()
        const body = await readJson(request)
        const errors = validateUser(body, { partial: true, currentId: user.id })
        if (user.id === me.id && body.role && body.role !== 'admin') errors.role = 'cannot_change_own_role'
        if (Object.keys(errors).length) return validation(errors)
        ;['name', 'phone', 'role'].forEach((k) => body[k] !== undefined && (user[k] = String(body[k]).trim()))
        if (body.email !== undefined) user.email = body.email.trim().toLowerCase()
        persist()
        return ok(serializeUser(user))
      },
      { admin: true },
    ),
  ),

  http.patch(
    `${API}/users/:id/status`,
    route(
      async ({ request, params, user: me }) => {
        const user = db.users.find((u) => u.id === params.id)
        if (!user) return notFound()
        if (user.id === me.id) return fail(409, 'CANNOT_DISABLE_SELF', 'You cannot disable your own account')
        const body = await readJson(request)
        user.isActive = Boolean(body.isActive)
        if (!user.isActive) {
          Object.keys(db.sessions).forEach((t) => db.sessions[t] === user.id && delete db.sessions[t])
        }
        persist()
        return ok(serializeUser(user))
      },
      { admin: true },
    ),
  ),

  http.post(
    `${API}/users/:id/reset-password`,
    route(
      async ({ request, params }) => {
        const user = db.users.find((u) => u.id === params.id)
        if (!user) return notFound()
        const body = await readJson(request)
        if (!body.password || String(body.password).length < 8) return validation({ password: 'min_8' })
        user.password = body.password
        persist()
        return ok({ success: true })
      },
      { admin: true },
    ),
  ),
]
