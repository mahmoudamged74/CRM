/**
 * All backend endpoints used by the frontend.
 * Every endpoint here is documented in docs/API_CONTRACT.md
 * and implemented (fake) in src/mocks/handlers.
 */
import http, { unwrap } from './client'

// ---------- Auth ----------
export const authApi = {
  login: (payload) => unwrap(http.post('/auth/login', payload)),
  logout: () => unwrap(http.post('/auth/logout')),
  me: () => unwrap(http.get('/auth/me')),
  updateProfile: (payload) => unwrap(http.patch('/auth/me', payload)),
  changePassword: (payload) => unwrap(http.post('/auth/change-password', payload)),
}

// ---------- Users (admin) ----------
export const usersApi = {
  list: (params) => unwrap(http.get('/users', { params })),
  lookup: () => unwrap(http.get('/users/lookup')),
  create: (payload) => unwrap(http.post('/users', payload)),
  update: (id, payload) => unwrap(http.patch(`/users/${id}`, payload)),
  setStatus: (id, isActive) => unwrap(http.patch(`/users/${id}/status`, { isActive })),
  resetPassword: (id, password) => unwrap(http.post(`/users/${id}/reset-password`, { password })),
}

// ---------- Clients ----------
export const clientsApi = {
  list: (params) => unwrap(http.get('/clients', { params })),
  get: (id) => unwrap(http.get(`/clients/${id}`)),
  create: (payload) => unwrap(http.post('/clients', payload)),
  update: (id, payload) => unwrap(http.patch(`/clients/${id}`, payload)),
  remove: (id) => unwrap(http.delete(`/clients/${id}`)),
  tags: () => unwrap(http.get('/clients/tags')),
}

// ---------- Notes (interactions) ----------
export const notesApi = {
  list: (clientId) => unwrap(http.get(`/clients/${clientId}/notes`)),
  create: (clientId, payload) => unwrap(http.post(`/clients/${clientId}/notes`, payload)),
  update: (id, payload) => unwrap(http.patch(`/notes/${id}`, payload)),
  remove: (id) => unwrap(http.delete(`/notes/${id}`)),
}

// ---------- Tasks (follow-ups / reminders) ----------
export const tasksApi = {
  list: (params) => unwrap(http.get('/tasks', { params })),
  counts: (params) => unwrap(http.get('/tasks/counts', { params })),
  get: (id) => unwrap(http.get(`/tasks/${id}`)),
  create: (payload) => unwrap(http.post('/tasks', payload)),
  update: (id, payload) => unwrap(http.patch(`/tasks/${id}`, payload)),
  complete: (id, payload) => unwrap(http.post(`/tasks/${id}/complete`, payload)),
  cancel: (id) => unwrap(http.post(`/tasks/${id}/cancel`)),
  remove: (id) => unwrap(http.delete(`/tasks/${id}`)),
}

// ---------- Payment plans & installments ----------
export const plansApi = {
  listByClient: (clientId) => unwrap(http.get(`/clients/${clientId}/payment-plans`)),
  create: (clientId, payload) => unwrap(http.post(`/clients/${clientId}/payment-plans`, payload)),
  update: (id, payload) => unwrap(http.patch(`/payment-plans/${id}`, payload)),
  remove: (id) => unwrap(http.delete(`/payment-plans/${id}`)),
  addInstallment: (id, payload) => unwrap(http.post(`/payment-plans/${id}/installments`, payload)),
}

export const installmentsApi = {
  list: (params) => unwrap(http.get('/installments', { params })),
  update: (id, payload) => unwrap(http.patch(`/installments/${id}`, payload)),
  remove: (id) => unwrap(http.delete(`/installments/${id}`)),
  pay: (id, payload) => unwrap(http.post(`/installments/${id}/payments`, payload)),
  removePayment: (paymentId) => unwrap(http.delete(`/payments/${paymentId}`)),
}

// ---------- Attachments ----------
export const attachmentsApi = {
  list: (clientId) => unwrap(http.get(`/clients/${clientId}/attachments`)),
  upload: (clientId, file, description, onProgress) => {
    const form = new FormData()
    form.append('file', file)
    if (description) form.append('description', description)
    return unwrap(
      http.post(`/clients/${clientId}/attachments`, form, {
        onUploadProgress: (e) => onProgress?.(e.total ? Math.round((e.loaded / e.total) * 100) : 0),
      }),
    )
  },
  download: (id) => http.get(`/attachments/${id}/download`, { responseType: 'blob' }).then((r) => r.data),
  remove: (id) => unwrap(http.delete(`/attachments/${id}`)),
}

// ---------- Calendar ----------
export const calendarApi = {
  events: (params) => unwrap(http.get('/calendar/events', { params })),
}

// ---------- Notifications ----------
export const notificationsApi = {
  list: (params) => unwrap(http.get('/notifications', { params })),
  unreadCount: () => unwrap(http.get('/notifications/unread-count')),
  markRead: (id) => unwrap(http.patch(`/notifications/${id}/read`)),
  markAllRead: () => unwrap(http.post('/notifications/read-all')),
}

// ---------- Dashboard ----------
export const dashboardApi = {
  summary: (params) => unwrap(http.get('/dashboard/summary', { params })),
}
