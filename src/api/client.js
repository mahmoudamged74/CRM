import axios from 'axios'
import i18n from '@/i18n'
import { STORAGE_KEYS } from '@/utils/constants'

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api'

const http = axios.create({
  baseURL: API_BASE_URL,
  headers: { Accept: 'application/json' },
})

http.interceptors.request.use((config) => {
  const token = localStorage.getItem(STORAGE_KEYS.token)
  if (token) config.headers.Authorization = `Bearer ${token}`
  config.headers['Accept-Language'] = i18n.language || 'ar'
  return config
})

http.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const isLogin = error.config?.url?.includes('/auth/login')
    if (status === 401 && !isLogin) {
      localStorage.removeItem(STORAGE_KEYS.token)
      window.dispatchEvent(new Event('auth:logout'))
    }
    return Promise.reject(error)
  },
)

/** Unwraps `{ data }` envelope responses */
export const unwrap = (promise) => promise.then((res) => res.data)

/** Human readable error message from an API error */
export function getErrorMessage(error) {
  if (error?.isAxiosError && !error.response) return i18n.t('errors.network')
  const code = error?.response?.data?.code
  if (code && i18n.exists(`errors.${code}`)) return i18n.t(`errors.${code}`)
  return error?.response?.data?.message || i18n.t('errors.generic')
}

/** Field errors `{ field: message }` from a 422 response */
export function getFieldErrors(error) {
  return error?.response?.data?.errors || {}
}

export default http
