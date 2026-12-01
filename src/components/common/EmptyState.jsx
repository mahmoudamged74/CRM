export default function EmptyState({ icon = 'inbox', title, text, action, className = '' }) {
  return (
    <div className={`empty-state ${className}`}>
      <i className={`bi bi-${icon}`} />
      {title && <div className="fw-semibold text-body mb-1">{title}</div>}
      {text && <div className="small">{text}</div>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  )
}
