import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Button, Card, Form, Modal } from 'react-bootstrap'
import Segmented from '@/components/common/Segmented'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'
import dayjs from 'dayjs'
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid'
import timeGridPlugin from '@fullcalendar/timegrid'
import listPlugin from '@fullcalendar/list'
import interactionPlugin from '@fullcalendar/interaction'
import arLocale from '@fullcalendar/core/locales/ar'
import { calendarApi, tasksApi } from '@/api'
import { getErrorMessage } from '@/api/client'
import { useAuth } from '@/context/AuthContext'
import { TASK_TYPE_ICON } from '@/utils/constants'
import { formatDate, formatDateTime, formatMoney, toDateTimeInput } from '@/utils/format'
import PageHeader from '@/components/common/PageHeader'
import UserSelect from '@/components/common/UserSelect'
import { InstallmentStatusBadge, TaskStatusBadge } from '@/components/common/Badges'
import TaskFormModal from '@/components/tasks/TaskFormModal'
import CompleteTaskModal from '@/components/tasks/CompleteTaskModal'
import PaymentModal from '@/components/installments/PaymentModal'

const COLORS = {
  task: '#0f6e66',
  taskPayment: '#b7791f',
  taskOverdue: '#c0392b',
  taskDone: '#9aa8a5',
  installment: '#d97706',
  installmentOverdue: '#b42318',
  installmentPaid: '#2f9e44',
}

function eventColor(e) {
  if (e.kind === 'task') {
    if (e.status === 'done') return COLORS.taskDone
    if (e.isOverdue) return COLORS.taskOverdue
    return e.type === 'payment' ? COLORS.taskPayment : COLORS.task
  }
  if (e.status === 'paid') return COLORS.installmentPaid
  if (e.status === 'overdue') return COLORS.installmentOverdue
  return COLORS.installment
}

const arabicLatinDigits = { ...arLocale, code: 'ar-u-nu-latn' }

export default function CalendarPage() {
  const { t, i18n } = useTranslation()
  const { isAdmin } = useAuth()
  const calendarRef = useRef(null)
  const wrapRef = useRef(null)
  const [assignee, setAssignee] = useState('me')
  const [kinds, setKinds] = useState({ task: true, installment: true })
  const [selected, setSelected] = useState(null)
  const [newTaskDefaults, setNewTaskDefaults] = useState(null)
  const [completing, setCompleting] = useState(null)
  const [paying, setPaying] = useState(null)
  const isMobile = window.matchMedia('(max-width: 767.98px)').matches
  const rtl = i18n.language === 'ar'

  const fetchEvents = useCallback(
    (info, success, failure) => {
      const kindsParam = Object.keys(kinds).filter((k) => kinds[k]).join(',')
      if (!kindsParam) return success([])
      calendarApi
        .events({ from: info.start.toISOString(), to: info.end.toISOString(), assignedToId: assignee || undefined, kinds: kindsParam })
        .then((res) =>
          success(
            res.data.map((e) => {
              const color = eventColor(e)
              const title =
                e.kind === 'task'
                  ? `${e.title} — ${e.client?.name || ''}`
                  : `${e.client?.name || ''}: ${formatMoney(e.status === 'paid' ? e.amount : e.remainingAmount)}`
              return {
                id: e.id,
                title,
                start: e.start,
                allDay: e.allDay,
                backgroundColor: color,
                borderColor: color,
                editable: e.kind === 'task' && e.status === 'pending',
                extendedProps: e,
              }
            }),
          ),
        )
        .catch((err) => {
          toast.error(getErrorMessage(err))
          failure(err)
        })
    },
    [assignee, kinds],
  )

  // Keep the calendar sized to its container (sidebar/layout changes don't fire window resize)
  useEffect(() => {
    const el = wrapRef.current
    if (!el || typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver(() => calendarRef.current?.getApi().updateSize())
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const refetch = () => calendarRef.current?.getApi().refetchEvents()

  const onEventDrop = async ({ event, revert }) => {
    const e = event.extendedProps
    try {
      await tasksApi.update(e.refId, { dueAt: event.start.toISOString() })
      toast.success(t('calendar.rescheduled'))
      refetch()
    } catch (err) {
      revert()
      toast.error(getErrorMessage(err))
    }
  }

  const onDateClick = ({ date, allDay }) => {
    const due = allDay ? dayjs(date).hour(10).minute(0) : dayjs(date)
    setNewTaskDefaults({ dueAt: toDateTimeInput(due.toISOString()) })
  }

  const legend = useMemo(
    () => [
      [COLORS.task, t('calendar.legend.task')],
      [COLORS.taskPayment, t('calendar.legend.paymentTask')],
      [COLORS.taskOverdue, t('calendar.legend.overdue')],
      [COLORS.installment, t('calendar.legend.installment')],
      [COLORS.installmentPaid, t('calendar.legend.paid')],
    ],
    [t],
  )

  const sel = selected?.extendedProps

  return (
    <>
      <PageHeader
        icon="calendar3"
        title={t('calendar.title')}
        subtitle={t('calendar.subtitle')}
        actions={
          <Button onClick={() => setNewTaskDefaults({})}>
            <i className="bi bi-plus-lg me-1" />
            {t('tasks.add')}
          </Button>
        }
      />

      <Card className="calendar-card">
        <Card.Body className="border-bottom d-flex flex-wrap align-items-center gap-3">
          <Segmented
            value={assignee === 'me' ? 'me' : 'all'}
            onChange={(v) => setAssignee(v === 'me' ? 'me' : '')}
            options={[
              { value: 'me', label: t('calendar.mine'), icon: 'person' },
              { value: 'all', label: t('calendar.everyone'), icon: 'people' },
            ]}
          />
          {isAdmin && assignee !== 'me' && (
            <UserSelect size="sm" style={{ width: '11.25rem' }} value={assignee} onChange={setAssignee} allowEmpty emptyLabel={t('calendar.allEmployees')} />
          )}
          <Form.Check
            inline
            id="k-task"
            label={t('calendar.showTasks')}
            checked={kinds.task}
            onChange={(e) => setKinds((k) => ({ ...k, task: e.target.checked }))}
          />
          <Form.Check
            inline
            id="k-inst"
            label={t('calendar.showInstallments')}
            checked={kinds.installment}
            onChange={(e) => setKinds((k) => ({ ...k, installment: e.target.checked }))}
          />
          <div className="ms-lg-auto d-flex flex-wrap gap-3 small text-muted-2">
            {legend.map(([color, label]) => (
              <span key={label}>
                <span className="legend-dot" style={{ background: color }} />
                {label}
              </span>
            ))}
          </div>
        </Card.Body>
        <Card.Body ref={wrapRef}>
          <FullCalendar
            ref={calendarRef}
            plugins={[dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin]}
            initialView={isMobile ? 'listWeek' : 'dayGridMonth'}
            headerToolbar={{
              start: 'prev,next today',
              center: 'title',
              end: isMobile ? 'listWeek,dayGridMonth' : 'dayGridMonth,timeGridWeek,timeGridDay,listWeek',
            }}
            locale={rtl ? arabicLatinDigits : 'en-gb'}
            direction={rtl ? 'rtl' : 'ltr'}
            firstDay={0}
            height="auto"
            dayMaxEvents={3}
            nowIndicator
            events={fetchEvents}
            eventClick={({ event }) => setSelected(event)}
            dateClick={onDateClick}
            eventDrop={onEventDrop}
            eventTimeFormat={{ hour: 'numeric', minute: '2-digit', meridiem: 'short' }}
            slotMinTime="07:00:00"
            slotMaxTime="23:00:00"
            buttonText={{
              today: t('calendar.today'),
              month: t('calendar.month'),
              week: t('calendar.week'),
              day: t('calendar.day'),
              list: t('calendar.list'),
            }}
            noEventsContent={t('calendar.noEvents')}
          />
          <div className="small text-muted-2 mt-2">
            <i className="bi bi-info-circle me-1" />
            {t('calendar.hint')}
          </div>
        </Card.Body>
      </Card>

      {/* Event details */}
      <Modal show={!!selected} onHide={() => setSelected(null)} centered>
        {sel && (
          <>
            <Modal.Header closeButton>
              <Modal.Title className="d-flex align-items-center gap-2">
                <i className={`bi bi-${sel.kind === 'task' ? TASK_TYPE_ICON[sel.type] : 'cash-coin'} text-primary`} />
                {sel.kind === 'task' ? t(`tasks.types.${sel.type}`) : t('installments.installment')}
              </Modal.Title>
            </Modal.Header>
            <Modal.Body>
              {sel.kind === 'task' ? (
                <>
                  <div className="fw-semibold fs-6 mb-2">{sel.title}</div>
                  <div className="mb-2">
                    <TaskStatusBadge task={sel} />
                  </div>
                  <div className="small text-muted-2">
                    <div><i className="bi bi-clock me-1" />{formatDateTime(sel.start)}</div>
                    <div><i className="bi bi-person-badge me-1" />{sel.assignedTo?.name}</div>
                  </div>
                </>
              ) : (
                <>
                  <div className="fw-semibold fs-6 mb-1">{sel.plan?.title}</div>
                  <div className="small text-muted-2 mb-2">
                    {sel.number === 0 ? t('installments.downPayment') : t('installments.installmentNo', { number: sel.number })} ·{' '}
                    {formatDate(sel.start)}
                  </div>
                  <InstallmentStatusBadge status={sel.status} />
                  <div className="mt-2">
                    {t('installments.remaining')}: <strong>{formatMoney(sel.remainingAmount)}</strong>
                    <span className="text-muted-2"> / {formatMoney(sel.amount)}</span>
                  </div>
                </>
              )}
              <hr />
              <Link to={`/clients/${sel.client?.id}?tab=${sel.kind === 'task' ? 'tasks' : 'installments'}`} className="d-flex align-items-center gap-2 text-decoration-none">
                <i className="bi bi-person-circle" />
                {sel.client?.name}
                <i className="bi bi-chevron-right small flip-rtl ms-auto" />
              </Link>
            </Modal.Body>
            <Modal.Footer>
              {sel.kind === 'task' && sel.status === 'pending' && (
                <Button
                  variant="success"
                  onClick={() => {
                    setCompleting({ id: sel.refId, title: sel.title, type: sel.type, dueAt: sel.start, client: sel.client, assignedTo: sel.assignedTo })
                    setSelected(null)
                  }}
                >
                  <i className="bi bi-check2 me-1" />
                  {t('tasks.done')}
                </Button>
              )}
              {sel.kind === 'installment' && sel.status !== 'paid' && (
                <Button
                  variant="success"
                  onClick={() => {
                    setPaying({
                      id: sel.refId,
                      number: sel.number,
                      isDownPayment: sel.number === 0,
                      amount: sel.amount,
                      paidAmount: sel.amount - sel.remainingAmount,
                      remainingAmount: sel.remainingAmount,
                      dueDate: sel.start,
                      client: sel.client,
                    })
                    setSelected(null)
                  }}
                >
                  <i className="bi bi-cash me-1" />
                  {t('installments.recordPayment')}
                </Button>
              )}
              <Button variant="light" onClick={() => setSelected(null)}>
                {t('common.close')}
              </Button>
            </Modal.Footer>
          </>
        )}
      </Modal>

      <TaskFormModal show={!!newTaskDefaults} defaults={newTaskDefaults} onHide={() => setNewTaskDefaults(null)} onSaved={refetch} />
      <CompleteTaskModal show={!!completing} task={completing} onHide={() => setCompleting(null)} onDone={refetch} />
      <PaymentModal show={!!paying} installment={paying} clientName={paying?.client?.name} onHide={() => setPaying(null)} onPaid={refetch} />
    </>
  )
}
