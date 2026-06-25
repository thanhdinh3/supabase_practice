import { useState } from 'react'
import type { TaskInsert } from '../types/database'

export function TaskForm({ onAdd }: { onAdd: (input: TaskInsert) => Promise<void> }) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    setSubmitting(true)
    await onAdd({ title: title.trim(), description: description.trim() || null })
    setTitle('')
    setDescription('')
    setSubmitting(false)
  }

  return (
    <form className="task-form" onSubmit={handleSubmit}>
      <input
        placeholder="What needs doing?"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        required
      />
      <input
        placeholder="Notes (optional)"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <button type="submit" disabled={submitting}>
        Add
      </button>
    </form>
  )
}
