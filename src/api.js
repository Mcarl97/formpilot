async function req(path, opts = {}) {
  const res = await fetch(path, {
    ...opts,
    headers: { 'content-type': 'application/json', ...(opts.headers || {}) },
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`)
  return data
}

export const api = {
  leads: () => req('/api/leads'),
  lead: (id) => req(`/api/leads/${id}`),
  update: (id, patch) => req(`/api/leads/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  stats: () => req('/api/stats'),
  triagePending: () => req('/api/triage', { method: 'POST' }),
  retriage: (id) => req(`/api/leads/${id}/triage`, { method: 'POST' }),
  redraft: (id, tone, language) =>
    req(`/api/leads/${id}/reply`, { method: 'POST', body: JSON.stringify({ tone, language }) }),
}

// Submits to Netlify Forms (the form is declared in /public/__forms.html).
export async function submitContact(fields) {
  const body = new URLSearchParams({ 'form-name': 'contact', ...fields }).toString()
  const res = await fetch('/__forms.html', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body,
  })
  if (!res.ok) throw new Error(`Form submit failed (${res.status})`)
}

export const LANG = {
  ht: 'Haitian Creole',
  fr: 'French',
  en: 'English',
  es: 'Spanish',
  pt: 'Portuguese',
  de: 'German',
}
export const langName = (code) => LANG[code] || (code ? code.toUpperCase() : '—')

export const CAT = {
  hot_lead: { label: 'Hot lead', tone: 'hot' },
  question: { label: 'Question', tone: 'q' },
  support: { label: 'Support', tone: 'sup' },
  partnership: { label: 'Partnership', tone: 'part' },
  spam: { label: 'Spam', tone: 'spam' },
}

export const STATUS = {
  new: 'New',
  replied: 'Replied',
  won: 'Won',
  lost: 'Lost',
  spam: 'Spam',
}

export function ago(iso) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  return `${Math.floor(s / 86400)}d ago`
}
