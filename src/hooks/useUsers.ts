import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Profile } from '../types/database'

const PAGE_SIZE = 10

// Paginated, read-only directory of all profiles except the current user.
export function useUsers(currentUserId: string | undefined) {
  const [users, setUsers] = useState<Profile[]>([])
  const [page, setPage] = useState(0)
  const [count, setCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!currentUserId) return
    let cancelled = false

    const load = async () => {
      setLoading(true)
      const from = page * PAGE_SIZE
      const to = from + PAGE_SIZE - 1

      const { data, error, count } = await supabase
        .from('profiles')
        .select('*', { count: 'exact' })
        .neq('id', currentUserId)
        .order('created_at', { ascending: false })
        .range(from, to)

      if (cancelled) return
      if (error) setError(error.message)
      else {
        setUsers(data ?? [])
        setCount(count ?? 0)
      }
      setLoading(false)
    }

    load()
    return () => {
      cancelled = true
    }
  }, [currentUserId, page])

  const pageCount = Math.max(1, Math.ceil(count / PAGE_SIZE))

  return {
    users,
    loading,
    error,
    page,
    pageCount,
    total: count,
    pageSize: PAGE_SIZE,
    nextPage: () => setPage((p) => (p + 1 < pageCount ? p + 1 : p)),
    prevPage: () => setPage((p) => (p > 0 ? p - 1 : p)),
  }
}
