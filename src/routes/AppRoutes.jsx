import { Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { ProtectedRoute, AdminRoute, GuestRoute } from './guards'
import {
  LoginPage, DashboardPage, ClientsPage, ClientFormPage, ClientDetailsPage, CalendarPage,
  TasksPage, InstallmentsPage, NotificationsPage, UsersPage, ProfilePage, NotFoundPage,
} from './pages'
import AppLayout from '@/components/layout/AppLayout'
import FullPageLoader from '@/components/common/FullPageLoader'

export default function AppRoutes() {
  return (
    <Suspense fallback={<FullPageLoader />}>
      <Routes>
        <Route element={<GuestRoute />}>
          <Route path="/login" element={<LoginPage />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/clients" element={<ClientsPage />} />
            <Route path="/clients/new" element={<ClientFormPage />} />
            <Route path="/clients/:id" element={<ClientDetailsPage />} />
            <Route path="/clients/:id/edit" element={<ClientFormPage />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/follow-ups" element={<TasksPage />} />
            <Route path="/installments" element={<InstallmentsPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route element={<AdminRoute />}>
              <Route path="/users" element={<UsersPage />} />
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  )
}
