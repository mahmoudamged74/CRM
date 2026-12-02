/**
 * Avatar with a vector silhouette instead of initials.
 *  - person: head + shoulders filling the bottom of the shape
 *  - company: building with windows (rounded-square shape)
 * Each name gets a stable soft color tone (hash of the name) so lists are easy to scan.
 * Pass `tone="brand"` for the signed-in user (brand gradient, white icon).
 */

const TONES = ['teal', 'blue', 'violet', 'amber', 'rose', 'sky', 'olive', 'slate']

function toneFor(name = '') {
  let hash = 0
  for (const ch of name.trim()) hash = (hash * 31 + ch.codePointAt(0)) >>> 0
  return TONES[hash % TONES.length]
}

function PersonIcon() {
  return (
    <svg className="avatar-svg" viewBox="0 0 40 40" aria-hidden="true">
      <circle className="avatar-head" cx="20" cy="15.5" r="7" />
      <path className="avatar-body" d="M5.5 41c0-8.6 6.5-14.6 14.5-14.6S34.5 32.4 34.5 41z" />
    </svg>
  )
}

function CompanyIcon() {
  return (
    <svg className="avatar-svg company-svg" viewBox="0 0 40 40" aria-hidden="true">
      {/* side wing */}
      <rect className="avatar-body" x="23" y="16" width="9" height="16" rx="1.6" />
      {/* main tower */}
      <rect className="avatar-head" x="9" y="9" width="15" height="23" rx="2" />
      {/* windows */}
      <g className="avatar-windows">
        <rect x="12" y="12.5" width="3" height="3" rx="0.7" />
        <rect x="18" y="12.5" width="3" height="3" rx="0.7" />
        <rect x="12" y="18" width="3" height="3" rx="0.7" />
        <rect x="18" y="18" width="3" height="3" rx="0.7" />
        <rect x="26" y="19.5" width="3" height="2.6" rx="0.7" />
        <rect x="26" y="24.5" width="3" height="2.6" rx="0.7" />
        {/* door */}
        <rect x="14.5" y="25" width="4" height="7" rx="0.8" />
      </g>
      <rect className="avatar-ground" x="7" y="31.5" width="26" height="1.6" rx="0.8" />
    </svg>
  )
}

export default function Avatar({ name = '', company = false, size, tone, className = '' }) {
  const t = tone || toneFor(name)
  return (
    <span
      className={`avatar avatar-${t} ${company ? 'company' : ''} ${size === 'lg' ? 'avatar-lg' : ''} ${className}`}
      title={name || undefined}
      role="img"
      aria-label={name || undefined}
    >
      {company ? <CompanyIcon /> : <PersonIcon />}
    </span>
  )
}
