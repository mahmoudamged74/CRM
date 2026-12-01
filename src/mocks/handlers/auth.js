import { http } from 'msw'
import { db, persist, uid, now } from '../db'
import { API, route, ok, fail, readJson, validation, serializeUser, required, isBlank } from '../utils'

export const authHandlers = [
  http.post(
    `${API}/auth/login`,
    route(
      async ({ request }) => {
        const body = await readJson(request)
        const errors = required(body, ['email', 'password'])
        if (Object.keys(errors).length) return validation(errors)
        const user = db.users.find((u) => u.email.toLowerCase() === String(body.email).trim().toLowerCase())
        if (!user || user.password !== body.password) {
          return fail(401, 'INVALID_CREDENTIALS', 'Invalid email or password')
        }
        if (!user.isActive) return fail(403, 'ACCOUNT_DISABLED', 'This account has been disabled')
        const token = `mock.${uid()}`
        db.sessions[token] = user.id
        user.lastLoginAt = now()
        persist()
        return ok({ token, user: serializeUser(user) })
      },
      { auth: false },
    ),
  ),

  http.post(
    `${API}/auth/logout`,
    route(async ({ request }) => {
      const token = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '')
      delete db.sessions[token]
      persist()
      return ok({ success: true })
    }),
  ),

  http.get(`${API}/auth/me`, route(async ({ user }) => ok(serializeUser(user)))),

  http.patch(
    `${API}/auth/me`,
    route(async ({ request, user }) => {
      const body = await readJson(request)
      if (isBlank(body.name)) return validation({ name: 'required' })
      user.name = String(body.name).trim()
      if (body.phone !== undefined) user.phone = String(body.phone || '').trim()
      persist()
      return ok(serializeUser(user))
    }),
  ),

  http.post(
    `${API}/auth/change-password`,
    route(async ({ request, user }) => {
      const body = await readJson(request)
      const errors = required(body, ['currentPassword', 'newPassword'])
      if (Object.keys(errors).length) return validation(errors)
      if (body.currentPassword !== user.password) return validation({ currentPassword: 'incorrect' })
      if (String(body.newPassword).length < 8) return validation({ newPassword: 'min_8' })
      user.password = body.newPassword
      persist()
      return ok({ success: true })
    }),
  ),
]
