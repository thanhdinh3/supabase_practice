import { useState } from 'react'
import { supabase } from '../lib/supabase'

export type CommunityStats = {
  totalUsers: number
  totalTasks: number
  totalCompleted: number
  leaderboard: { name: string; completed: number }[]
}

// Lazily invokes the `community-stats` Edge Function (app-wide aggregation that
// the client itself cannot compute, because RLS limits it to its own rows).
export function useCommunityStats() {
  const [stats, setStats] = useState<CommunityStats | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    setError(null)
    const { data, error } = await supabase.functions.invoke<CommunityStats>('community-stats')
    if (error) setError(error.message)
    else setStats(data)
    setLoading(false)
  }

  return { stats, loading, error, load }
}
