import { useCallback, useEffect, useRef, useState } from 'react'
import { getErrorMessage } from '@/api/client'

/**
 * Runs an async API function and tracks { data, loading, error }.
 * Re-runs when `deps` change. Use `reload()` to refetch manually.
 *
 *   const { data, loading, error, reload } = useApi(() => clientsApi.get(id), [id])
 */
export function useApi(fn, deps = [], { enabled = true } = {}) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(enabled)
  const [error, setError] = useState(null)
  const fnRef = useRef(fn)
  fnRef.current = fn
  const requestId = useRef(0)

  const run = useCallback(async ({ silent = false } = {}) => {
    const id = ++requestId.current
    if (!silent) setLoading(true)
    setError(null)
    try {
      const result = await fnRef.current()
      if (id === requestId.current) setData(result)
      return result
    } catch (e) {
      if (id === requestId.current) setError(getErrorMessage(e))
      return null
    } finally {
      if (id === requestId.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (enabled) run()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, enabled])

  const reload = useCallback(() => run({ silent: true }), [run])

  return { data, setData, loading, error, reload }
}
