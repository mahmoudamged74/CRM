# Wasl CRM — API Contract (v1)

This document describes every endpoint the frontend calls. The frontend currently runs against a
**fake API (MSW)** that implements this contract exactly — see `src/mocks/handlers/*`, which is the
executable reference for edge cases. When the real backend is ready, set `VITE_USE_MOCK_API=false`
and `VITE_API_BASE_URL=https://your-api/api` and nothing else in the frontend changes.

---

## 1. Conventions

| Item | Rule |
|---|---|
| Base URL | `/api` (configurable) |
| Format | JSON (`Content-Type: application/json`), except file upload (`multipart/form-data`) |
| Auth | `Authorization: Bearer <token>` on every endpoint except `POST /auth/login` |
| Language | `Accept-Language: ar \| en` is sent on every request (optional to use) |
| IDs | strings (UUID recommended) |
| Date-time | ISO 8601 in UTC, e.g. `2026-12-03T08:00:00.000Z` (fields ending with `At`) |
| Date only | `YYYY-MM-DD` (fields `dueDate`, `startDate`, `firstDueDate`, `paidAt`) |
| Money | number with max 2 decimals. Currency is `SAR` (Saudi Riyal) |
| Phones | stored as entered (e.g. `0501234567`). The frontend builds WhatsApp links with the Saudi code `966` |
| Field names | camelCase |

### Success envelope

```json
{ "data": { ... } }
```

Lists that are paginated:

```json
{
  "data": [ ... ],
  "meta": { "page": 1, "pageSize": 20, "total": 57, "totalPages": 3 }
}
```

Pagination query: `page` (1-based, default 1), `pageSize` (default 20, max 100).
`DELETE` returns **204 No Content**.

### Error envelope

```json
{
  "message": "The given data was invalid",
  "code": "VALIDATION_ERROR",
  "errors": { "email": "email_taken", "followUp.dueAt": "invalid_date" }
}
```

| HTTP | code | When |
|---|---|---|
| 401 | `UNAUTHENTICATED` | missing/invalid/expired token, or user disabled → frontend logs the user out |
| 401 | `INVALID_CREDENTIALS` | wrong email/password on login |
| 403 | `ACCOUNT_DISABLED` | login with a disabled account |
| 403 | `FORBIDDEN` | employee calling an admin-only endpoint |
| 404 | `NOT_FOUND` | resource doesn't exist |
| 409 | `TASK_NOT_PENDING`, `INSTALLMENT_ALREADY_PAID`, `CANNOT_DISABLE_SELF` | state conflicts |
| 413 | `FILE_TOO_LARGE` | upload > 10 MB |
| 422 | `VALIDATION_ERROR` | invalid body — `errors` is `{ field: errorCode }` |
| 500 | `SERVER_ERROR` | anything else |

**Field error codes** (the frontend translates them, please use these exact strings):
`required`, `invalid`, `invalid_email`, `email_taken`, `min_8`, `invalid_date`, `positive`,
`exceeds_remaining`, `less_than_paid`, `range_1_120`, `incorrect`, `contact_name_required`,
`unsupported_type`, `cannot_change_own_role`.
Nested fields use dot notation: `followUp.title`, `nextFollowUp.dueAt`.

---

## 2. Roles & permissions

There is **no public sign-up**. Only an admin creates accounts.

| Action | admin | employee |
|---|:-:|:-:|
| See / search all clients | ✅ | ✅ |
| Create / edit clients, notes, follow-ups, payment plans, payments, attachments | ✅ | ✅ |
| Complete / cancel / reschedule follow-ups | ✅ | ✅ |
| **Any DELETE** (client, note, task, plan, payment, attachment) | ✅ | ❌ 403 |
| Manage users (`/users*` except `/users/lookup`) | ✅ | ❌ 403 |

An admin cannot disable their own account or remove their own admin role.

---

## 3. Data models (response shapes)

`UserRef` = `{ "id": "…", "name": "…" }` — `ClientRef` = `{ "id", "name", "type", "phone" }`

### User
```json
{
  "id": "u1", "name": "سارة علي", "email": "sara@wasl.app", "phone": "01000000002",
  "role": "employee", "isActive": true,
  "lastLoginAt": "2026-12-01T09:00:00.000Z", "createdAt": "2026-10-01T09:00:00.000Z"
}
```
`role`: `admin | employee`. Never return the password.

### Client
```json
{
  "id": "c1",
  "type": "individual",
  "name": "أحمد محمود السيد",
  "phone": "01012345678",
  "secondaryPhone": "",
  "email": "ahmed@example.com",
  "city": "القاهرة",
  "address": "مدينة نصر",
  "nationalId": "",            // individual only
  "jobTitle": "",              // individual only
  "industry": "",              // company only
  "commercialRegister": "",    // company only
  "taxNumber": "",             // company only
  "website": "",               // company only
  "contacts": [                // company only
    { "id": "ct1", "name": "منى فؤاد", "position": "مدير الحسابات", "phone": "011…", "email": "" }
  ],
  "status": "active",
  "source": "referral",
  "tags": ["VIP"],
  "description": "",
  "assignedTo": { "id": "u2", "name": "سارة علي" },
  "createdBy":  { "id": "u1", "name": "مدير النظام" },
  "nextFollowUp": { "id": "t1", "title": "…", "type": "call", "dueAt": "…", "isOverdue": false },
  "createdAt": "…", "updatedAt": "…"
}
```
- `type`: `individual | company`
- `status`: `lead | active | inactive | closed`
- `source`: `referral | social_media | website | call | walk_in | other`
- `nextFollowUp` (computed): the earliest **pending** task of the client, or `null`.
- `GET /clients/:id` additionally returns `stats`:
  ```json
  "stats": { "notesCount": 3, "pendingTasks": 1, "attachmentsCount": 0,
             "totalAmount": 120000, "paidAmount": 30000, "remainingAmount": 90000, "overdueAmount": 10000 }
  ```

### Note (interaction / timeline entry)
```json
{
  "id": "n1", "clientId": "c1",
  "type": "call",
  "content": "تم التواصل مع العميل…",
  "taskId": null,                     // set when the note was created by completing a task
  "followUp": { …Task } ,             // the task created together with this note, or null
  "createdBy": { "id", "name" }, "createdAt": "…", "updatedAt": "…"
}
```
`type`: `call | meeting | whatsapp | email | visit | other`

### Task (follow-up / reminder)
```json
{
  "id": "t1", "clientId": "c1", "client": { ClientRef },
  "noteId": "n1",                     // note that created it (optional)
  "title": "متابعة رد العميل", "description": "",
  "type": "call",
  "dueAt": "2026-12-03T08:00:00.000Z",
  "status": "pending",
  "assignedTo": { UserRef }, "createdBy": { UserRef },
  "result": "", "completedAt": null, "completedBy": null,
  "isOverdue": false,                 // computed: status = pending AND dueAt < now
  "createdAt": "…", "updatedAt": "…"
}
```
- `type`: `call | meeting | visit | payment | other`
- `status`: `pending | done | cancelled`

### PaymentPlan / Installment / Payment
```json
{
  "id": "p1", "clientId": "c5",
  "title": "تعاقد وحدة سكنية",
  "totalAmount": 120000, "downPayment": 20000,
  "installmentsCount": 10, "frequency": "monthly",
  "startDate": "2026-09-28", "firstDueDate": "2026-10-28",
  "currency": "SAR", "notes": "",
  "createdBy": { UserRef }, "createdAt": "…",
  "summary": {
    "totalAmount": 120000, "paidAmount": 30000, "remainingAmount": 90000, "overdueAmount": 10000,
    "installmentsCount": 11, "paidInstallments": 2,
    "nextDue": { "id": "i3", "number": 2, "dueDate": "2026-11-28", "amount": 10000 }
  },
  "installments": [
    {
      "id": "i1", "planId": "p1", "clientId": "c5",
      "number": 0, "isDownPayment": true,
      "amount": 20000, "dueDate": "2026-09-28",
      "paidAmount": 20000, "remainingAmount": 0,
      "status": "paid",
      "payments": [
        { "id": "pay1", "installmentId": "i1", "planId": "p1", "clientId": "c5",
          "amount": 20000, "paidAt": "2026-09-28", "method": "cash", "note": "",
          "createdBy": { UserRef }, "createdAt": "…" }
      ]
    }
  ]
}
```
- `frequency`: `monthly | quarterly | semiannual | annual` (1 / 3 / 6 / 12 months)
- `method`: `cash | bank_transfer | card | cheque | wallet | other`
- Installment `status` (computed):
  `paid` if paidAmount ≥ amount → else `overdue` if dueDate < today → else `partial` if paidAmount > 0 → else `pending`.

### Attachment
```json
{
  "id": "a1", "clientId": "c1", "fileName": "id-card.pdf", "mimeType": "application/pdf",
  "size": 182044, "description": "صورة البطاقة",
  "uploadedBy": { UserRef }, "createdAt": "…",
  "downloadUrl": "/api/attachments/a1/download"
}
```

### Notification
```json
{
  "id": "nt1", "userId": "u2",
  "type": "task_due_soon",
  "data": { "taskId": "t1", "taskTitle": "…", "clientId": "c1", "clientName": "…", "dueAt": "…" },
  "link": "/clients/c1?tab=tasks",
  "isRead": false, "createdAt": "…"
}
```
The frontend builds the text from `type` + `data` (so it works in both languages). See §11.

---

## 4. Auth

### `POST /auth/login`
Body `{ "email", "password" }` → `200 { data: { token, user: User } }`
Errors: 401 `INVALID_CREDENTIALS`, 403 `ACCOUNT_DISABLED`, 422.
Update `user.lastLoginAt`.

### `POST /auth/logout` → `200 { data: { success: true } }` (invalidate the token)
### `GET /auth/me` → `User`
### `PATCH /auth/me`
Body `{ name, phone }` (email/role can't be changed here) → `User`
### `POST /auth/change-password`
Body `{ currentPassword, newPassword }` → `{ success: true }`.
422 `currentPassword: incorrect`, `newPassword: min_8`.

---

## 5. Users (admin only, except lookup)

| Method | Path | Body / Query | Response |
|---|---|---|---|
| GET | `/users/lookup` | — (**any logged-in user**) | `[{ id, name, role }]` active users only — used in "assigned to" dropdowns |
| GET | `/users` | `search` (name/email), `role`, `isActive`, `page`, `pageSize` | paginated `User[]` (newest first) |
| POST | `/users` | `{ name*, email*, phone, role*, password* (min 8) }` | `201 User` — 422 `email_taken` |
| PATCH | `/users/:id` | `{ name, email, phone, role }` (partial) | `User` |
| PATCH | `/users/:id/status` | `{ isActive: boolean }` | `User` — disabling must also revoke the user's tokens. 409 `CANNOT_DISABLE_SELF` |
| POST | `/users/:id/reset-password` | `{ password }` (min 8) | `{ success: true }` |

Users are never hard-deleted (their name is referenced by notes, tasks, payments…).

---

## 6. Clients

### `GET /clients`
Query: `search`, `type`, `status`, `tag`, `assignedToId` (`me` = current user), `sort`, `page`, `pageSize`
- `search` matches name, phone, secondaryPhone, email, city, contact persons' name/phone (case-insensitive, contains).
- `sort`: `newest` (default, createdAt desc) | `name` | `nextFollowUp` (soonest first, clients without one last).

→ paginated `Client[]` (with `nextFollowUp`).

### `GET /clients/tags` → `string[]` distinct tags (for autocomplete)
### `GET /clients/:id` → `Client` + `stats`
### `POST /clients`
Body: all client fields except computed ones; use `assignedToId` (not `assignedTo`).
Required: `type`, `name`, `phone`. Defaults: `status=lead`, `source=other`, `assignedToId=current user`.
Each `contacts[]` item needs `name`; send `id` for existing contacts, omit for new ones.
→ `201 Client`
### `PATCH /clients/:id` — same body, partial → `Client`
### `DELETE /clients/:id` — **admin** — deletes the client and all its notes, tasks, plans,
installments, payments, attachments (files too) and notifications → `204`

---

## 7. Notes (timeline)

### `GET /clients/:id/notes` → `Note[]` newest first (not paginated)
### `POST /clients/:id/notes`
```json
{
  "type": "call",
  "content": "العميل وافق…",
  "followUp": {                       // optional — schedule the next action in the same request
    "title": "تأكيد التحويل", "type": "call",
    "dueAt": "2026-12-03T08:00:00.000Z",
    "assignedToId": "u2", "description": ""
  }
}
```
Creates the note, and if `followUp` is present creates a Task with `noteId = note.id`
(same validation as `POST /tasks`, errors prefixed with `followUp.`). → `201 Note` (with `followUp`).
### `PATCH /notes/:id` — `{ content, type }` → `Note`
### `DELETE /notes/:id` — **admin** → `204` (linked tasks keep existing, `noteId` becomes null)

---

## 8. Tasks (follow-ups)

### Scopes (used by `GET /tasks?scope=` and `/tasks/counts`)
| scope | rule |
|---|---|
| `today` | status = pending AND dueAt is today |
| `overdue` | status = pending AND dueAt before today (start of day) |
| `upcoming` | status = pending AND dueAt after today |
| `completed` | status in (done, cancelled) |
| `pending` | status = pending |
| `all` (default) | everything |

> "Today" is computed in the business timezone (**Asia/Riyadh**, UTC+3), not UTC.

### `GET /tasks`
Query: `scope`, `status`, `assignedToId` (`me` allowed), `clientId`, `type`, `from`, `to` (ISO, filter on dueAt), `search` (title or client name), `page`, `pageSize`.
Sort: `completed` → completedAt desc; otherwise dueAt asc. → paginated `Task[]`.

### `GET /tasks/counts`
Same filters (no scope) → `{ today, overdue, upcoming, completed }` (used for tab badges & sidebar badge).

### `GET /tasks/:id` → `Task`
### `POST /tasks`
`{ clientId*, title*, type*, dueAt*, assignedToId (default current user), description }` → `201 Task`.
If `assignedToId` ≠ current user → create a `task_assigned` notification for the assignee.

### `PATCH /tasks/:id` (only pending tasks, else 409 `TASK_NOT_PENDING`)
`{ title, type, dueAt, assignedToId, description }` partial → `Task`.
Used for edit & reschedule (calendar drag-and-drop sends only `dueAt`). Re-assignment → `task_assigned` notification.

### `POST /tasks/:id/complete` (pending only)
```json
{
  "result": "العميل حوّل المبلغ",
  "noteType": "call",                 // optional, defaults to task.type (or "other")
  "nextFollowUp": { "title", "type", "dueAt", "assignedToId", "description" }   // optional
}
```
Must:
1. set task `status=done`, `result`, `completedAt`, `completedBy`;
2. create a Note on the client timeline: `content = "<task.title>: <result>"` (or the title if no result), `taskId = task.id`;
3. if `nextFollowUp` is given, create a new Task with `noteId` = that note.

→ `200 { data: { task: Task, note: Note, nextTask: Task | null } }`

### `POST /tasks/:id/cancel` (pending only) → `Task` with status `cancelled`
### `DELETE /tasks/:id` — **admin** → `204`

---

## 9. Payment plans & installments

### Schedule generation rules (backend must match exactly — see `src/utils/installments.js`)
1. If `downPayment > 0` → installment **#0** (`isDownPayment: true`), amount = downPayment, dueDate = `startDate`.
2. `rest = totalAmount − downPayment`. If `rest > 0`: create `installmentsCount` installments numbered 1..N.
   `base = floor(rest / N × 100) / 100`; installments 1..N-1 = `base`; installment N = `rest − base × (N−1)` (absorbs rounding).
3. Installment *k* is due on `firstDueDate + (k−1) × frequencyMonths` months.

### `GET /clients/:id/payment-plans` → `PaymentPlan[]` (with installments, payments and summary), newest first
### `POST /clients/:id/payment-plans`
```json
{
  "title": "تعاقد وحدة سكنية",
  "totalAmount": 120000,
  "downPayment": 20000,
  "downPaymentPaid": true,            // if true, record a payment for installment #0 on startDate
  "downPaymentMethod": "cash",
  "startDate": "2026-12-01",
  "installmentsCount": 10,            // required (1..120) only when totalAmount > downPayment
  "frequency": "monthly",
  "firstDueDate": "2027-01-01",
  "notes": ""
}
```
Validation: `title` required, `totalAmount > 0`, `0 ≤ downPayment ≤ totalAmount`, dates valid. → `201 PaymentPlan`

The body above is the **automatic** mode (`"mode": "auto"`, which is the default when `mode` is missing).

#### Custom payments — `"mode": "manual"`
The user lists every payment exactly as agreed with the client (e.g. 25,000 on signing, 15,000 after phase 1, 10,000 on delivery):
```json
{
  "mode": "manual",
  "title": "مشروع تطوير نظام داخلي",
  "totalAmount": 50000,
  "payments": [
    { "amount": 25000, "dueDate": "2026-11-26", "note": "عند توقيع العقد" },
    { "amount": 15000, "dueDate": "2026-12-22", "note": "بعد تسليم المرحلة الأولى" },
    { "amount": 10000, "dueDate": "2027-01-21", "note": "" }
  ],
  "firstPaymentPaid": true,          // record a payment for payment #1 (paidAt = its due date, or today if in the future)
  "firstPaymentMethod": "bank_transfer",
  "notes": ""
}
```
Rules:
- `payments`: 1–120 items. Each `amount > 0` (`payments.<i>.amount: positive`) and `dueDate` valid (`payments.<i>.dueDate: invalid_date`).
- The sum of the payments must equal `totalAmount` (to 2 decimals), else `payments: sum_mismatch`. An empty list gives `payments: min_one_payment`.
- Store them as installments sorted by `dueDate`, numbered 1..N, with `isDownPayment: false` and the row's `note`.
- The plan is stored with `mode: "manual"`, `frequency: null`, `downPayment: 0`, `installmentsCount: N`, and `startDate` = `firstDueDate` = the earliest due date.
- Everything else (payments against an installment, status, notifications, calendar, `/installments`) works exactly as in the automatic mode.

`PaymentPlan` responses include `"mode": "auto" | "manual"`, and each installment includes `"note"` (an empty string when none).
### `PATCH /payment-plans/:id` — only `{ title, notes }` → `PaymentPlan`
### `DELETE /payment-plans/:id` — **admin** — deletes its installments and payments → `204`

### `GET /installments`
Query: `scope`, `clientId`, `assignedToId` (filters by the **client's** assigned employee, `me` allowed), `from`, `to` (on dueDate), `search` (client name), `page`, `pageSize`.

| scope | rule | sort |
|---|---|---|
| `upcoming` | status in (pending, partial) | dueDate asc |
| `overdue` | status = overdue | dueDate asc |
| `paid` | status = paid | dueDate desc |
| `unpaid` | status ≠ paid | dueDate asc |
| `all` (default) | — | dueDate asc |

Each item is an Installment **plus** `client: ClientRef` and `plan: { id, title }`.
`meta.totalAmount` = sum of `remainingAmount` (or of `paidAmount` when scope = paid).

### `PATCH /installments/:id`
`{ amount, dueDate, note }` partial. `amount` must be > 0 and ≥ paidAmount (`less_than_paid`).
Then **sync the plan** (see below). → Installment (with refs)

### `POST /payment-plans/:id/installments`: add a payment to an existing plan
Body `{ amount*, dueDate*, note }`. `amount > 0` (`positive`), valid `dueDate` (`invalid_date`), max 120 installments per plan.
Works for both `auto` and `manual` plans. Then **sync the plan**. → `201 PaymentPlan` (full, with installments)

### `DELETE /installments/:id`: remove a payment (**admin**)
- 409 `INSTALLMENT_HAS_PAYMENTS` if the installment has any recorded payment (`paidAmount > 0`)
- 409 `PLAN_NEEDS_INSTALLMENT` if it's the plan's last installment

Then **sync the plan**. → `204`

**Sync the plan** after any add, remove or edit of an installment:
- `plan.totalAmount = Σ installment amounts`.
- Regular installments are renumbered 1..N by `dueDate` (the down payment stays #0).
- `plan.installmentsCount = N`.
- For `manual` plans, `startDate` = `firstDueDate` = the earliest due date.

### `POST /installments/:id/payments`
`{ amount*, paidAt* (YYYY-MM-DD), method*, note }` — partial payments allowed.
`amount > 0` (`positive`) and `≤ remainingAmount` (`exceeds_remaining`); 409 `INSTALLMENT_ALREADY_PAID`.
Increase `installment.paidAmount`. → `201 Installment` (with refs and payments)

### `DELETE /payments/:id` — **admin** — subtract the amount from the installment → `204`

---

## 10. Attachments

| Method | Path | Notes |
|---|---|---|
| GET | `/clients/:id/attachments` | `Attachment[]` newest first |
| POST | `/clients/:id/attachments` | `multipart/form-data`: `file` (required), `description` (optional). Max **10 MB** (413 `FILE_TOO_LARGE`). Allowed: pdf, jpg/jpeg, png, webp, doc, docx, xls, xlsx (422 `file: unsupported_type`). → `201 Attachment` |
| GET | `/attachments/:id/download` | Returns the binary with correct `Content-Type` and `Content-Disposition`. Must require auth (the frontend downloads it with the Bearer token). |
| DELETE | `/attachments/:id` | **admin** — delete the record and the stored file → `204` |

Store files in object storage (S3 / R2 / local disk) — never inside the DB.

---

## 11. Notifications (in-app)

### Endpoints
| Method | Path | Response |
|---|---|---|
| GET | `/notifications` | Query `unreadOnly=true`, `page`, `pageSize`. Paginated, newest first, **only the current user's**. `meta.unreadCount` is required. |
| GET | `/notifications/unread-count` | `{ count }` |
| PATCH | `/notifications/:id/read` | the updated notification |
| POST | `/notifications/read-all` | `{ success: true }` |

The frontend polls `GET /notifications?pageSize=15` **every 60 seconds** and shows a toast for every new unread item.

### Notification types & `data`
| type | created when | recipients | data |
|---|---|---|---|
| `task_assigned` | a task is created/re-assigned to someone other than the actor | assignee | taskId, taskTitle, clientId, clientName, dueAt, byName |
| `task_due_today` | a pending task is due later today | assignee | taskId, taskTitle, clientId, clientName, dueAt |
| `task_due_soon` | a pending task is due within **60 minutes** | assignee | same |
| `task_overdue` | a pending task's dueAt has passed | assignee | same |
| `installment_due_soon` | an unpaid installment is due within **3 days** | client's assigned employee + all admins | installmentId, number, amount (remaining), dueDate, clientId, clientName |
| `installment_overdue` | an unpaid installment's dueDate has passed | same | same |

`link`: `/clients/{clientId}?tab=tasks` for task types, `/clients/{clientId}?tab=installments` for installment types.

### Scheduler (backend job)
Run a cron job every 1–5 minutes that scans pending tasks and unpaid installments and inserts
notifications using the rules above. **De-duplicate** with a unique key
`type + refId + userId` where `refId` includes the due date (e.g. `taskId:dueAt`), so a
rescheduled task notifies again but the same reminder is never created twice.
Reference implementation: `src/mocks/notifier.js`.

---

## 12. Calendar

### `GET /calendar/events`
Query: `from`*, `to`* (ISO — the visible range; `to` is exclusive), `assignedToId` (`me` allowed; for installments it filters on the client's assigned employee), `kinds` (`task,installment` default), `includeCompleted` (default `true`). Cancelled tasks are never returned.

```json
{
  "data": [
    {
      "id": "task_t1", "kind": "task", "refId": "t1",
      "title": "متابعة رد العميل", "start": "2026-12-03T08:00:00.000Z", "allDay": false,
      "type": "call", "status": "pending", "isOverdue": false,
      "client": { ClientRef }, "assignedTo": { UserRef }
    },
    {
      "id": "installment_i3", "kind": "installment", "refId": "i3",
      "title": "تعاقد وحدة سكنية", "start": "2026-12-28", "allDay": true,
      "number": 3, "amount": 10000, "remainingAmount": 10000, "status": "pending",
      "client": { ClientRef }, "plan": { "id": "p1", "title": "…" }
    }
  ]
}
```

---

## 13. Dashboard

### `GET /dashboard/summary?scope=mine|all`
`mine` (default) = tasks assigned to me + installments of clients assigned to me.
```json
{
  "data": {
    "scope": "mine",
    "counts": { "clients": 8, "myClients": 4, "leads": 2,
                "todayTasks": 2, "overdueTasks": 1,
                "upcomingInstallments": 2, "overdueInstallments": 1 },
    "amounts": { "upcomingInstallments": 16000, "overdueInstallments": 10000 },
    "todayTasks":   [ Task ],               // max 8, dueAt asc
    "overdueTasks": [ Task ],               // max 8, dueAt asc
    "upcomingInstallments": [ Installment + client + plan ],  // overdue first, then due within 7 days, max 8
    "recentClients": [ Client ]             // last 5 created
  }
}
```

---

## 14. Suggested database tables

`users`, `auth_tokens` (or JWT + revocation list), `clients`, `client_contacts`, `client_tags` (or a JSON/array column),
`notes`, `tasks`, `payment_plans`, `installments`, `payments`, `attachments`, `notifications`
(unique index on `dedupe_key`).

Recommended indexes: `tasks(assigned_to_id, status, due_at)`, `tasks(client_id, status)`,
`installments(client_id, due_date)`, `notifications(user_id, is_read, created_at)`, `clients(name)`, `clients(phone)`.

---

## 15. Endpoint index

```
POST   /auth/login
POST   /auth/logout
GET    /auth/me
PATCH  /auth/me
POST   /auth/change-password

GET    /users/lookup
GET    /users                      (admin)
POST   /users                      (admin)
PATCH  /users/:id                  (admin)
PATCH  /users/:id/status           (admin)
POST   /users/:id/reset-password   (admin)

GET    /clients
GET    /clients/tags
GET    /clients/:id
POST   /clients
PATCH  /clients/:id
DELETE /clients/:id                (admin)

GET    /clients/:id/notes
POST   /clients/:id/notes
PATCH  /notes/:id
DELETE /notes/:id                  (admin)

GET    /tasks
GET    /tasks/counts
GET    /tasks/:id
POST   /tasks
PATCH  /tasks/:id
POST   /tasks/:id/complete
POST   /tasks/:id/cancel
DELETE /tasks/:id                  (admin)

GET    /clients/:id/payment-plans
POST   /clients/:id/payment-plans
PATCH  /payment-plans/:id
DELETE /payment-plans/:id          (admin)
POST   /payment-plans/:id/installments
GET    /installments
PATCH  /installments/:id
DELETE /installments/:id           (admin)
POST   /installments/:id/payments
DELETE /payments/:id               (admin)

GET    /clients/:id/attachments
POST   /clients/:id/attachments
GET    /attachments/:id/download
DELETE /attachments/:id            (admin)

GET    /calendar/events

GET    /notifications
GET    /notifications/unread-count
PATCH  /notifications/:id/read
POST   /notifications/read-all

GET    /dashboard/summary
```
