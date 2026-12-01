/**
 * Page title card.
 *   <PageHeader icon="people" title="العملاء" subtitle="..." meta={<span>...</span>} actions={<Button/>} />
 * `children` is rendered above the title (e.g. a back link).
 */
export default function PageHeader({ icon, title, subtitle, meta, actions, children }) {
  return (
    <div className="page-header">
      <div className="page-header-main">
        {icon && (
          <span className="page-header-icon">
            <i className={`bi bi-${icon}`} />
          </span>
        )}
        <div className="min-w-0">
          {children}
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
          {meta && <div className="page-header-meta">{meta}</div>}
        </div>
      </div>
      {actions && <div className="page-header-actions">{actions}</div>}
    </div>
  )
}
