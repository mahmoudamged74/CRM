import { Pagination } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'

export default function AppPagination({ meta, onChange }) {
  const { t } = useTranslation()
  if (!meta || meta.totalPages <= 1) return null
  const { page, totalPages, total, pageSize } = meta
  const from = (page - 1) * pageSize + 1
  const to = Math.min(page * pageSize, total)

  const pages = []
  for (let p = Math.max(1, page - 2); p <= Math.min(totalPages, page + 2); p++) pages.push(p)

  return (
    <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 px-3 py-3 border-top">
      <span className="small text-muted-2">{t('common.showingRange', { from, to, total })}</span>
      <Pagination size="sm" className="mb-0">
        <Pagination.Prev disabled={page === 1} onClick={() => onChange(page - 1)}>
          <i className="bi bi-chevron-left flip-rtl" />
        </Pagination.Prev>
        {pages.map((p) => (
          <Pagination.Item key={p} active={p === page} onClick={() => onChange(p)}>
            {p}
          </Pagination.Item>
        ))}
        <Pagination.Next disabled={page === totalPages} onClick={() => onChange(page + 1)}>
          <i className="bi bi-chevron-right flip-rtl" />
        </Pagination.Next>
      </Pagination>
    </div>
  )
}
