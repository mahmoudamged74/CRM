import { lazy } from 'react'

const RELOAD_KEY = 'wasl_chunk_reload_at'
const RELOAD_COOLDOWN_MS = 15_000

/** True for errors thrown when a code-split chunk can't be loaded (e.g. removed by a new deploy). */
export function isChunkLoadError(error) {
  const msg = String(error?.message || error || '')
  return /dynamically imported module|Importing a module script failed|error loading dynamically imported module|Loading chunk|ChunkLoadError|Unable to preload CSS/i.test(
    msg,
  )
}

/**
 * Reloads the page once to pick up the latest deploy.
 * A cooldown prevents reload loops if the chunk is genuinely broken.
 * Returns true when a reload was triggered.
 */
export function reloadForNewVersion() {
  const last = Number(sessionStorage.getItem(RELOAD_KEY) || 0)
  if (Date.now() - last < RELOAD_COOLDOWN_MS) return false
  sessionStorage.setItem(RELOAD_KEY, String(Date.now()))
  window.location.reload()
  return true
}

/**
 * `React.lazy` with recovery: if the page chunk fails to load because a new
 * version was deployed, reload once instead of crashing to a white screen.
 * The factory is exposed as `.preload()` so pages can be fetched ahead of time.
 */
export function lazyPage(factory) {
  const load = () =>
    factory().catch((error) => {
      if (isChunkLoadError(error) && reloadForNewVersion()) {
        return new Promise(() => {}) // keep suspending while the page reloads
      }
      throw error
    })
  const Component = lazy(load)
  Component.preload = () => factory().catch(() => {})
  return Component
}
