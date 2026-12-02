import { BrowserRouter } from 'react-router-dom'
import { ToastContainer } from 'react-toastify'
import { useTranslation } from 'react-i18next'
import { AuthProvider } from '@/context/AuthContext'
import { NotificationsProvider } from '@/context/NotificationsContext'
import AppRoutes from '@/routes/AppRoutes'
import ErrorBoundary from '@/components/common/ErrorBoundary'

export default function App() {
  const { i18n } = useTranslation()
  return (
    <BrowserRouter>
      <AuthProvider>
        <NotificationsProvider>
          {/* last line of defense: any uncaught render error shows a recovery screen, never a blank page */}
          <ErrorBoundary fullPage>
            <AppRoutes />
          </ErrorBoundary>
          <ToastContainer
            position={i18n.language === 'ar' ? 'bottom-left' : 'bottom-right'}
            rtl={i18n.language === 'ar'}
            autoClose={4000}
            newestOnTop
            theme="light"
          />
        </NotificationsProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
