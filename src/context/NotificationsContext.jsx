import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'react-toastify'
import { useTranslation } from 'react-i18next'
import { notificationsApi } from '@/api'
import { NOTIFICATIONS_POLL_MS } from '@/utils/constants'
import { notificationText } from '@/utils/notifications'
import { useAuth } from './AuthContext'

const NotificationsContext = createContext(null)

/**
 * Polls the notifications endpoint and shows a toast for every new unread notification.
 */
export function NotificationsProvider({ children }) {
  const { user } = useAuth()
  const { t } = useTranslation()
  const [items, setItems] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const seen = useRef(null)

  const refresh = useCallback(async () => {
    try {
      const res = await notificationsApi.list({ pageSize: 15 })
      setItems(res.data)
      setUnreadCount(res.meta.unreadCount)
      const unread = res.data.filter((n) => !n.isRead)
      if (seen.current) {
        unread
          .filter((n) => !seen.current.has(n.id))
          .slice(0, 3)
          .forEach((n) => toast.info(notificationText(t, n), { icon: () => <i className="bi bi-bell-fill text-primary" /> }))
      }
      seen.current = new Set(res.data.map((n) => n.id))
    } catch {
      /* ignore polling errors */
    }
  }, [t])

  useEffect(() => {
    if (!user) {
      seen.current = null
      setItems([])
      setUnreadCount(0)
      return undefined
    }
    refresh()
    const timer = setInterval(refresh, NOTIFICATIONS_POLL_MS)
    return () => clearInterval(timer)
  }, [user, refresh])

  const markRead = useCallback(async (id) => {
    await notificationsApi.markRead(id)
    setItems((list) => list.map((n) => (n.id === id ? { ...n, isRead: true } : n)))
    setUnreadCount((c) => Math.max(0, c - 1))
  }, [])

  const markAllRead = useCallback(async () => {
    await notificationsApi.markAllRead()
    setItems((list) => list.map((n) => ({ ...n, isRead: true })))
    setUnreadCount(0)
  }, [])

  const value = useMemo(
    () => ({ items, unreadCount, refresh, markRead, markAllRead }),
    [items, unreadCount, refresh, markRead, markAllRead],
  )
  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useNotifications = () => useContext(NotificationsContext)
