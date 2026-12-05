# Expavio CRM — API Contract (v1.1)

This document lists **every endpoint the frontend calls**, with the exact request and response shapes,
validation rules, error codes, permissions and background jobs the backend must implement.

The frontend currently runs on a **fake API** that implements this contract. The request handlers live in
`src/mocks/handlers/*` and the notifications job in `src/mocks/notifier.js`. Treat that code as the
**reference implementation** for edge cases.

When the real backend is live, set these and nothing else in the frontend changes:
```env
VITE_USE_MOCK_API=false
VITE_API_BASE_URL=https://your-api.example.com/api
```

**Contents:**
1. Conventions
2. Errors & validation codes
3. Roles & permissions
4. Data models
5. Auth
6. Users
7. Clients
8. Notes
9. Tasks (follow-ups)
10. Payment plans, installments & payments
11. Attachments
12. **Notifications**
13. Calendar
14. Dashboard
15. Data rules (cascades)
16. Suggested database
17. Endpoint index
18. Changelog

---

## 1. Conventions

| Item | Rule |
|---|---|
| Base URL | `/api` (configurable in the frontend) |
| Format | JSON (`Content-Type: application/json`). The one exception is file upload (`multipart/form-data`) |
| Auth | `Authorization: Bearer <token>` on **every** endpoint except `POST /auth/login` |
| Language | `Accept-Language: ar \| en` is sent on every request. Optional to use (the frontend translates codes itself) |
| IDs | strings (UUID recommended) |
| Date-time | ISO 8601 in UTC, e.g. `2026-12-03T07:00:00.000Z`. Used by fields ending with `At` (`dueAt`, `createdAt`, …) |
| Date only | `YYYY-MM-DD`. Used by `dueDate`, `startDate`, `firstDueDate`, `paidAt` |
| Business timezone | **Asia/Riyadh (UTC+3)**. Every "today", "overdue" and "due soon" rule is computed in this timezone, never in UTC |
| Money | number with max 2 decimals, rounded half-up. Currency is **`SAR`** (Saudi Riyal) |
| Phones | stored as entered (e.g. `0501234567`). The frontend builds WhatsApp links with the Saudi code `966` |
| Field names | camelCase |
| Status codes | `200` read/update · `201` create · `204` delete (empty body) |

### Success envelope
```json
{ "data": { ... } }
```
Paginated lists:
```json
{
  "data": [ ... ],
  "meta": { "page": 1, "pageSize": 20, "total": 57, "totalPages": 3 }
}
```
- Pagination query: `page` (1-based, default 1) and `pageSize` (default 20, max 100).
- Some lists add extra keys to `meta`:
  - `GET /installments` adds `totalAmount`.
  - `GET /notifications` adds `unreadCount`.

### Error envelope
```json
{
  "message": "The given data was invalid",
  "code": "VALIDATION_ERROR",
  "errors": { "email": "email_taken", "followUp.dueAt": "invalid_date" }
}
```
- `message` is for logs only. The frontend shows a translated text based on `code` and on each field's code.

---

## 2. Errors & validation codes

### 2.1 Error codes (`code`)
Use these exact strings. The frontend has a translated message for each.

| HTTP | code | When |
|---|---|---|
| 401 | `UNAUTHENTICATED` | missing, invalid or expired token, **or the user was disabled**. The frontend logs the user out |
| 401 | `INVALID_CREDENTIALS` | wrong email or password on login |
| 403 | `ACCOUNT_DISABLED` | login attempt with a disabled account |
| 403 | `FORBIDDEN` | an employee calls an admin-only endpoint |
| 404 | `NOT_FOUND` | the resource doesn't exist, or a notification belongs to another user |
| 409 | `TASK_NOT_PENDING` | editing, completing or cancelling a task that is already done or cancelled |
| 409 | `INSTALLMENT_ALREADY_PAID` | recording a payment on a fully paid installment |
| 409 | `INSTALLMENT_HAS_PAYMENTS` | deleting an installment that has recorded payments |
| 409 | `PLAN_NEEDS_INSTALLMENT` | deleting the last installment of a plan |
| 409 | `CANNOT_DISABLE_SELF` | an admin tries to disable their own account |
| 413 | `FILE_TOO_LARGE` | an upload is larger than 10 MB |
| 422 | `VALIDATION_ERROR` | invalid body. `errors` maps each field to a field code |
| 500 | `SERVER_ERROR` | anything else |

### 2.2 Field error codes (values inside `errors`)
| code | meaning |
|---|---|
| `required` | missing or blank |
| `invalid` | not one of the allowed values, or an unknown id |
| `invalid_email` | bad email format |
| `email_taken` | email already used by another user |
| `min_8` | password shorter than 8 characters |
| `invalid_date` | not a valid date or date-time |
| `positive` | must be a number greater than 0 |
| `exceeds_remaining` | payment amount is greater than the installment's remaining amount |
| `less_than_paid` | installment amount is ≤ 0 or lower than what is already paid on it |
| `range_1_120` | count outside 1–120 |
| `incorrect` | the current password is wrong |
| `contact_name_required` | one of the company contacts has no name |
| `unsupported_type` | the file type is not allowed |
| `cannot_change_own_role` | an admin tries to remove their own admin role |
| `sum_mismatch` | the custom payments don't add up to the plan total |
| `min_one_payment` | the custom payments list is empty |

Nested fields use dot notation: `followUp.title`, `nextFollowUp.dueAt`, `payments.2.amount`.

---

## 3. Roles & permissions

There is **no public sign-up**. Only an admin creates accounts.

| Action | admin | employee |
|---|:-:|:-:|
| See and search **all** clients, tasks, plans and the calendar | ✅ | ✅ |
| Create or edit clients, notes, tasks, payment plans, installments, payments and attachments | ✅ | ✅ |
| Complete, cancel or reschedule tasks | ✅ | ✅ |
| **Any `DELETE`** (client, note, task, plan, installment, payment, attachment) | ✅ | ❌ `403` |
| Manage users (`/users*`, except `/users/lookup`) | ✅ | ❌ `403` |

- An admin cannot disable their own account (`409 CANNOT_DISABLE_SELF`).
- An admin cannot remove their own admin role (`422 role: cannot_change_own_role`).
- A disabled user can't sign in (`403 ACCOUNT_DISABLED`), and their existing tokens stop working (`401`).

---

## 4. Data models (response shapes)

`UserRef` = `{ "id": "…", "name": "…" }` · `ClientRef` = `{ "id", "name", "type", "phone" }`

### 4.1 User
```json
{
  "id": "u2", "name": "سارة علي", "email": "sara@crm.app", "phone": "0500000002",
  "role": "employee", "isActive": true,
  "lastLoginAt": "2026-12-01T06:00:00.000Z", "createdAt": "2026-10-01T06:00:00.000Z"
}
```
- `role` is `admin` or `employee`.
- **Never return the password.**

### 4.2 Client
```json
{
  "id": "c1",
  "type": "individual",
  "name": "أحمد محمود السيد",
  "phone": "0501234567",
  "secondaryPhone": "",
  "email": "ahmed@example.com",
  "city": "الرياض",
  "address": "حي الملقا - طريق الملك فهد",
  "nationalId": "",            // individual only (Saudi ID / Iqama number)
  "jobTitle": "",              // individual only
  "industry": "",              // company only
  "commercialRegister": "",    // company only
  "taxNumber": "",             // company only (VAT number)
  "website": "",               // company only
  "contacts": [                // company only
    { "id": "ct1", "name": "منى فؤاد", "position": "مدير الحسابات", "phone": "0562233445", "email": "" }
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
- Text fields are never `null`. Use `""` for an empty value.
- `nextFollowUp` is computed: the client's **pending** task with the earliest `dueAt`, or `null`.
- `GET /clients/:id` also returns `stats`:
  ```json
  "stats": { "notesCount": 3, "pendingTasks": 1, "attachmentsCount": 0,
             "totalAmount": 120000, "paidAmount": 30000, "remainingAmount": 90000, "overdueAmount": 10000 }
  ```
  The money fields are summed over all of the client's payment plans.

### 4.3 Note (timeline entry)
```json
{
  "id": "n1", "clientId": "c1",
  "type": "call",
  "content": "تم التواصل مع العميل…",
  "taskId": null,                     // set when the note was created by completing a task
  "followUp": { …Task },              // the task created together with this note, or null
  "createdBy": { UserRef }, "createdAt": "…", "updatedAt": "…"
}
```
- `type`: `call | meeting | whatsapp | email | visit | other`
- `followUp` is the task whose `noteId` equals this note's id.

### 4.4 Task (follow-up)
```json
{
  "id": "t1", "clientId": "c1", "client": { ClientRef },
  "noteId": "n1",                     // the note that created it, or null
  "title": "متابعة رد العميل", "description": "",
  "type": "call",
  "dueAt": "2026-12-03T07:00:00.000Z",
  "status": "pending",
  "assignedTo": { UserRef }, "createdBy": { UserRef },
  "result": "", "completedAt": null, "completedBy": null,
  "isOverdue": false,
  "createdAt": "…", "updatedAt": "…"
}
```
- `type`: `call | meeting | visit | payment | other`. `payment` is a collection reminder.
- `status`: `pending | done | cancelled`
- `isOverdue` is computed: `status = pending` AND `dueAt < now`.
  - A task due earlier **today** already has `isOverdue: true`, but it still belongs to scope `today` (see §9).
- `completedAt` and `completedBy` are also set when a task is **cancelled**.

### 4.5 PaymentPlan, Installment & Payment
```json
{
  "id": "p1", "clientId": "c5",
  "mode": "auto",
  "title": "عقد وحدة سكنية",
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
      "amount": 20000, "dueDate": "2026-09-28", "note": "",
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
- `mode`:
  - `auto`: the schedule was generated from the total, down payment and count.
  - `manual`: the user listed each payment (§10.3).
- `frequency`: `monthly | quarterly | semiannual | annual` (1, 3, 6 or 12 months). It is **`null` for `manual` plans**.
- `method`: `cash | bank_transfer | card | cheque | wallet | other`
- `installments` are sorted by `number`. The down payment is `#0`, and the others are 1..N.
- Installment `status` is computed, in this order:
  1. `paid`: `paidAmount ≥ amount`
  2. `overdue`: `dueDate` < today (Riyadh)
  3. `partial`: `paidAmount > 0`
  4. `pending`: none of the above
- `summary` fields:
  - `overdueAmount`: the sum of `remainingAmount` of the overdue installments.
  - `nextDue`: the earliest unpaid installment, or `null`.
  - `summary.installmentsCount` includes the down payment. `plan.installmentsCount` doesn't.

### 4.6 Attachment
```json
{
  "id": "a1", "clientId": "c1", "fileName": "id-card.pdf", "mimeType": "application/pdf",
  "size": 182044, "description": "صورة الهوية",
  "uploadedBy": { UserRef }, "createdAt": "…",
  "downloadUrl": "/api/attachments/a1/download"
}
```

### 4.7 Notification
```json
{
  "id": "nt1", "userId": "u2",
  "type": "task_due_soon",
  "data": { "taskId": "t1", "taskTitle": "…", "clientId": "c1", "clientName": "…", "dueAt": "…" },
  "link": "/clients/c1?tab=tasks",
  "isRead": false, "createdAt": "…"
}
```
- The frontend **builds the message text itself** from `type` and `data`, so the same notification works in Arabic and English.
- The `data` fields for each type are **required**. See §12.

---

## 5. Auth

### `POST /auth/login`
Body: `{ "email", "password" }` → `200 { data: { token, user: User } }`

- Email matching is **case-insensitive**.
- Update `user.lastLoginAt`.
- Errors:
  - `422`: `email` or `password` is `required`.
  - `401 INVALID_CREDENTIALS`
  - `403 ACCOUNT_DISABLED`

### `POST /auth/logout`
→ `200 { data: { success: true } }`. Invalidate the current token.

### `GET /auth/me`
→ `User` (the signed-in user). The frontend calls it on page load to restore the session.

### `PATCH /auth/me`
Body: `{ name, phone }` → `User`

- `name` can't be blank (`required`).
- Email and role can't be changed here.

### `POST /auth/change-password`
Body: `{ currentPassword, newPassword }` → `{ success: true }`

- Errors (`422`):
  - `currentPassword: incorrect`
  - `newPassword: min_8`
  - `required` on either field

---

## 6. Users (admin only, except `lookup`)

| Method | Path | Body / Query | Response |
|---|---|---|---|
| GET | `/users/lookup` | — (**any signed-in user**) | `[{ id, name, role }]` of **active** users only. Used by every "assigned to" dropdown |
| GET | `/users` | `search` (name or email), `role`, `isActive` (`true` or `false`), `page`, `pageSize` | paginated `User[]`, newest first |
| POST | `/users` | `{ name*, email*, phone, role*, password* }` | `201 User` |
| PATCH | `/users/:id` | `{ name, email, phone, role }` (partial) | `User` |
| PATCH | `/users/:id/status` | `{ isActive: boolean }` | `User` |
| POST | `/users/:id/reset-password` | `{ password }` | `{ success: true }` |

**Validation**
- `email`: must be valid (`invalid_email`) and unique (`email_taken`). Store it in lowercase.
- `role`: `admin` or `employee` (`invalid`). An admin can't remove their own admin role (`cannot_change_own_role`).
- `password`: at least 8 characters (`min_8`), on create and on reset.

**Status**
- Disabling a user **must revoke all of their tokens**.
- An admin can't disable themselves (`409 CANNOT_DISABLE_SELF`).

**Deletion**
- Users are **never hard-deleted**, because notes, tasks and payments reference them by name. Disable them instead.

---

## 7. Clients

### `GET /clients`
Query: `search`, `type`, `status`, `tag`, `assignedToId` (`me` means the current user), `sort`, `page`, `pageSize`

- `search`: case-insensitive "contains" across name, phone, secondaryPhone, email, city, and the contacts' names and phones.
- `sort`:
  - `newest` (default): `createdAt` descending.
  - `name`: Arabic-aware alphabetical order.
  - `nextFollowUp`: soonest first, and clients without one go last.

→ paginated `Client[]`, each with `nextFollowUp`.

### `GET /clients/tags`
→ `string[]`: every distinct tag, sorted. Used for autocomplete.

### `GET /clients/:id`
→ `Client` + `stats`

### `POST /clients`
Body: all client fields except the computed ones. Use `assignedToId` (not `assignedTo`).

- **Defaults:** `status = lead`, `source = other`, `assignedToId` = the current user.
- **`contacts[]`:** send `id` for an existing contact and omit it for a new one. The array replaces the stored contacts.
- **`tags`:** trim each tag, drop empty ones and remove duplicates.

→ `201 Client`

| field | rule |
|---|---|
| `type` | required, `individual \| company` |
| `name`, `phone` | required, not blank |
| `email` | optional, must be valid (`invalid_email`) |
| `status`, `source` | must be an allowed value (`invalid`) |
| `assignedToId` | must be an existing user (`invalid`) |
| `contacts` | must be an array (`invalid`), and every contact needs a `name` (`contact_name_required`) |

### `PATCH /clients/:id`
Same body and rules, but partial. → `Client`

### `DELETE /clients/:id` (admin)
Deletes the client **and everything that belongs to it** (see §15). → `204`

---

## 8. Notes (timeline)

### `GET /clients/:id/notes`
→ `Note[]`, newest first. Not paginated.

### `POST /clients/:id/notes`
```json
{
  "type": "call",
  "content": "العميل وافق…",
  "followUp": {                       // optional: schedule the next action in the same request
    "title": "تأكيد التحويل", "type": "call",
    "dueAt": "2026-12-03T07:00:00.000Z",
    "assignedToId": "u2", "description": ""
  }
}
```
- `type` must be allowed (`invalid`), and `content` is `required`.
- If `followUp` is sent, create a Task with `noteId = note.id`:
  - It uses the same rules as `POST /tasks`, with errors prefixed by `followUp.`.
  - It **creates a `task_assigned` notification** (§12).

→ `201 Note` (with `followUp` filled in)

### `PATCH /notes/:id`
Body: `{ content, type }`, partial. `content` can't be blank. → `Note`

### `DELETE /notes/:id` (admin)
→ `204`. Tasks linked to the note stay, and their `noteId` becomes `null`.

---

## 9. Tasks (follow-ups)

### Scopes
Used by `GET /tasks?scope=` and by `/tasks/counts`. Every rule is computed in Riyadh time.

| scope | rule | sort |
|---|---|---|
| `today` | `status = pending` AND `dueAt` is today | `dueAt` asc |
| `overdue` | `status = pending` AND `dueAt` is before the start of today | `dueAt` asc |
| `upcoming` | `status = pending` AND `dueAt` is after today | `dueAt` asc |
| `completed` | `status` is `done` or `cancelled` | `completedAt` desc |
| `pending` | `status = pending` | `dueAt` asc |
| `all` (default) | everything | `dueAt` asc |

### `GET /tasks`
Query:
- `scope`, `status`, `type`, `clientId`
- `assignedToId` (`me` allowed)
- `from` and `to`: ISO, filter on `dueAt`
- `search`: matches the title or the client's name
- `page`, `pageSize`

→ paginated `Task[]`

### `GET /tasks/counts`
Takes the same filters, except `scope`. → `{ today, overdue, upcoming, completed }`

- Used by the tab badges and by the sidebar badge (`assignedToId=me`).

### `GET /tasks/:id`
→ `Task`

### `POST /tasks`
Body: `{ clientId*, title*, type*, dueAt*, assignedToId, description }` → `201 Task`

| field | rule |
|---|---|
| `clientId` | required, must exist (`invalid`) |
| `title` | required |
| `type` | required, allowed value (`invalid`) |
| `dueAt` | required, valid date-time (`invalid_date`) |
| `assignedToId` | optional (defaults to the current user). Must be an **active** user (`invalid`) |

- If `assignedToId` is someone other than the current user, create a **`task_assigned`** notification (§12).

### `PATCH /tasks/:id`
Pending tasks only, otherwise `409 TASK_NOT_PENDING`.

- Body: `{ title, type, dueAt, assignedToId, description, clientId }`, partial. Same rules as `POST /tasks`. → `Task`
- Used for editing and rescheduling. Calendar drag-and-drop sends only `dueAt`.
- If `assignedToId` changes to someone other than the current user, create a `task_assigned` notification.
- A new `dueAt` makes the reminders fire again for the new date (§12.3).

### `POST /tasks/:id/complete`
Pending tasks only.
```json
{
  "result": "العميل حوّل المبلغ",
  "noteType": "call",                 // optional, defaults to task.type (or "other" when it isn't a note type)
  "nextFollowUp": { "title", "type", "dueAt", "assignedToId", "description" }   // optional
}
```
The backend must:
1. Set the task's `status = done`, plus `result`, `completedAt` and `completedBy`.
2. Create a Note on the client's timeline:
   - `content` = `"<task.title>: <result>"`, or just the title when there's no result.
   - `taskId` = `task.id`.
3. If `nextFollowUp` is sent, create a new Task with `noteId` = that note.
   - Errors are prefixed with `nextFollowUp.`.
   - It may create a `task_assigned` notification.

→ `200 { data: { task: Task, note: Note, nextTask: Task | null } }`

### `POST /tasks/:id/cancel`
Pending tasks only. → `Task` with `status: cancelled`

### `DELETE /tasks/:id` (admin)
→ `204`. Also delete the task's notifications (§15).

---

## 10. Payment plans, installments & payments

### 10.1 `GET /clients/:id/payment-plans`
→ `PaymentPlan[]`, newest first, each with its installments, payments and summary.

### 10.2 `POST /clients/:id/payment-plans`: automatic schedule (`"mode": "auto"`)
`auto` is the default when `mode` is missing.
```json
{
  "mode": "auto",
  "title": "عقد وحدة سكنية",
  "totalAmount": 120000,
  "downPayment": 20000,
  "downPaymentPaid": true,            // if true, record a payment for installment #0, dated startDate
  "downPaymentMethod": "cash",
  "startDate": "2026-12-01",
  "installmentsCount": 10,            // required only when totalAmount > downPayment
  "frequency": "monthly",
  "firstDueDate": "2027-01-01",
  "notes": ""
}
```
| field | rule |
|---|---|
| `title` | required |
| `totalAmount` | `> 0` (`positive`) |
| `downPayment` | `0 ≤ downPayment ≤ totalAmount` (`invalid`) |
| `startDate` | valid date (`invalid_date`) |
| `installmentsCount` | integer 1–120 (`range_1_120`) when `totalAmount > downPayment` |
| `frequency` | allowed value (`invalid`) when `totalAmount > downPayment` |
| `firstDueDate` | valid date when `totalAmount > downPayment` |

**Schedule generation.** The backend must match this exactly; see `src/utils/installments.js`.
1. If `downPayment > 0`, create installment **#0** (`isDownPayment: true`). Its amount is the down payment and its `dueDate` is `startDate`.
2. `rest = totalAmount − downPayment`. If `rest > 0`, create `installmentsCount` installments numbered 1..N:
   - `base = floor(rest / N × 100) / 100`
   - Installments 1..N−1 are `base`.
   - Installment N is `rest − base × (N−1)`, so it absorbs the rounding.
3. Installment *k* is due on `firstDueDate + (k−1) × frequencyMonths` months.

→ `201 PaymentPlan`

### 10.3 `POST /clients/:id/payment-plans`: custom payments (`"mode": "manual"`)
The user lists every payment exactly as agreed with the client. For example: 25,000 on signing, 15,000 after phase 1 and 10,000 on delivery.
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
  "firstPaymentPaid": true,          // record a payment for payment #1 (paidAt = its due date, or today if that is in the future)
  "firstPaymentMethod": "bank_transfer",
  "notes": ""
}
```
| field | rule |
|---|---|
| `title` | required |
| `totalAmount` | `> 0` (`positive`) |
| `payments` | 1–120 items. Empty gives `min_one_payment`, and more than 120 gives `range_1_120` |
| `payments.<i>.amount` | `> 0` (`positive`) |
| `payments.<i>.dueDate` | valid date (`invalid_date`) |
| sum of `payments[].amount` | must equal `totalAmount` to 2 decimals (`payments: sum_mismatch`) |
| `firstPaymentMethod` | allowed method (`invalid`) |

How to store it:
- Save the payments as installments **sorted by `dueDate`**, numbered 1..N, with `isDownPayment: false` and each row's `note`.
- Save the plan with these values:
  - `mode: "manual"`
  - `frequency: null`
  - `downPayment: 0`
  - `installmentsCount: N`
  - `startDate` and `firstDueDate` both set to the earliest due date.

Everything else works exactly as in the automatic mode: payments, status, notifications, the calendar and `/installments`.

### 10.4 `PATCH /payment-plans/:id`
Body: only `{ title, notes }`. `title` can't be blank. → `PaymentPlan`

### 10.5 `DELETE /payment-plans/:id` (admin)
Deletes the plan's installments, payments and notifications. → `204`

### 10.6 `POST /payment-plans/:id/installments`: add a payment to an existing plan
- Body: `{ amount*, dueDate*, note }`
  - `amount > 0` (`positive`)
  - valid `dueDate` (`invalid_date`)
  - max 120 installments per plan (`amount: range_1_120`)
- Works for both `auto` and `manual` plans.
- Then **sync the plan** (§10.11).

→ `201 PaymentPlan` (the full plan)

### 10.7 `PATCH /installments/:id`
- Body: `{ amount, dueDate, note }`, partial.
  - `amount` must be `> 0` and `≥ paidAmount` (`less_than_paid`).
  - `dueDate` must be valid (`invalid_date`).
- Then **sync the plan**.

→ Installment, with `client` and `plan` refs.

### 10.8 `DELETE /installments/:id` (admin)
- `409 INSTALLMENT_HAS_PAYMENTS` if the installment has any recorded payment.
- `409 PLAN_NEEDS_INSTALLMENT` if it is the plan's last installment.
- Otherwise delete it and its notifications, then **sync the plan**. → `204`

### 10.9 `POST /installments/:id/payments`
Records a payment against one installment. Partial payments are allowed.

- Body: `{ amount*, paidAt* (YYYY-MM-DD), method*, note }`

| field | rule |
|---|---|
| `amount` | `> 0` (`positive`) and `≤ remainingAmount` (`exceeds_remaining`) |
| `paidAt` | valid date (`invalid_date`) |
| `method` | allowed method (`invalid`) |

- `409 INSTALLMENT_ALREADY_PAID` if nothing is left to pay.
- Add the amount to `installment.paidAmount`.

→ `201` Installment, with refs and payments.

### 10.10 `DELETE /payments/:id` (admin)
Subtract the amount from the installment's `paidAmount`. → `204`

### 10.11 Sync the plan
Run this after any installment is added, removed or edited:
- `plan.totalAmount = Σ installment amounts`
- Regular installments are renumbered 1..N by `dueDate`. The down payment stays `#0`.
- `plan.installmentsCount` = N
- For `manual` plans, `startDate` and `firstDueDate` = the earliest due date.

### 10.12 `GET /installments`
Query:
- `scope`, `clientId`
- `assignedToId`: filters on the **client's** assigned employee. `me` is allowed.
- `from` and `to`: filter on `dueDate`
- `search`: the client's name
- `page`, `pageSize`

| scope | rule | sort |
|---|---|---|
| `upcoming` | status is `pending` or `partial` | `dueDate` asc |
| `overdue` | status is `overdue` | `dueDate` asc |
| `paid` | status is `paid` | `dueDate` desc |
| `unpaid` | status is not `paid` | `dueDate` asc |
| `all` (default) | — | `dueDate` asc |

- Each item is an Installment **plus** `client: ClientRef` and `plan: { id, title }`.
- `meta.totalAmount` is the sum of `remainingAmount`, or of `paidAmount` when `scope = paid`.

---

## 11. Attachments

| Method | Path | Notes |
|---|---|---|
| GET | `/clients/:id/attachments` | `Attachment[]`, newest first |
| POST | `/clients/:id/attachments` | Upload one file. See the rules below → `201 Attachment` |
| GET | `/attachments/:id/download` | Returns the binary. See the rules below |
| DELETE | `/attachments/:id` | **admin**. Deletes the record **and the stored file** → `204` |

**Upload** (`POST /clients/:id/attachments`)
- Body is `multipart/form-data` with:
  - `file` (required, `file: required`)
  - `description` (optional)
- Max **10 MB** (`413 FILE_TOO_LARGE`).
- Allowed types: pdf, jpg/jpeg, png, webp, doc, docx, xls and xlsx (`422 file: unsupported_type`).

**Download** (`GET /attachments/:id/download`)
- Set the correct `Content-Type`.
- Set `Content-Disposition: attachment; filename="<url-encoded name>"`.
- **Require auth.** The frontend downloads the file with the Bearer token and doesn't use a public URL.

**Storage**
- Store files in object storage (S3, R2 or local disk), never inside the database.

---

## 12. Notifications (in-app)

The system has **in-app notifications only**: no email, push or WhatsApp yet. Notifications are
**created by the backend** and **read by the frontend through polling**.

### 12.1 Notification types

| # | type | When it's created | Who receives it | Created by |
|---|---|---|---|---|
| 1 | `task_assigned` | someone assigns a follow-up to **another** user | the assignee | the request itself (immediately) |
| 2 | `task_due_today` | a pending follow-up is due **today**, more than 60 min from now | the assignee | the scheduler |
| 3 | `task_due_soon` | a pending follow-up is due **within the next 60 minutes** | the assignee | the scheduler |
| 4 | `task_overdue` | a pending follow-up's `dueAt` has **passed** | the assignee | the scheduler |
| 5 | `installment_due_soon` | an unpaid installment is due **today or within the next 3 days** | the client's assigned employee **and all admins** | the scheduler |
| 6 | `installment_overdue` | an unpaid installment's `dueDate` is **before today** | the client's assigned employee **and all admins** | the scheduler |

### 12.2 Rules
1. **Recipients:**
   - Only **active** users receive notifications. Skip disabled users.
   - For installments, remove duplicates: if the assigned employee is also an admin, they get one notification.
2. **`task_assigned` triggers.** Create it when:
   - `POST /tasks` sets `assignedToId` to someone other than the current user.
   - `POST /clients/:id/notes` includes a `followUp` assigned to someone else.
   - `POST /tasks/:id/complete` includes a `nextFollowUp` assigned to someone else.
   - `PATCH /tasks/:id` changes `assignedToId` to someone other than the current user.
   - **No notification** when a user assigns a task to themselves.
3. **Follow-up reminders** (types 2–4):
   - Only for tasks with `status = pending`.
   - On each run, a task gets **at most one** of the three, checked in this order: overdue → due soon → due today.
   - Over its life a task can get all three, each **once**: today → soon → overdue.
   - A task created less than 60 minutes before its due time skips `task_due_today`.
4. **Installment reminders** (types 5–6):
   - Only for installments that aren't fully paid (`status ≠ paid`). Partially paid ones are included.
   - `data.amount` is the **remaining** amount at the moment the notification is created.
5. **One reminder per stage.**
   - Each reminder is created **once** per (type, record, due date, user). There are no repeated daily reminders.
   - If the **due date changes**, the reminders fire again for the new date. This happens when a task is rescheduled or an installment's date is edited.
6. **Completing, cancelling or paying:**
   - Stops future reminders, because only pending tasks and unpaid installments are scanned.
   - Existing notifications **stay**, as history.
7. **Deleting:**
   - Deleting a client, task, plan or installment **deletes the notifications that point to it** (§15).
8. **Ownership:**
   - A user only ever sees their own notifications.
   - Reading or marking another user's notification returns `404`.
9. **Timezone:**
   - "today" and "before today" are computed in **Asia/Riyadh**.
10. **Not notified** (for now):
    - Recording a payment, creating or editing a client, adding a note, uploading a file, creating a user.

### 12.3 De-duplication key
Store a unique `dedupeKey` on every notification and **skip the insert when it already exists**:

| type | dedupeKey |
|---|---|
| `task_assigned` | `task_assigned:{taskId}:{assigneeId}:{task.updatedAt}:{userId}` |
| `task_due_today`, `task_due_soon`, `task_overdue` | `{type}:{taskId}:{task.dueAt}:{userId}` |
| `installment_due_soon`, `installment_overdue` | `{type}:{installmentId}:{installment.dueDate}:{userId}` |

- Because the due date is part of the key, a rescheduled task or edited installment notifies again (rule 5).
- Because the user is part of the key, the same installment notifies each recipient once.

### 12.4 `data` & `link` per type
**All the fields listed are required.** The frontend uses them to build the message.

| type | `data` | `link` |
|---|---|---|
| `task_assigned` | `taskId`, `taskTitle`, `clientId`, `clientName`, `dueAt`, `byName` (the assigner's name) | `/clients/{clientId}?tab=tasks` |
| `task_due_today` / `task_due_soon` / `task_overdue` | `taskId`, `taskTitle`, `clientId`, `clientName`, `dueAt` | `/clients/{clientId}?tab=tasks` |
| `installment_due_soon` / `installment_overdue` | `installmentId`, `number`, `amount` (remaining), `dueDate`, `clientId`, `clientName` | `/clients/{clientId}?tab=installments` |

How the frontend renders them. The backend does **not** send this text; it's shown for reference only:

| type | Arabic | English |
|---|---|---|
| `task_assigned` | أسند إليك {byName} متابعة: "{taskTitle}" مع {clientName} — {date} | {byName} assigned you a follow-up: "{taskTitle}" with {clientName} — {date} |
| `task_due_today` | لديك اليوم متابعة مع {clientName}: "{taskTitle}" الساعة {time} | Today you have a follow-up with {clientName}: "{taskTitle}" at {time} |
| `task_due_soon` | اقترب موعد المتابعة مع {clientName}: "{taskTitle}" الساعة {time} | Follow-up with {clientName} is coming up: "{taskTitle}" at {time} |
| `task_overdue` | متابعة متأخرة مع {clientName}: "{taskTitle}" | Overdue follow-up with {clientName}: "{taskTitle}" |
| `installment_due_soon` | قسط {clientName} بقيمة {amount} مستحق بتاريخ {dueDate} | {clientName}'s installment of {amount} is due on {dueDate} |
| `installment_overdue` | قسط {clientName} بقيمة {amount} متأخر منذ {dueDate} | {clientName}'s installment of {amount} is overdue since {dueDate} |

### 12.5 Scheduler (backend background job)
Run it **every 1–5 minutes**, for example with a cron job, a queue worker or Laravel's scheduler.
```text
now   = current time (Asia/Riyadh)
today = start of today (Asia/Riyadh)

for each task where status = 'pending':
    if   task.dueAt < now                        → type = task_overdue
    elif task.dueAt - now <= 60 minutes          → type = task_due_soon
    elif task.dueAt is today                     → type = task_due_today
    else continue
    insertIfNew(user = task.assignedTo, type, dedupeKey, data, link)     // skip if user is disabled

for each installment where paidAmount < amount:
    if   installment.dueDate < today             → type = installment_overdue
    elif installment.dueDate <= today + 3 days   → type = installment_due_soon
    else continue
    recipients = unique(active users in [client.assignedTo] + all active admins)
    for each user in recipients:
        insertIfNew(user, type, dedupeKey, data(amount = remaining), link)
```
Reference implementation: `src/mocks/notifier.js`.
- The fake API runs this logic **when notifications are requested**.
- The real backend must run it **on a schedule**, so reminders are created even when nobody has the app open.

### 12.6 Endpoints
| Method | Path | Response |
|---|---|---|
| GET | `/notifications` | Query: `unreadOnly=true`, `page`, `pageSize`. Paginated, newest first, **only the current user's**. **`meta.unreadCount` is required**: the bell badge uses it |
| GET | `/notifications/unread-count` | `{ count }`. Available for future use; the current UI reads `meta.unreadCount` instead |
| PATCH | `/notifications/:id/read` | The updated notification. `404` if it doesn't exist or isn't the current user's |
| POST | `/notifications/read-all` | `{ success: true }`. Marks all of the current user's notifications as read |

### 12.7 How the frontend uses them
- **Polling:** while a user is signed in, the frontend calls `GET /notifications?pageSize=15` **every 60 seconds**.
- **Bell:** the badge shows `meta.unreadCount`, and the dropdown lists the latest 8.
- **Toasts:** for every **new** unread notification (an id it hadn't seen in the previous poll), the frontend shows a toast, up to 3 per poll. There are no toasts on the first load.
- **Clicking a notification:** `PATCH /notifications/:id/read`, then navigate to its `link`.
- **"Mark all as read":** `POST /notifications/read-all`.
- **Notifications page:** `GET /notifications?unreadOnly=…&page=…&pageSize=20`.
- **Future option:** to make notifications instant, the backend can later push them over WebSocket or SSE. The response shape stays the same.

---

## 13. Calendar

### `GET /calendar/events`
Query:
- `from`*, `to`*: ISO dates for the visible range. `to` is exclusive.
- `assignedToId`: `me` is allowed. For installments it filters on the client's assigned employee.
- `kinds`: `task,installment` by default.
- `includeCompleted`: `true` by default. `false` hides done tasks and paid installments.

**Cancelled tasks are never returned.** Validation: `from` and `to` must be valid (`invalid_date`).

```json
{
  "data": [
    {
      "id": "task_t1", "kind": "task", "refId": "t1",
      "title": "متابعة رد العميل", "start": "2026-12-03T07:00:00.000Z", "allDay": false,
      "type": "call", "status": "pending", "isOverdue": false,
      "client": { ClientRef }, "assignedTo": { UserRef }
    },
    {
      "id": "installment_i3", "kind": "installment", "refId": "i3",
      "title": "عقد وحدة سكنية", "start": "2026-12-28", "allDay": true,
      "number": 3, "amount": 10000, "remainingAmount": 10000, "status": "pending",
      "client": { ClientRef }, "plan": { "id": "p1", "title": "…" }
    }
  ]
}
```
- The event `id` is `{kind}_{refId}`.
- For installments, `title` is the plan's title.
- When a task is dragged to a new date, the frontend calls `PATCH /tasks/:refId { dueAt }`.

---

## 14. Dashboard

### `GET /dashboard/summary?scope=mine|all`
- `mine` (default): tasks assigned to me, plus installments of clients assigned to me.
- `all`: everyone's.

```json
{
  "data": {
    "scope": "mine",
    "counts": { "clients": 8, "myClients": 4, "leads": 2,
                "todayTasks": 2, "overdueTasks": 1,
                "upcomingInstallments": 2, "overdueInstallments": 1 },
    "amounts": { "upcomingInstallments": 16000, "overdueInstallments": 10000 },
    "todayTasks":   [ Task ],
    "overdueTasks": [ Task ],
    "upcomingInstallments": [ Installment + client + plan ],
    "recentClients": [ Client ]
  }
}
```
- `todayTasks` and `overdueTasks` use the task scopes of §9. Max 8 each, sorted by `dueAt` asc.
- `upcomingInstallments` lists the overdue unpaid ones first, then unpaid ones due in the next 7 days. Max 8.
  - Its count and amount cover the next 7 days only. `amounts` are sums of `remainingAmount`.
- `recentClients` is the last 5 created.
- `counts.clients` and `counts.leads` always count every client, whatever the scope.

---

## 15. Data rules (cascades)

| When you delete… | also delete |
|---|---|
| a client | its notes, tasks, payment plans, installments, payments, attachments (**and the stored files**) and every notification whose `data.clientId` is the client |
| a task | its notifications (`data.taskId`). A note that created it stays |
| a note | nothing. Linked tasks stay, with `noteId = null` |
| a payment plan | its installments, payments and their notifications (`data.installmentId`) |
| an installment | its notifications. Not allowed if it has payments or is the plan's last one |
| a payment | nothing. Subtract its amount from the installment's `paidAmount` |
| a user | **not allowed**. Disable the user instead |

---

## 16. Suggested database

**Tables:**
- `users`
- `auth_tokens` (or JWT plus a revocation list)
- `clients`
- `client_contacts`
- `client_tags` (or a JSON or array column)
- `notes`
- `tasks`
- `payment_plans` (with `mode`)
- `installments` (with `note`)
- `payments`
- `attachments`
- `notifications`: `id`, `user_id`, `type`, `data` (JSON), `link`, `is_read`, `created_at`, and **`dedupe_key` (unique)**

**Recommended indexes:**
- `tasks(assigned_to_id, status, due_at)`
- `tasks(client_id, status)`
- `installments(client_id, due_date)`
- `installments(plan_id)`
- `notifications(user_id, is_read, created_at)`
- `notifications(dedupe_key)` (unique)
- `clients(name)`
- `clients(phone)`

---

## 17. Endpoint index (49 endpoints)

```
AUTH
POST   /auth/login                          public
POST   /auth/logout
GET    /auth/me
PATCH  /auth/me
POST   /auth/change-password

USERS
GET    /users/lookup                        any signed-in user
GET    /users                               admin
POST   /users                               admin
PATCH  /users/:id                           admin
PATCH  /users/:id/status                    admin
POST   /users/:id/reset-password            admin

CLIENTS
GET    /clients
GET    /clients/tags
GET    /clients/:id
POST   /clients
PATCH  /clients/:id
DELETE /clients/:id                         admin

NOTES
GET    /clients/:id/notes
POST   /clients/:id/notes
PATCH  /notes/:id
DELETE /notes/:id                           admin

TASKS (follow-ups)
GET    /tasks
GET    /tasks/counts
GET    /tasks/:id
POST   /tasks
PATCH  /tasks/:id
POST   /tasks/:id/complete
POST   /tasks/:id/cancel
DELETE /tasks/:id                           admin

PAYMENT PLANS & INSTALLMENTS
GET    /clients/:id/payment-plans
POST   /clients/:id/payment-plans           mode: auto | manual
PATCH  /payment-plans/:id
DELETE /payment-plans/:id                   admin
POST   /payment-plans/:id/installments
GET    /installments
PATCH  /installments/:id
DELETE /installments/:id                    admin
POST   /installments/:id/payments
DELETE /payments/:id                        admin

ATTACHMENTS
GET    /clients/:id/attachments
POST   /clients/:id/attachments             multipart
GET    /attachments/:id/download            binary
DELETE /attachments/:id                     admin

CALENDAR
GET    /calendar/events

NOTIFICATIONS
GET    /notifications
GET    /notifications/unread-count
PATCH  /notifications/:id/read
POST   /notifications/read-all

DASHBOARD
GET    /dashboard/summary
```
The background job (no endpoint) is the notifications scheduler. See §12.5.

---

## 18. Changelog

| Version | Changes |
|---|---|
| 1.1 | Custom payments (`mode: "manual"`) in payment plans; add or remove installments in an existing plan (`POST /payment-plans/:id/installments`, `DELETE /installments/:id`); `note` on installments; SAR currency and the Asia/Riyadh timezone; notification rules completed (active users only, cleanup on delete, de-duplication keys); full error and validation code lists |
| 1.0 | First version |
