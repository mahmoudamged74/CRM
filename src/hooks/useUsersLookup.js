import { useEffect, useState } from 'react'
import { usersApi } from '@/api'

let cache = null

/** Active users list for "assigned to" dropdowns (cached for the session). */
export function useUsersLookup() {
  const [users, setUsers] = useState(cache || [])
  useEffect(() => {
    if (cache) return
    usersApi
      .lookup()
      .then((res) => {
        cache = res.data
        setUsers(res.data)
      })
      .catch(() => {})
  }, [])
  return users
}

export const clearUsersLookup = () => {
  cache = null
}
