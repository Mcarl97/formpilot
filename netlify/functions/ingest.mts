import type { Config } from '@netlify/functions'
import { insertLead, json, normalizeSubmission } from '../lib/db.mts'
import { aiBudgetLeft, triageLead } from '../lib/ai.mts'

// Bring leads from your OTHER Netlify sites:
// in that site's settings, add an outgoing "form submission" webhook to
//   https://<this-site>/api/ingest?key=<FORMPILOT_INGEST_KEY>
// Disabled unless FORMPILOT_INGEST_KEY is set.
export default async (req: Request) => {
  const key = process.env.FORMPILOT_INGEST_KEY
  if (!key) return json({ error: 'Ingest is not enabled' }, 404)
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)
  if (new URL(req.url).searchParams.get('key') !== key) return json({ error: 'Unauthorized' }, 401)

  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') return json({ error: 'Expected JSON' }, 400)
  // Netlify's outgoing webhook sends { data: {...fields}, form_name, site_url, ... }
  const data = (body.data && typeof body.data === 'object' ? body.data : body) as Record<string, unknown>
  const lead = normalizeSubmission(data)
  if (!lead.message && !lead.email) return json({ error: 'No message or email' }, 400)

  let source = 'webhook'
  try {
    if (body.site_url) source = new URL(body.site_url).hostname
  } catch {}
  const row = await insertLead(lead, source, body.form_name ?? null, data)
  if ((await aiBudgetLeft()) > 0) {
    try {
      await triageLead(row)
    } catch (err) {
      console.error('triage failed', err)
    }
  }
  return json({ ok: true, id: row.id })
}

export const config: Config = { path: '/api/ingest' }
