import { forwardRef, useMemo, useState } from 'react'
import { Dropdown, Form } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'

/**
 * Styled replacement for <select>.
 *
 *   <AppSelect
 *     value={status}
 *     onChange={setStatus}                       // receives the value directly
 *     options={[{ value: 'lead', label: 'محتمل', icon: 'person', dot: '#0dcaf0', hint: '...' }]}
 *   />
 *
 * Props: placeholder, size ('sm'), isInvalid, disabled, searchable (auto when > 8 options),
 *        className, style, menuWidth, align ('start' | 'end').
 */

const Toggle = forwardRef(({ children, onClick, size, isInvalid, disabled, open, className = '', ...props }, ref) => (
  <button
    ref={ref}
    type="button"
    {...props}
    className={`${className} app-select-toggle form-select ${size === 'sm' ? 'form-select-sm' : ''} ${isInvalid ? 'is-invalid' : ''} ${open ? 'open' : ''}`}
    disabled={disabled}
    onClick={(e) => {
      e.preventDefault()
      onClick(e)
    }}
  >
    {children}
  </button>
))
Toggle.displayName = 'AppSelectToggle'

const POPPER_CONFIG = { modifiers: [{ name: 'offset', options: { offset: [0, 6] } }] }

function OptionContent({ option }) {
  return (
    <>
      {option.dot && <span className="app-select-dot" style={{ background: option.dot }} />}
      {option.icon && <i className={`bi bi-${option.icon} app-select-icon`} />}
      <span className="text-truncate">{option.label}</span>
    </>
  )
}

export default function AppSelect({
  value,
  onChange,
  options = [],
  placeholder,
  size,
  isInvalid,
  disabled,
  searchable,
  className = '',
  style,
  menuWidth,
  align = 'start',
  id,
}) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const showSearch = searchable ?? options.length > 8

  const selected = options.find((o) => String(o.value) === String(value ?? ''))
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? options.filter((o) => String(o.label).toLowerCase().includes(q)) : options
  }, [options, query])

  return (
    <Dropdown
      className={`app-select ${className}`}
      style={style}
      show={open}
      onToggle={(next) => {
        setOpen(next)
        if (!next) setQuery('')
      }}
      onSelect={(key) => {
        const option = options.find((o) => String(o.value) === key)
        if (option) onChange?.(option.value)
      }}
      align={align}
    >
      <Dropdown.Toggle as={Toggle} id={id} size={size} isInvalid={isInvalid} disabled={disabled} open={open}>
        {selected ? (
          <span className="app-select-value">
            <OptionContent option={selected} />
          </span>
        ) : (
          <span className="app-select-placeholder">{placeholder || t('common.select')}</span>
        )}
      </Dropdown.Toggle>

      <Dropdown.Menu
        className="app-select-menu"
        style={{ minWidth: menuWidth || '100%' }}
        popperConfig={POPPER_CONFIG}
      >
        {showSearch && (
          <div className="app-select-search">
            <i className="bi bi-search" />
            <Form.Control
              size="sm"
              autoFocus
              value={query}
              placeholder={t('common.search')}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key !== 'Escape' && e.key !== 'ArrowDown' && e.stopPropagation()}
            />
          </div>
        )}
        <div className="app-select-options">
          {filtered.length === 0 && <div className="app-select-empty">{t('common.noResults')}</div>}
          {filtered.map((o) => {
            const active = String(o.value) === String(value ?? '')
            return (
              <Dropdown.Item key={String(o.value)} eventKey={String(o.value)} active={active} as="button" type="button" className="app-select-item">
                <OptionContent option={o} />
                {o.hint && <span className="app-select-hint">{o.hint}</span>}
                {active && <i className="bi bi-check2 app-select-check" />}
              </Dropdown.Item>
            )
          })}
        </div>
      </Dropdown.Menu>
    </Dropdown>
  )
}
