/**
 * Registers the "Saudi Riyal" font for the official riyal sign (U+20C1).
 * `unicodeRange` limits it to the sign only, so it can sit first in the
 * font stack (see app.css) without affecting any other character.
 * Font: @emran-alhaddad/saudi-riyal-font (OFL-1.1).
 */
import regularWoff2 from '@emran-alhaddad/saudi-riyal-font/fonts/regular/saudi_riyal.woff2?url'
import boldWoff2 from '@emran-alhaddad/saudi-riyal-font/fonts/bold/saudi_riyal.woff2?url'

const faces = [
  { url: regularWoff2, weight: '100 500' },
  { url: boldWoff2, weight: '600 900' },
]

if (typeof FontFace !== 'undefined') {
  faces.forEach(({ url, weight }) => {
    const face = new FontFace('Saudi Riyal', `url(${url}) format('woff2')`, {
      weight,
      style: 'normal',
      display: 'swap',
      unicodeRange: 'U+20C1, U+E900',
    })
    document.fonts.add(face)
    face.load().catch(() => {})
  })
}
