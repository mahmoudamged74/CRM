import { useEffect, useRef, useState } from 'react'
import { Form, ListGroup, Spinner, InputGroup, Button } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'
import { clientsApi } from '@/api'
import { useDebounce } from '@/hooks/useDebounce'

/** Searchable client picker. `value` = { id, name } | null */
export default function ClientSelect({ value, onChange, isInvalid, disabled }) {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const debounced = useDebounce(query, 300)
  const wrapRef = useRef(null)

  useEffect(() => {
    if (!open) return
    setLoading(true)
    clientsApi
      .list({ search: debounced, pageSize: 8, sort: 'name' })
      .then((res) => setResults(res.data))
      .catch(() => setResults([]))
      .finally(() => setLoading(false))
  }, [debounced, open])

  useEffect(() => {
    const close = (e) => wrapRef.current && !wrapRef.current.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  if (value) {
    return (
      <InputGroup>
        <Form.Control value={value.name} readOnly isInvalid={isInvalid} />
        {!disabled && (
          <Button variant="light" onClick={() => onChange(null)} aria-label={t('common.clear')}>
            <i className="bi bi-x-lg" />
          </Button>
        )}
      </InputGroup>
    )
  }

  return (
    <div className="position-relative" ref={wrapRef}>
      <Form.Control
        placeholder={t('clients.searchPlaceholder')}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => setOpen(true)}
        isInvalid={isInvalid}
        disabled={disabled}
      />
      {open && (
        <ListGroup className="client-search-results shadow-sm">
          {loading && (
            <ListGroup.Item className="text-center">
              <Spinner size="sm" />
            </ListGroup.Item>
          )}
          {!loading && results.length === 0 && (
            <ListGroup.Item className="small text-muted-2">{t('common.noResults')}</ListGroup.Item>
          )}
          {!loading &&
            results.map((c) => (
              <ListGroup.Item
                key={c.id}
                action
                onClick={() => {
                  onChange({ id: c.id, name: c.name })
                  setOpen(false)
                  setQuery('')
                }}
              >
                <i className={`bi ${c.type === 'company' ? 'bi-building' : 'bi-person'} me-2 text-muted-2`} />
                {c.name}
                <span className="small text-muted-2 ms-2" dir="ltr">
                  {c.phone}
                </span>
              </ListGroup.Item>
            ))}
        </ListGroup>
      )}
    </div>
  )
}
