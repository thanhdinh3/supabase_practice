import { useState } from 'react'
import { supabase } from '../lib/supabase'

type StatsResult = {
  total: number
  todo: number
  in_progress: number
  done: number
  completion_rate: number
}

// Calls the `task-stats` Edge Function, which aggregates the caller's tasks
// server-side using the service role (auth context is passed via the JWT).
export function Stats() {
  const [stats, setStats] = useState<StatsResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadStats = async () => {
    setLoading(true)
    setError(null)
    const { data, error } = await supabase.functions.invoke<StatsResult>('task-stats')
    if (error) setError(error.message)
    else setStats(data)
    setLoading(false)
  }

  return (
    <div className="stats">
      <button onClick={loadStats} disabled={loading}>
        {loading ? 'Crunching…' : 'Get stats (Edge Function)'}
      </button>
      {error && <p className="message">{error}</p>}
      {stats && (
        <div className="stats-grid">
          <span>Total: {stats.total}</span>
          <span>To do: {stats.todo}</span>
          <span>In progress: {stats.in_progress}</span>
          <span>Done: {stats.done}</span>
          <span>Completion: {Math.round(stats.completion_rate * 100)}%</span>
        </div>
      )}
    </div>
  )
}
