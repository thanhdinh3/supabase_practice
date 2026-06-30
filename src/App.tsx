import { useState } from 'react'
import { useAuth } from './hooks/useAuth'
import { useTasks } from './hooks/useTasks'
import { supabase } from './lib/supabase'
import { Auth } from './components/Auth'
import { TaskForm } from './components/TaskForm'
import { TaskItem } from './components/TaskItem'
import { Stats } from './components/Stats'
import { Profile } from './components/Profile'
import { UsersList } from './components/UsersList'

type Tab = 'tasks' | 'profile' | 'users'

export default function App() {
  const { user, loading: authLoading } = useAuth()
  const [tab, setTab] = useState<Tab>('tasks')

  if (authLoading) return <div className="center">Loading…</div>
  if (!user) return <div className="center"><Auth /></div>

  return (
    <div className="app">
      <header>
        <div>
          <h1>Task Manager</h1>
          <span className="email">{user.email}</span>
        </div>
        <button className="signout" onClick={() => supabase.auth.signOut()}>
          Sign out
        </button>
      </header>

      <nav className="tabs">
        <button className={tab === 'tasks' ? 'active' : ''} onClick={() => setTab('tasks')}>
          Tasks
        </button>
        <button className={tab === 'profile' ? 'active' : ''} onClick={() => setTab('profile')}>
          Profile
        </button>
        <button className={tab === 'users' ? 'active' : ''} onClick={() => setTab('users')}>
          Users
        </button>
      </nav>

      {tab === 'tasks' && <TasksView userId={user.id} />}
      {tab === 'profile' && <Profile userId={user.id} />}
      {tab === 'users' && <UsersList userId={user.id} />}
    </div>
  )
}

function TasksView({ userId }: { userId: string }) {
  const { tasks, loading, error, addTask, updateTask, deleteTask } = useTasks(userId)

  return (
    <>
      <Stats />
      <TaskForm onAdd={addTask} />

      {error && <p className="message error">{error}</p>}

      {loading ? (
        <p>Loading tasks…</p>
      ) : tasks.length === 0 ? (
        <p className="empty">No tasks yet. Add one above 👆</p>
      ) : (
        <ul className="task-list">
          {tasks.map((task) => (
            <TaskItem key={task.id} task={task} onUpdate={updateTask} onDelete={deleteTask} />
          ))}
        </ul>
      )}
    </>
  )
}
