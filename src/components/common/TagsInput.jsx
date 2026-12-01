import { useState } from 'react'
import { Form } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'

export default function TagsInput({ value = [], onChange, suggestions = [] }) {
  const { t } = useTranslation()
  const [text, setText] = useState('')

  const add = (raw) => {
    const tag = raw.trim()
    if (tag && !value.includes(tag)) onChange([...value, tag])
    setText('')
  }

  return (
    <div>
      <Form.Control
        value={text}
        list="tags-suggestions"
        placeholder={t('clients.tagsPlaceholder')}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault()
            add(text)
          } else if (e.key === 'Backspace' && !text && value.length) {
            onChange(value.slice(0, -1))
          }
        }}
        onBlur={() => text && add(text)}
      />
      <datalist id="tags-suggestions">
        {suggestions
          .filter((s) => !value.includes(s))
          .map((s) => (
            <option key={s} value={s} />
          ))}
      </datalist>
      {value.length > 0 && (
        <div className="d-flex flex-wrap gap-1 mt-2">
          {value.map((tag) => (
            <span key={tag} className="tag-chip">
              {tag}
              <button type="button" onClick={() => onChange(value.filter((x) => x !== tag))} aria-label={t('common.remove')}>
                <i className="bi bi-x" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
