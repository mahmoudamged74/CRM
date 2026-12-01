# وصل | Wasl CRM

A CRM for managing clients (individuals and companies), interaction notes, follow-ups with reminders,
a calendar, simple installment plans and attachments. Arabic (RTL, default) and English.

**Stack:** React 19 + Vite + JavaScript · React-Bootstrap 5 (LTR/RTL) · React Router · i18next ·
FullCalendar · Axios · MSW (fake API)

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build
```

Demo accounts (fake API only):

| Role | Email | Password |
|---|---|---|
| Admin | admin@wasl.app | Admin@123 |
| Employee | sara@wasl.app | Employee@123 |

To reset the fake data, run `__waslResetMock()` in the browser console.

## Fake API → real backend

The frontend calls `/api/...` through axios. While `VITE_USE_MOCK_API=true`, a custom axios adapter
(`src/mocks/adapter.js`) answers every request in-process using [MSW](https://mswjs.io) request handlers
(`src/mocks/handlers`). The data is saved in `localStorage` and files in IndexedDB.
No service worker is used, so the fake API also works on a phone over `http://<pc-ip>:5173` and inside mobile simulators or iframes.

`npm run dev` reads `.env.development`, which turns the fake API on.
When the backend is ready, copy `.env.example` to `.env.production` (or `.env.local` for local development) and set:

```env
VITE_API_BASE_URL=https://api.example.com/api
VITE_USE_MOCK_API=false
```

`.env.production` is committed with `VITE_USE_MOCK_API=true`, so the deployed site runs as a demo on the fake API.
When the backend is live, change it, or set the same variables under **Environment Variables** in Vercel (those take precedence).

## Deploy (Vercel)

1. On Vercel, import the GitHub repo. The framework is detected as **Vite**.
2. Leave the defaults: the build command is `npm run build` and the output folder is `dist`.
3. `vercel.json` sends every route to `index.html`, so refreshing a page like `/clients/123` works.

The full contract for the backend team: **[docs/API_CONTRACT.md](docs/API_CONTRACT.md)**.

## Project structure

```
src/
├── api/                 # axios client + all endpoints (api/index.js)
├── mocks/               # fake API (MSW): db, seed data, handlers, notifications scheduler
├── i18n/                # i18next setup + locales/ar.json, locales/en.json
├── context/             # AuthContext, NotificationsContext (polling + toasts)
├── routes/              # AppRoutes + guards (Protected / Admin / Guest)
├── hooks/               # useApi, useDebounce, useUsersLookup
├── utils/               # constants, formatting, installments schedule, validators
├── styles/app.css       # theme on top of Bootstrap
├── components/
│   ├── layout/          # AppLayout, Sidebar, Topbar, NotificationBell, LanguageSwitcher
│   ├── common/          # Logo, PageHeader, badges, modals, pagination, selects...
│   ├── clients/         # ClientForm, ContactsEditor, ClientHeader, ClientOverview
│   ├── notes/           # NoteForm (+ follow-up), NotesTimeline
│   ├── tasks/           # TaskList, TaskFormModal, CompleteTaskModal, TaskFields
│   ├── installments/    # PaymentPlanFormModal, PaymentPlanCard, PaymentModal, EditInstallmentModal
│   ├── attachments/     # AttachmentsPanel
│   └── users/           # UserFormModal, ResetPasswordModal, PasswordField
└── pages/
    ├── auth/            # LoginPage
    ├── dashboard/       # DashboardPage
    ├── clients/         # ClientsPage, ClientDetailsPage, ClientFormPage
    ├── tasks/           # TasksPage (follow-ups)
    ├── calendar/        # CalendarPage
    ├── installments/    # InstallmentsPage
    ├── notifications/   # NotificationsPage
    ├── users/           # UsersPage (admin)
    └── profile/         # ProfilePage
```

## Main features

- **Users:** no public sign-up. The admin creates employee accounts (email + generated password), edits them, disables them and resets their passwords.
- **Permissions:** employees can see all clients and can add or edit anything. Anything that deletes data is admin only.
- **Clients:** individual or company (with contact persons), status, source, tags, assigned employee, search and filters.
- **Interaction timeline:** call, meeting, WhatsApp, email or visit, with a "schedule next follow-up" option on the same form.
- **Follow-ups:** Today, Overdue, Upcoming and Completed. Completing a follow-up logs its result in the timeline and lets you schedule the next one.
- **Calendar:** month, week, day and list views. Follow-ups and installments are color-coded. Click a day to add a follow-up, and drag a follow-up to reschedule it.
- **Installments:** a plan with a down payment and N installments (monthly, quarterly, semiannual or annual), a schedule preview, full or partial payments, and total, paid and remaining amounts.
- **Attachments:** PDF, images, Word and Excel, up to 10 MB.
- **Saudi locale:** amounts in SAR are shown with the official Saudi Riyal sign (U+20C1), using the font [@emran-alhaddad/saudi-riyal-font](https://github.com/emran-alhaddad/Saudi-Riyal-Font) (OFL-1.1). WhatsApp links add +966 to local numbers, and the calendar week starts on Sunday.
- **In-app notifications:** a bell, a notifications page and toasts for due, overdue and assigned follow-ups and for upcoming and overdue installments.
