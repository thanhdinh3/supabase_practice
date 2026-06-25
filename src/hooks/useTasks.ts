import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Task, TaskInsert, TaskUpdate } from '../types/database'

export function useTasks(userId: string | undefined) {
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchTasks = useCallback(async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) setError(error.message)
    else setTasks(data ?? [])
    setLoading(false)
  }, [])

  // Initial load
  useEffect(() => {
    if (!userId) return
    fetchTasks()
  }, [userId, fetchTasks])

  // Realtime: subscribe to changes on this user's rows
  useEffect(() => {
    if (!userId) return

    const channel = supabase
      .channel('tasks-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tasks', filter: `user_id=eq.${userId}` },
        (payload) => {
          setTasks((current) => {
            if (payload.eventType === 'INSERT') {
              const row = payload.new as Task
              if (current.some((t) => t.id === row.id)) return current
              return [row, ...current]
            }
            if (payload.eventType === 'UPDATE') {
              const row = payload.new as Task
              return current.map((t) => (t.id === row.id ? row : t))
            }
            if (payload.eventType === 'DELETE') {
              const old = payload.old as Partial<Task>
              return current.filter((t) => t.id !== old.id)
            }
            return current
          })
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [userId])

  const addTask = async (input: TaskInsert) => {
    const { error } = await supabase.from('tasks').insert(input)
    if (error) setError(error.message)
  }

  const updateTask = async (id: string, patch: TaskUpdate) => {
    const { error } = await supabase.from('tasks').update(patch).eq('id', id)
    if (error) setError(error.message)
  }

  const deleteTask = async (id: string) => {
    const { error } = await supabase.from('tasks').delete().eq('id', id)
    if (error) setError(error.message)
  }

  return { tasks, loading, error, addTask, updateTask, deleteTask, refetch: fetchTasks }
}
