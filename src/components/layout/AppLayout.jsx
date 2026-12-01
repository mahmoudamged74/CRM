import { Suspense, useCallback, useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import Loader from '@/components/common/Loader'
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
          <Suspense fallback={<Loader />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  )
}
