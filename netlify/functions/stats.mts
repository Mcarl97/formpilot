import type { Config } from '@netlify/functions'
import { db, json } from '../lib/db.mts'
import { aiBudgetLeft, HOURLY_AI_CAP, MODEL } from '../lib/ai.mts'

export default async () => {
  const [totals] = await db.sql`
    SELECT
      count(*)::int AS total,
      count(*) FILTER (WHERE created_at > now() - interval '7 days')::int AS this_week,
      count(*) FILTER (WHERE status = 'new' AND category IS DISTINCT FROM 'spam')::int AS waiting,
      count(*) FILTER (WHERE category = 'hot_lead' AND status = 'new')::int AS hot_waiting,
      count(*) FILTER (WHERE status = 'won')::int AS won,
      count(*) FILTER (WHERE status = 'spam')::int AS spam,
      count(*) FILTER (WHERE triaged_at IS NULL)::int AS untriaged,
      round(avg(EXTRACT(EPOCH FROM (replied_at - created_at)) / 3600) FILTER (WHERE replied_at IS NOT NULL)::numeric, 1)::float AS avg_reply_hours
    FROM leads`
  const byCategory = await db.sql`SELECT coalesce(category, 'untriaged') AS key, count(*)::int AS n FROM leads GROUP BY 1 ORDER BY 2 DESC`
  const byLanguage = await db.sql`SELECT coalesce(language, '?') AS key, count(*)::int AS n FROM leads WHERE category IS DISTINCT FROM 'spam' GROUP BY 1 ORDER BY 2 DESC`
  const byStatus = await db.sql`SELECT status AS key, count(*)::int AS n FROM leads GROUP BY 1`
  const [ai] = await db.sql`
    SELECT count(*)::int AS calls, coalesce(sum(input_tokens), 0)::int AS input_tokens, coalesce(sum(output_tokens), 0)::int AS output_tokens
    FROM ai_calls WHERE ok`
  return json({
    totals,
    byCategory,
    byLanguage,
    byStatus,
    ai: { ...ai, model: MODEL, hourly_cap: HOURLY_AI_CAP, left_this_hour: await aiBudgetLeft() },
  })
}

export const config: Config = { path: '/api/stats' }
