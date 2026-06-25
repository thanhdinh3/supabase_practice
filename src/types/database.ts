// Types matching the database schema in supabase/migrations.
// In a real project you can generate these with:
//   supabase gen types typescript --local > src/types/database.ts

export type TaskStatus = 'todo' | 'in_progress' | 'done'

export type Task = {
  id: string
  user_id: string
  title: string
  description: string | null
  status: TaskStatus
  attachment_path: string | null
  created_at: string
  updated_at: string
}

export type TaskInsert = {
  title: string
  description?: string | null
  status?: TaskStatus
  attachment_path?: string | null
}

export type TaskUpdate = Partial<TaskInsert>

export type Database = {
  public: {
    Tables: {
      tasks: {
        Row: Task
        Insert: TaskInsert & { user_id?: string }
        Update: TaskUpdate
        Relationships: []
      }
    }
    Views: { [_ in never]: never }
    Functions: { [_ in never]: never }
    Enums: { [_ in never]: never }
    CompositeTypes: { [_ in never]: never }
  }
}
