import { lazyPage } from './lazyPage'

// Each page is its own chunk. lazyPage() recovers from chunks removed by a new deploy.
export const LoginPage = lazyPage(() => import('@/pages/auth/LoginPage'))
export const DashboardPage = lazyPage(() => import('@/pages/dashboard/DashboardPage'))
export const ClientsPage = lazyPage(() => import('@/pages/clients/ClientsPage'))
export const ClientFormPage = lazyPage(() => import('@/pages/clients/ClientFormPage'))
export const ClientDetailsPage = lazyPage(() => import('@/pages/clients/ClientDetailsPage'))
export const CalendarPage = lazyPage(() => import('@/pages/calendar/CalendarPage'))
export const TasksPage = lazyPage(() => import('@/pages/tasks/TasksPage'))
export const InstallmentsPage = lazyPage(() => import('@/pages/installments/InstallmentsPage'))
export const NotificationsPage = lazyPage(() => import('@/pages/notifications/NotificationsPage'))
export const UsersPage = lazyPage(() => import('@/pages/users/UsersPage'))
export const ProfilePage = lazyPage(() => import('@/pages/profile/ProfilePage'))
export const NotFoundPage = lazyPage(() => import('@/pages/NotFoundPage'))

/** Pages of the signed-in area — preloaded in the background after login (see AppLayout). */
export const APP_PAGES = [
  DashboardPage,
  ClientsPage,
  ClientFormPage,
  ClientDetailsPage,
  CalendarPage,
  TasksPage,
  InstallmentsPage,
  NotificationsPage,
  UsersPage,
  ProfilePage,
  NotFoundPage,
]
