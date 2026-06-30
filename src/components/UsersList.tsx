import { useUsers } from '../hooks/useUsers'
import { useCommunityStats } from '../hooks/useCommunityStats'

export function UsersList({ userId }: { userId: string }) {
  const { users, loading, error, page, pageCount, total, prevPage, nextPage } = useUsers(userId)
  const { stats, loading: statsLoading, error: statsError, load } = useCommunityStats()

  return (
    <div className="users">
      <div className="stats">
        <div className="users-header">
          <h2>Community</h2>
          <button onClick={load} disabled={statsLoading}>
            {statsLoading ? 'Loading…' : stats ? 'Refresh' : 'Load community stats'}
          </button>
        </div>
        <p className="muted">
          App-wide totals across all users — computed by the{' '}
          <code>community-stats</code> Edge Function (service-role), not the browser.
        </p>
        {statsError && <p className="message error">{statsError}</p>}
        {stats && (
          <>
            <div className="stats-grid">
              <span>Users: {stats.totalUsers}</span>
              <span>Tasks: {stats.totalTasks}</span>
              <span>Completed: {stats.totalCompleted}</span>
            </div>
            {stats.leaderboard.length > 0 && (
              <ol className="leaderboard">
                {stats.leaderboard.map((entry, i) => (
                  <li key={i}>
                    <span className="rank">#{i + 1}</span>
                    <span className="lb-name">{entry.name}</span>
                    <span className="muted">{entry.completed} done</span>
                  </li>
                ))}
              </ol>
            )}
          </>
        )}
      </div>

      <div className="users-header">
        <h2>All users</h2>
        <span className="muted">{total} total</span>
      </div>

      {error && <p className="message error">{error}</p>}

      {loading ? (
        <p>Loading users…</p>
      ) : users.length === 0 ? (
        <p className="empty">No other users yet.</p>
      ) : (
        <ul className="user-list">
          {users.map((u) => (
            <li key={u.id} className="user-row">
              <div className="avatar">
                {(u.full_name || u.email || '?').charAt(0).toUpperCase()}
              </div>
              <div className="user-info">
                <strong>{u.full_name || 'Unnamed user'}</strong>
                <span className="muted">{u.email}</span>
                {u.bio && <span className="bio">{u.bio}</span>}
              </div>
              <span className="muted joined">
                {new Date(u.created_at).toLocaleDateString()}
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="pagination">
        <button onClick={prevPage} disabled={page === 0 || loading}>
          ← Prev
        </button>
        <span className="muted">
          Page {page + 1} of {pageCount}
        </span>
        <button onClick={nextPage} disabled={page + 1 >= pageCount || loading}>
          Next →
        </button>
      </div>
    </div>
  )
}
