import { getDatabase } from '@netlify/database'

export const db = getDatabase()

export function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  })
}

export const STATUSES = ['new', 'replied', 'won', 'lost', 'spam'] as const

const MAX = { name: 120, email: 200, phone: 60, company: 160, message: 4000 }

function clip(v: unknown, n: number) {
  if (v === undefined || v === null) return null
  const s = String(v).trim()
  return s ? s.slice(0, n) : null
}

// Turn any form payload (Netlify Forms event, outgoing webhook, plain JSON) into a lead row.
export function normalizeSubmission(data: Record<string, unknown>) {
  const pick = (...keys: string[]) => {
    for (const k of keys) {
      const hit = Object.keys(data).find((x) => x.toLowerCase() === k)
      if (hit && data[hit]) return data[hit]
    }
    return null
  }
  const first = pick('first_name', 'firstname', 'prenom')
  const last = pick('last_name', 'lastname', 'nom')
  return {
    name: clip(pick('name', 'full_name', 'fullname', 'nom_complet') ?? [first, last].filter(Boolean).join(' '), MAX.name),
    email: clip(pick('email', 'e-mail', 'courriel'), MAX.email),
    phone: clip(pick('phone', 'telephone', 'tel', 'whatsapp'), MAX.phone),
    company: clip(pick('company', 'business', 'entreprise', 'organization'), MAX.company),
    message: clip(pick('message', 'body', 'comments', 'details', 'votre_message'), MAX.message) ?? '',
  }
}

export async function insertLead(
  lead: ReturnType<typeof normalizeSubmission>,
  source: string,
  formName: string | null,
  raw: Record<string, unknown>,
) {
  const [row] = await db.sql`
    INSERT INTO leads (source, form_name, name, email, phone, company, message, raw)
    VALUES (${source}, ${formName}, ${lead.name}, ${lead.email}, ${lead.phone}, ${lead.company}, ${lead.message}, ${JSON.stringify(raw)}::jsonb)
    RETURNING *`
  await db.sql`INSERT INTO lead_events (lead_id, kind, detail) VALUES (${row.id}, 'received', ${'Received from ' + source})`
  return row
}
