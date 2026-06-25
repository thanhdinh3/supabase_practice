import { useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Task, TaskStatus, TaskUpdate } from '../types/database'

const STATUSES: TaskStatus[] = ['todo', 'in_progress', 'done']
const STATUS_LABEL: Record<TaskStatus, string> = {
  todo: 'To do',
  in_progress: 'In progress',
  done: 'Done',
}

const BUCKET = 'attachments'

export function TaskItem({
  task,
  onUpdate,
  onDelete,
}: {
  task: Task
  onUpdate: (id: string, patch: TaskUpdate) => Promise<void>
  onDelete: (id: string) => Promise<void>
}) {
  const [uploading, setUploading] = useState(false)
  const [signedUrl, setSignedUrl] = useState<string | null>(null)

  const cycleStatus = () => {
    const next = STATUSES[(STATUSES.indexOf(task.status) + 1) % STATUSES.length]
    onUpdate(task.id, { status: next })
  }

  // Storage: upload an attachment for this task
  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)

    // Store under the user's folder so RLS storage policies isolate per user
    const path = `${task.user_id}/${task.id}/${file.name}`
    const { error } = await supabase.storage.from(BUCKET).upload(path, file, { upsert: true })

    if (!error) {
      await onUpdate(task.id, { attachment_path: path })
    } else {
      alert(`Upload failed: ${error.message}`)
    }
    setUploading(false)
  }

  // Storage: get a temporary signed URL to view a private attachment
  const viewAttachment = async () => {
    if (!task.attachment_path) return
    const { data, error } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(task.attachment_path, 60)
    if (data?.signedUrl) {
      setSignedUrl(data.signedUrl)
      window.open(data.signedUrl, '_blank')
    } else if (error) {
      alert(error.message)
    }
  }

  return (
    <li className={`task ${task.status}`}>
      <div className="task-main">
        <button className={`status-pill ${task.status}`} onClick={cycleStatus}>
          {STATUS_LABEL[task.status]}
        </button>
        <div className="task-text">
          <strong>{task.title}</strong>
          {task.description && <span className="desc">{task.description}</span>}
        </div>
      </div>

      <div className="task-actions">
        <label className="upload-btn">
          {uploading ? '…' : '📎'}
          <input type="file" hidden onChange={handleUpload} disabled={uploading} />
        </label>
        {task.attachment_path && (
          <button onClick={viewAttachment} title={signedUrl ? 'Reopen' : 'View attachment'}>
            📄
          </button>
        )}
        <button className="delete" onClick={() => onDelete(task.id)}>
          ✕
        </button>
      </div>
    </li>
  )
}
