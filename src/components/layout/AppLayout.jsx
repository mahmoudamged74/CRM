import { Suspense, useCallback, useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import Loader from '@/components/common/Loader'
import ErrorBoundary from '@/components/common/ErrorBoundary'
import { APP_PAGES } from '@/routes/pages'
import { tasksApi } from '@/api'
import { STORAGE_KEYS } from '@/utils/constants'

const DESKTOP = '(min-width: 992px)'

export default function AppLayout() {
  const [showSidebar, setShowSidebar] = useState(false) // mobile offcanvas
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(STORAGE_KEYS.sidebarCollapsed) === '1') // desktop
  const [taskCounts, setTaskCounts] = useState(null)
  const location = useLocation()

  // Close the mobile sidebar and refresh badge counts on navigation
  useEffect(() => {
    setShowSidebar(false)
    tasksApi
      .counts({ assignedToId: 'me' })
      .then((res) => setTaskCounts(res.data))
      .catch(() => {})
  }, [location.pathname])

  // Preload every page chunk in the background once signed in: navigation becomes instant
  // and the open tab keeps working even if a new version is deployed meanwhile.
  useEffect(() => {
    const preload = () => APP_PAGES.forEach((page) => page.preload())
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(preload, { timeout: 3000 })
      return () => window.cancelIdleCallback(id)
    }
    const timer = setTimeout(preload, 1500)
    return () => clearTimeout(timer)
  }, [])

  const toggleSidebar = useCallback(() => {
    if (window.matchMedia(DESKTOP).matches) {
      setCollapsed((c) => {
        localStorage.setItem(STORAGE_KEYS.sidebarCollapsed, c ? '0' : '1')
        return !c
      })
    } else {
      setShowSidebar(true)
    }
  }, [])

  return (
    <div className={`app-shell ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <Sidebar
        show={showSidebar}
        onHide={() => setShowSidebar(false)}
        collapsed={collapsed}
        onToggleCollapse={toggleSidebar}
        taskCounts={taskCounts}
      />
      <div className="app-main">
        <Topbar onToggleSidebar={toggleSidebar} collapsed={collapsed} />
        <main className="app-content">
          <ErrorBoundary resetKey={location.pathname}>
            <Suspense fallback={<Loader className="py-5 my-5" />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>
    </div>
  )
}
