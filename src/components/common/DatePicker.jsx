import { forwardRef, useMemo, useState } from 'react'
import { Dropdown } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'
import dayjs from 'dayjs'
import { intlLocale } from '@/utils/format'

/**
 * Styled date / date-time picker (replaces the browser's native picker).
 *
 *   <DatePicker value="2026-12-03" onChange={setDate} />                       // mode="date"  → "YYYY-MM-DD"
 *   <DatePicker mode="datetime" value="2026-12-03T10:00" onChange={setDueAt} /> // → "YYYY-MM-DDTHH:mm"
 *
 * Same value formats as <input type="date|datetime-local">, so it's a drop-in replacement.
 * The week starts on Sunday (Saudi Arabia).
 */

const POPPER = {
  modifiers: [
    { name: 'offset', options: { offset: [0, 6] } },
    // open upwards when there's no room below, and stay inside the viewport
    { name: 'flip', options: { fallbackPlacements: ['top-start', 'top-end', 'bottom-end'], padding: 8 } },
    { name: 'preventOverflow', options: { padding: 8, altAxis: true } },
  ],
}
const TIME_PRESETS = [9, 11, 13, 15, 17, 19]
const MINUTE_STEP = 5

const Toggle = forwardRef(({ children, onClick, isInvalid, disabled, open, className = '', ...props }, ref) => (
  <button
    ref={ref}
    type="button"
    {...props}
    disabled={disabled}
    className={`${className} dp-toggle form-control ${isInvalid ? 'is-invalid' : ''} ${open ? 'open' : ''}`}
    onClick={(e) => {
      e.preventDefault()
      onClick(e)
    }}
  >
    {children}
  </button>
))
Toggle.displayName = 'DatePickerToggle'

function Stepper({ value, onUp, onDown, label }) {
  return (
    <div className="dp-stepper" aria-label={label}>
      <button type="button" onClick={onUp} aria-label="+">
        <i className="bi bi-chevron-up" />
      </button>
      <span className="dp-stepper-value">{value}</span>
      <button type="button" onClick={onDown} aria-label="−">
        <i className="bi bi-chevron-down" />
      </button>
    </div>
  )
}

export default function DatePicker({
  value,
  onChange,
  mode = 'date',
  isInvalid,
  disabled,
  placeholder,
  id,
  align = 'start',
  clearable = false,
}) {
  const { t } = useTranslation()
  const withTime = mode === 'datetime'
  const selected = value && dayjs(value).isValid() ? dayjs(value) : null
  const [open, setOpen] = useState(false)
  const [view, setView] = useState(() => (selected || dayjs()).startOf('month'))
  const locale = intlLocale()

  const emit = (d) => onChange?.(d ? d.format(withTime ? 'YYYY-MM-DDTHH:mm' : 'YYYY-MM-DD') : '')

  /** keep the current time when picking another day (default 10:00 for a new value) */
  const withCurrentTime = (day) => {
    const base = selected || dayjs().hour(10).minute(0)
    return day.hour(base.hour()).minute(base.minute()).second(0)
  }

  const pickDay = (day) => {
    emit(withCurrentTime(day))
    if (!withTime) setOpen(false)
  }

  const quick = (offsetDays) => {
    const day = dayjs().add(offsetDays, 'day').startOf('day')
    setView(day.startOf('month'))
    pickDay(day)
  }

  const setTime = (hour, minute) => {
    const base = selected || dayjs().startOf('day')
    emit(base.hour(hour).minute(minute).second(0))
  }

  // ---------- calendar grid (only the weeks of this month, Sunday first) ----------
  const days = useMemo(() => {
    const first = view.startOf('month')
    const start = first.day(0)
    const weeks = Math.ceil((first.day() + view.daysInMonth()) / 7)
    return Array.from({ length: weeks * 7 }, (_, i) => start.add(i, 'day'))
  }, [view])
  const weekdays = t('datepicker.weekdays', { returnObjects: true })
  const monthTitle = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(view.toDate())

  // ---------- display text (compact: the weekday is shown in the menu footer) ----------
  const display = selected
    ? new Intl.DateTimeFormat(locale, {
        ...(withTime ? {} : { weekday: 'short' }),
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        ...(withTime ? { hour: 'numeric', minute: '2-digit' } : {}),
      }).format(selected.toDate())
    : null

  /** full label with weekday for the menu footer */
  const fullLabel = selected
    ? new Intl.DateTimeFormat(locale, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        ...(withTime ? { hour: 'numeric', minute: '2-digit' } : { year: 'numeric' }),
      }).format(selected.toDate())
    : null

  const timeLabel = (h) =>
    new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }).format(dayjs().hour(h).minute(0).toDate())

  // time parts
  const hour = selected ? selected.hour() : 10
  const minute = selected ? selected.minute() : 0
  const hour12 = hour % 12 || 12
  const isPm = hour >= 12
  const pad = (n) => String(n).padStart(2, '0')

  return (
    <Dropdown
      className="dp"
      show={open}
      autoClose="outside"
      align={align}
      onToggle={(next) => {
        if (next) setView((selected || dayjs()).startOf('month'))
        setOpen(next)
      }}
    >
      <Dropdown.Toggle as={Toggle} id={id} isInvalid={isInvalid} disabled={disabled} open={open}>
        <i className={`bi ${withTime ? 'bi-calendar2-week' : 'bi-calendar3'} dp-toggle-icon`} />
        <span className={`dp-toggle-text ${display ? '' : 'placeholder-text'}`}>
          {display || placeholder || (withTime ? t('datepicker.selectDateTime') : t('datepicker.selectDate'))}
        </span>
        {clearable && selected && !disabled && (
          <span
            role="button"
            tabIndex={-1}
            className="dp-clear"
            onClick={(e) => {
              e.stopPropagation()
              emit(null)
            }}
            aria-label={t('datepicker.clear')}
          >
            <i className="bi bi-x-lg" />
          </span>
        )}
      </Dropdown.Toggle>

      <Dropdown.Menu className={`dp-menu ${withTime ? 'with-time' : ''}`} popperConfig={POPPER}>
        <div className="dp-body">
          <div className="dp-cal">
            {/* quick picks */}
            <div className="dp-quick">
              <button type="button" onClick={() => quick(0)}>
                {t('datepicker.today')}
              </button>
              <button type="button" onClick={() => quick(1)}>
                {t('datepicker.tomorrow')}
              </button>
              <button type="button" onClick={() => quick(7)}>
                {t('datepicker.nextWeek')}
              </button>
            </div>

            {/* month navigation */}
            <div className="dp-head">
              <button
                type="button"
                className="dp-nav"
                onClick={() => setView((v) => v.subtract(1, 'month'))}
                aria-label={t('datepicker.prevMonth')}
              >
                <i className="bi bi-chevron-left flip-rtl" />
              </button>
              <span className="dp-title">{monthTitle}</span>
              <button
                type="button"
                className="dp-nav"
                onClick={() => setView((v) => v.add(1, 'month'))}
                aria-label={t('datepicker.nextMonth')}
              >
                <i className="bi bi-chevron-right flip-rtl" />
              </button>
            </div>

            {/* calendar */}
            <div className="dp-grid" role="grid">
              {weekdays.map((w, i) => (
                <span key={i} className="dp-weekday">
                  {w}
                </span>
              ))}
              {days.map((d) => {
                const outside = d.month() !== view.month()
                const isToday = d.isSame(dayjs(), 'day')
                const isSelected = selected && d.isSame(selected, 'day')
                const weekend = d.day() === 5 || d.day() === 6
                return (
                  <button
                    key={d.format('YYYY-MM-DD')}
                    type="button"
                    className={`dp-day ${outside ? 'outside' : ''} ${isToday ? 'today' : ''} ${isSelected ? 'selected' : ''} ${weekend ? 'weekend' : ''}`}
                    onClick={() => pickDay(d)}
                    aria-pressed={!!isSelected}
                    aria-label={d.format('YYYY-MM-DD')}
                  >
                    {new Intl.NumberFormat(locale).format(d.date())}
                  </button>
                )
              })}
            </div>
          </div>

          {/* time */}
          {withTime && (
            <div className="dp-time">
              <span className="dp-time-label">
                <i className="bi bi-clock" />
                {t('datepicker.time')}
              </span>
              <div className="dp-time-controls" dir="ltr">
                <Stepper
                  label={t('datepicker.hour')}
                  value={pad(hour12)}
                  onUp={() => setTime((hour + 1) % 24, minute)}
                  onDown={() => setTime((hour + 23) % 24, minute)}
                />
                <span className="dp-colon">:</span>
                <Stepper
                  label={t('datepicker.minute')}
                  value={pad(minute)}
                  onUp={() => setTime(hour, (Math.floor(minute / MINUTE_STEP) * MINUTE_STEP + MINUTE_STEP) % 60)}
                  onDown={() => setTime(hour, (Math.ceil(minute / MINUTE_STEP) * MINUTE_STEP - MINUTE_STEP + 60) % 60)}
                />
                <div className="dp-period">
                  <button type="button" className={!isPm ? 'active' : ''} onClick={() => isPm && setTime(hour - 12, minute)}>
                    {t('datepicker.am')}
                  </button>
                  <button type="button" className={isPm ? 'active' : ''} onClick={() => !isPm && setTime(hour + 12, minute)}>
                    {t('datepicker.pm')}
                  </button>
                </div>
              </div>
              <div className="dp-presets">
                {TIME_PRESETS.map((h) => (
                  <button
                    key={h}
                    type="button"
                    className={hour === h && minute === 0 ? 'active' : ''}
                    onClick={() => setTime(h, 0)}
                  >
                    {timeLabel(h)}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* footer */}
        <div className="dp-foot">
          {clearable ? (
            <button type="button" className="dp-link" onClick={() => emit(null)}>
              {t('datepicker.clear')}
            </button>
          ) : (
            <span className="dp-foot-hint">{selected ? fullLabel : ''}</span>
          )}
          <button type="button" className="btn btn-primary btn-sm dp-done" onClick={() => setOpen(false)}>
            {t('datepicker.done')}
          </button>
        </div>
      </Dropdown.Menu>
    </Dropdown>
  )
}
