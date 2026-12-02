import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@/i18n'
import '@fontsource/ibm-plex-sans-arabic/400.css'
import '@fontsource/ibm-plex-sans-arabic/500.css'
import '@fontsource/ibm-plex-sans-arabic/600.css'
import '@fontsource/ibm-plex-sans-arabic/700.css'
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/inter/700.css'
import 'bootstrap-icons/font/bootstrap-icons.css'
import 'react-toastify/dist/ReactToastify.css'
import '@/styles/app.css'
import '@/styles/riyal'
import App from './App'
import { isChunkLoadError, reloadForNewVersion } from './routes/lazyPage'

// Vite fires this when a preloaded chunk/CSS of a lazy page fails (usually a new deploy):
// reload once to get the latest version instead of breaking the page.
window.addEventListener('vite:preloadError', (event) => {
  if (reloadForNewVersion()) event.preventDefault()
})

async function enableMocking() {
  // Clean up the MSW service worker registered by older builds (not used anymore)
  navigator.serviceWorker
    ?.getRegistrations()
    .then((regs) => regs.forEach((r) => r.active?.scriptURL.includes('mockServiceWorker') && r.unregister()))
    .catch(() => {})

  if (import.meta.env.VITE_USE_MOCK_API !== 'true') return
  // Fake API: requests are answered in-process by the MSW handlers (see src/mocks/adapter.js)
  const [{ mockAdapter }, { default: http }] = await Promise.all([import('./mocks/adapter'), import('./api/client')])
  http.defaults.adapter = mockAdapter
}

function render() {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

enableMocking()
  .catch((error) => {
    // never leave a blank page: reload for a new version, otherwise render anyway
    if (isChunkLoadError(error) && reloadForNewVersion()) return new Promise(() => {})
    console.error('[mock api] failed to start', error)
  })
  .then(render)
