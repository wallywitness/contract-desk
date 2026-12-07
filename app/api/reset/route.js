// Resets the demo database to fresh sample data.
// Vercel Cron calls this nightly (see vercel.json) with the CRON_SECRET.
// You can also run it by hand: /api/reset?key=YOUR_CRON_SECRET
import { createClient } from '@supabase/supabase-js';
import { buildSeed, TABLES, toRow, supabaseConfig } from '../../../lib/core';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return new Response('Set CRON_SECRET in your Vercel environment variables first.', { status: 500 });
  const key = new URL(req.url).searchParams.get('key');
  if (req.headers.get('authorization') !== `Bearer ${secret}` && key !== secret) {
    return new Response('Unauthorized', { status: 401 });
  }
  const cfg = supabaseConfig();
  if (!cfg) return new Response('Supabase environment variables are missing.', { status: 500 });

  const sb = createClient(cfg.url, cfg.key);
  const seed = buildSeed();
  for (const t of TABLES) {
    const { error } = await sb.from(t).delete().neq('id', '');
    if (error) return new Response(`Could not clear ${t}: ${error.message}`, { status: 500 });
  }
  for (const t of TABLES) {
    const { error } = await sb.from(t).insert(seed[t].map(toRow));
    if (error) return new Response(`Could not load ${t}: ${error.message}`, { status: 500 });
  }
  return Response.json({ ok: true, reset: Object.fromEntries(TABLES.map((t) => [t, seed[t].length])) });
}
