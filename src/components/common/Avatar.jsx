import { initials } from '@/utils/format'

export default function Avatar({ name, company = false, size, className = '' }) {
  return (
    <span className={`avatar ${company ? 'company' : ''} ${size === 'lg' ? 'avatar-lg' : ''} ${className}`}>
      {company ? <i className="bi bi-building" /> : initials(name)}
    </span>
  )
}
