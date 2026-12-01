import { BrowserRouter } from 'react-router-dom'
import { ToastContainer } from 'react-toastify'
import { useTranslation } from 'react-i18next'
import { AuthProvider } from '@/context/AuthContext'
import { NotificationsProvider } from '@/context/NotificationsContext'
import AppRoutes from '@/routes/AppRoutes'

export default function App() {
  const { i18n } = useTranslation()
  return (
    <BrowserRouter>
      <AuthProvider>
        <NotificationsProvider>
          <AppRoutes />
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
