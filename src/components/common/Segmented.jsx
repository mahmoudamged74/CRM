/**
 * Segmented control (pill toggle) — used for small view switches (mine / all ...).
 *   <Segmented value={scope} onChange={setScope} options={[{ value: 'mine', label: 'الخاص بي', icon: 'person' }]} />
 */
export default function Segmented({ value, onChange, options, className = '' }) {
  return (
    <div className={`segmented ${className}`} role="tablist">
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={String(o.value)}
            type="button"
            role="tab"
            aria-selected={active}
            className={`segmented-item ${active ? 'active' : ''}`}
            onClick={() => !active && onChange(o.value)}
          >
            {o.icon && <i className={`bi bi-${o.icon}`} />}
            <span>{o.label}</span>
          </button>
        )
      })}
    </div>
  )
}
