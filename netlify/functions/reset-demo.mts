import type { Config } from '@netlify/functions'
import { db } from '../lib/db.mts'
import { triageLead } from '../lib/ai.mts'

// Scheduled function: every night, put the public demo inbox back in shape so
// every visitor (and judge) sees a clean, fresh Lakay Pay inbox.
export default async () => {
  // 1. Shift demo timestamps so the newest demo lead is ~2 hours old again.
  const [{ shift }] = await db.sql`
    SELECT EXTRACT(EPOCH FROM (now() - interval '2 hours' - max(created_at)))::int AS shift
    FROM leads WHERE source = 'demo'`
  if (shift && shift > 0) {
    await db.sql`
      UPDATE leads SET
        created_at = created_at + make_interval(secs => ${shift}),
        replied_at = replied_at + make_interval(secs => ${shift}),
        closed_at = closed_at + make_interval(secs => ${shift})
      WHERE source = 'demo'`
  }

  // 2. Restore original statuses, clear visitor notes and AI results.
  await db.sql`
    UPDATE leads SET
      status = coalesce(seed_status, 'new'),
      notes = '',
      replied_at = CASE WHEN seed_status IN ('replied', 'won', 'lost') THEN replied_at ELSE NULL END,
      closed_at = CASE WHEN seed_status IN ('won', 'lost') THEN closed_at ELSE NULL END,
      category = NULL, urgency = NULL, language = NULL, summary = NULL, intent = NULL,
      reply_subject = NULL, reply_draft = NULL, ai_model = NULL, triaged_at = NULL
    WHERE source = 'demo'`

  // 3. Rebuild demo history.
  await db.sql`DELETE FROM lead_events WHERE lead_id IN (SELECT id FROM leads WHERE source = 'demo')`
  await db.sql`INSERT INTO lead_events (lead_id, at, kind, detail)
    SELECT id, created_at, 'received', 'Form submission received' FROM leads WHERE source = 'demo'`
  await db.sql`INSERT INTO lead_events (lead_id, at, kind, detail)
    SELECT id, replied_at, 'status', 'Marked as replied' FROM leads WHERE source = 'demo' AND replied_at IS NOT NULL`
  await db.sql`INSERT INTO lead_events (lead_id, at, kind, detail)
    SELECT id, closed_at, 'status', 'Marked as ' || status FROM leads WHERE source = 'demo' AND closed_at IS NOT NULL`

  // 4. Remove visitor test leads older than two days.
  await db.sql`DELETE FROM leads WHERE source <> 'demo' AND created_at < now() - interval '2 days'`

  // 5. Re-triage the demo leads with AI, a few at a time.
  const demo = await db.sql`SELECT * FROM leads WHERE source = 'demo' ORDER BY created_at`
  for (let i = 0; i < demo.length; i += 6) {
    await Promise.allSettled(demo.slice(i, i + 6).map((l: any) => triageLead(l)))
  }
}

// 08:00 UTC = 3am in Miami, 12am on the US West Coast.
export const config: Config = { schedule: '0 8 * * *' }
