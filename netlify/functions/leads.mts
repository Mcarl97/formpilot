import type { Config, Context } from '@netlify/functions'
import { db, json, STATUSES } from '../lib/db.mts'

export default async (req: Request, context: Context) => {
  const id = context.params.id ? Number(context.params.id) : null

  if (req.method === 'GET' && !id) {
    const leads = await db.sql`SELECT * FROM leads ORDER BY created_at DESC LIMIT 300`
    return json({ leads })
  }

  if (req.method === 'GET' && id) {
    const [lead] = await db.sql`SELECT * FROM leads WHERE id = ${id}`
    if (!lead) return json({ error: 'Not found' }, 404)
    const events = await db.sql`SELECT * FROM lead_events WHERE lead_id = ${id} ORDER BY at ASC`
    return json({ lead, events })
  }

  if (req.method === 'PATCH' && id) {
    const body = await req.json().catch(() => ({}))
    const [lead] = await db.sql`SELECT * FROM leads WHERE id = ${id}`
    if (!lead) return json({ error: 'Not found' }, 404)

    if (typeof body.status === 'string' && body.status !== lead.status) {
      if (!(STATUSES as readonly string[]).includes(body.status)) return json({ error: 'Bad status' }, 400)
      const s = body.status
      await db.sql`
        UPDATE leads SET
          status = ${s},
          replied_at = CASE WHEN ${s} = 'replied' AND replied_at IS NULL THEN now() ELSE replied_at END,
          closed_at = CASE WHEN ${s} IN ('won', 'lost') THEN now() ELSE NULL END
        WHERE id = ${id}`
      await db.sql`INSERT INTO lead_events (lead_id, kind, detail) VALUES (${id}, 'status', ${'Marked as ' + s})`
    }
    if (typeof body.notes === 'string') {
      await db.sql`UPDATE leads SET notes = ${body.notes.slice(0, 4000)} WHERE id = ${id}`
    }
    if (typeof body.reply_draft === 'string') {
      await db.sql`UPDATE leads SET reply_draft = ${body.reply_draft.slice(0, 8000)} WHERE id = ${id}`
    }
    const [updated] = await db.sql`SELECT * FROM leads WHERE id = ${id}`
    const events = await db.sql`SELECT * FROM lead_events WHERE lead_id = ${id} ORDER BY at ASC`
    return json({ lead: updated, events })
  }

  return json({ error: 'Method not allowed' }, 405)
}

export const config: Config = { path: ['/api/leads', '/api/leads/:id'] }
