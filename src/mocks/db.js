/**
 * Fake database for the mock API.
 * Data is persisted in localStorage so it survives page reloads.
 * Uploaded files are stored in IndexedDB (see handlers/attachments.js).
 */
import { buildSeed } from './seed'
import { uuid } from '@/utils/id'

// bump the version when the seed data changes → browsers reload fresh demo data
const KEY = 'wasl_mock_db_v4'
const OLD_KEYS = ['wasl_mock_db_v1', 'wasl_mock_db_v2', 'wasl_mock_db_v3']
OLD_KEYS.forEach((k) => localStorage.removeItem(k))

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    /* ignore corrupted data */
  }
  const seed = buildSeed()
  localStorage.setItem(KEY, JSON.stringify(seed))
  return seed
}

export const db = load()

export function persist() {
  localStorage.setItem(KEY, JSON.stringify(db))
}

export function resetDb() {
  localStorage.removeItem(KEY)
}

export const uid = uuid

export const now = () => new Date().toISOString()

// Expose a reset helper in the console during development: `__waslResetMock()`
if (typeof window !== 'undefined') {
  window.__waslResetMock = () => {
    resetDb()
    window.location.reload()
  }
}
