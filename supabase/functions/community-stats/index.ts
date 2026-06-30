// Edge Function: community-stats (optimized)
//
// All the aggregation now happens INSIDE Postgres via the `community_stats()`
// SQL function (see migrations). This function is a thin wrapper that just calls
// it and returns the result — no fetching every row, no looping in TS.
//
// Why this is better than the first version:
//   * Performance: Postgres counts/groups with indexes and returns a tiny JSON
//     blob, instead of streaming every task row over the network into Deno.
//   * Least privilege: `community_stats()` is SECURITY DEFINER, so IT is the
//     privilege boundary. We forward the CALLER'S JWT here — this function no
//     longer needs the all-powerful service-role key at all.
//
// Note: because community_stats() is granted to `authenticated`, the browser
// could even call it directly with `supabase.rpc('community_stats')` and skip
// this Edge Function entirely. We keep the function as a seam where you could
// later add caching, rate-limiting, or call external services.
//
// Deploy: supabase functions deploy community-stats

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

  // Caller's JWT — no service-role key needed; the SQL function handles privilege.
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: authHeader } } },
  )

  const { data, error } = await supabase.rpc('community_stats')

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  return new Response(JSON.stringify(data), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
})
