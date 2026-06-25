// Edge Function: task-stats
// Aggregates the calling user's tasks server-side and returns a summary.
//
// The caller's JWT is forwarded in the Authorization header. We create a
// Supabase client bound to that JWT so RLS still applies — the function only
// ever sees the caller's own rows.
//
// Local dev:   supabase functions serve task-stats
// Deploy:      supabase functions deploy task-stats

import { createClient } from 'jsr:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  const authHeader = req.headers.get('Authorization')
  if (!authHeader) {
    return new Response(JSON.stringify({ error: 'Missing Authorization header' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: authHeader } } },
  )

  const { data, error } = await supabase.from('tasks').select('status')

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  const total = data.length
  const todo = data.filter((t) => t.status === 'todo').length
  const in_progress = data.filter((t) => t.status === 'in_progress').length
  const done = data.filter((t) => t.status === 'done').length

  const result = {
    total,
    todo,
    in_progress,
    done,
    completion_rate: total === 0 ? 0 : done / total,
  }

  return new Response(JSON.stringify(result), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
})
