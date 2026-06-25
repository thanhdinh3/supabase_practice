import { useAuth } from './hooks/useAuth'
import { useTasks } from './hooks/useTasks'
import { supabase } from './lib/supabase'
import { Auth } from './components/Auth'
import { TaskForm } from './components/TaskForm'
import { TaskItem } from './components/TaskItem'
import { Stats } from './components/Stats'

export default function App() {
  const { user, loading: authLoading } = useAuth()
  const { tasks, loading, error, addTask, updateTask, deleteTask } = useTasks(user?.id)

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
    </div>
  )
}
