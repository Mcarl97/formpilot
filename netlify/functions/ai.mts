import type { Config, Context } from '@netlify/functions'
import { db, json } from '../lib/db.mts'
import { aiBudgetLeft, redraftReply, TONES, triageLead, triagePending } from '../lib/ai.mts'

// POST /api/triage            -> triage up to 5 waiting leads
// POST /api/leads/:id/triage  -> re-run triage on one lead
// POST /api/leads/:id/reply   -> new reply draft { tone, language? }
export default async (req: Request, context: Context) => {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)
  const url = new URL(req.url)
  const id = context.params.id ? Number(context.params.id) : null

  if (!id) return json(await triagePending(5))

  if ((await aiBudgetLeft()) <= 0) {
    return json({ error: 'Hourly AI limit reached. Try again later.' }, 429)
  }
  const [lead] = await db.sql`SELECT * FROM leads WHERE id = ${id}`
  if (!lead) return json({ error: 'Not found' }, 404)

  try {
    if (url.pathname.endsWith('/triage')) {
      return json({ lead: await triageLead(lead) })
    }
    const body = await req.json().catch(() => ({}))
    const tone = (Object.keys(TONES) as (keyof typeof TONES)[]).includes(body.tone) ? body.tone : 'warm'
    const language = typeof body.language === 'string' && /^[a-z]{2}$/.test(body.language) ? body.language : undefined
    return json({ lead: await redraftReply(lead, tone, language) })
  } catch (err: any) {
    return json({ error: 'AI request failed', detail: String(err?.message || err).slice(0, 300) }, 502)
  }
}

export const config: Config = { path: ['/api/triage', '/api/leads/:id/triage', '/api/leads/:id/reply'] }
