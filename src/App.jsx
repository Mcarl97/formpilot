import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { api, ago, CAT, langName, STATUS, submitContact } from './api.js'

const VIEWS = [
  { id: 'inbox', label: 'Inbox' },
  { id: 'pipeline', label: 'Pipeline' },
  { id: 'insights', label: 'Insights' },
  { id: 'try', label: 'Send a test lead' },
]

export default function App() {
  const [view, setView] = useState('inbox')
  const [leads, setLeads] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [triaging, setTriaging] = useState(0)
  const [selectedId, setSelectedId] = useState(null)
  const triageRan = useRef(false)
  const [welcome, setWelcome] = useState(() => {
    try {
      return !localStorage.getItem('fp_welcome_seen')
    } catch {
      return true
    }
  })
  const closeWelcome = (next) => {
    try {
      localStorage.setItem('fp_welcome_seen', '1')
    } catch {}
    setWelcome(false)
    if (next) setView(next)
  }

  const load = useCallback(async () => {
    try {
      const { leads } = await api.leads()
      setLeads(leads)
      setError('')
      return leads
    } catch (e) {
      setError(e.message)
      return []
    } finally {
      setLoading(false)
    }
  }, [])

  // On first load, let the AI catch up on any leads that arrived untriaged.
  const runTriage = useCallback(async () => {
    for (let round = 0; round < 6; round++) {
      const current = await load()
      const waiting = current.filter((l) => !l.triaged_at).length
      setTriaging(waiting)
      if (!waiting) break
      const r = await api.triagePending().catch(() => ({ triaged: 0, capped: true }))
      if (r.capped || !r.triaged) break
    }
    setTriaging(0)
    await load()
  }, [load])

  useEffect(() => {
    if (triageRan.current) return
    triageRan.current = true
    runTriage()
  }, [runTriage])

  const replaceLead = (lead) => setLeads((ls) => ls.map((l) => (l.id === lead.id ? lead : l)))

  const open = (id) => {
    setSelectedId(id)
    setView('inbox')
  }

  return (
    <div className="shell">
      <aside className="side">
        <div className="brand">
          <Logo />
          <div>
            <strong>FormPilot</strong>
            <span>AI inbox for Netlify Forms</span>
          </div>
        </div>
        <nav>
          {VIEWS.map((v) => (
            <button key={v.id} className={view === v.id ? 'nav on' : 'nav'} onClick={() => setView(v.id)}>
              {v.label}
              {v.id === 'inbox' && <Count leads={leads} />}
            </button>
          ))}
        </nav>
        <div className="side-foot">
          <div className="biz">
            <span className="dot" /> Demo inbox: <b>Lakay Pay</b>
          </div>
          <p>A fictional business. All leads here are made up, plus anything you send on the test page.</p>
          <p className="stack">Netlify Forms · AI Gateway · Netlify Database</p>
        </div>
      </aside>

      {welcome && <Welcome onClose={closeWelcome} />}
      <main className="main">
        {triaging > 0 && (
          <div className="banner">
            <span className="spinner" /> AI is reading {triaging} new {triaging === 1 ? 'lead' : 'leads'}…
          </div>
        )}
        {error && <div className="banner err">{error}</div>}
        {view === 'inbox' && (
          <Inbox leads={leads} loading={loading} selectedId={selectedId} onSelect={setSelectedId} onChange={replaceLead} />
        )}
        {view === 'pipeline' && <Pipeline leads={leads} onChange={replaceLead} onOpen={open} />}
        {view === 'insights' && <Insights leads={leads} />}
        {view === 'try' && <TryIt onLanded={async (id) => { await load(); open(id) }} />}
      </main>
    </div>
  )
}

function Welcome({ onClose }) {
  return (
    <div className="welcome-backdrop" role="dialog" aria-modal="true" aria-labelledby="welcome-title">
      <div className="welcome">
        <Logo />
        <h2 id="welcome-title">Your contact form, now a sales inbox</h2>
        <p>
          FormPilot reads every Netlify Forms submission with AI, ranks it by urgency, and drafts a reply in the sender's
          own language. This demo inbox belongs to <b>Lakay Pay</b>, a fictional payments business in Haiti.
        </p>
        <ol>
          <li><b>Open a lead</b> to see the AI summary and a reply in French, Haitian Creole, English or Spanish.</li>
          <li><b>Try Formal, Short or Translate</b> to rewrite the reply.</li>
          <li><b>Send a test lead</b> through a real Netlify Form and watch it land, already sorted.</li>
        </ol>
        <div className="welcome-actions">
          <button className="btn" onClick={() => onClose('inbox')}>Open the inbox</button>
          <button className="btn ghost" onClick={() => onClose('try')}>Send a test lead</button>
        </div>
        <p className="muted small">Built on Netlify AI Gateway, Netlify Database and Netlify Forms. The demo resets every night.</p>
      </div>
    </div>
  )
}

function Logo() {
  return (
    <svg className="logo" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="currentColor" />
      <path d="M8 22 24 10l-5 14-4-5-7 3Z" fill="var(--accent)" />
    </svg>
  )
}

function Count({ leads }) {
  const n = leads.filter((l) => l.status === 'new' && l.category !== 'spam').length
  return n ? <span className="count">{n}</span> : null
}

/* ---------------- Inbox ---------------- */

const FILTERS = [
  { id: 'todo', label: 'To answer', test: (l) => l.status === 'new' && l.category !== 'spam' },
  { id: 'hot', label: 'Hot', test: (l) => l.category === 'hot_lead' && l.status === 'new' },
  { id: 'all', label: 'All', test: (l) => l.status !== 'spam' },
  { id: 'spam', label: 'Spam', test: (l) => l.status === 'spam' || l.category === 'spam' },
]

function Inbox({ leads, loading, selectedId, onSelect, onChange }) {
  const [filter, setFilter] = useState('todo')
  const list = useMemo(() => {
    const f = FILTERS.find((x) => x.id === filter)
    return leads
      .filter(f.test)
      .sort((a, b) => (b.urgency || 0) - (a.urgency || 0) || new Date(b.created_at) - new Date(a.created_at))
  }, [leads, filter])

  useEffect(() => {
    if (!list.find((l) => l.id === selectedId) && list[0]) onSelect(list[0].id)
  }, [list, selectedId, onSelect])

  const selected = leads.find((l) => l.id === selectedId)
  const detailRef = useRef(null)
  const pick = (id) => {
    onSelect(id)
    if (window.innerWidth < 860) setTimeout(() => detailRef.current?.scrollIntoView({ behavior: 'smooth' }), 50)
  }

  return (
    <div className="inbox">
      <section className="list">
        <div className="filters">
          {FILTERS.map((f) => (
            <button key={f.id} className={filter === f.id ? 'chip on' : 'chip'} onClick={() => setFilter(f.id)}>
              {f.label} <span>{leads.filter(f.test).length}</span>
            </button>
          ))}
        </div>
        {loading && <p className="muted pad">Loading leads…</p>}
        {!loading && !list.length && <p className="muted pad">Nothing here. Nice work.</p>}
        <ul>
          {list.map((l) => (
            <li key={l.id}>
              <button className={l.id === selectedId ? 'row on' : 'row'} onClick={() => pick(l.id)}>
                <div className="row-top">
                  <Urgency n={l.urgency} />
                  <strong>{l.name || l.email || 'Unknown'}</strong>
                  <time>{ago(l.created_at)}</time>
                </div>
                <div className="row-mid">{l.summary || l.message.slice(0, 110)}</div>
                <div className="row-tags">
                  {l.triaged_at ? <CatTag c={l.category} /> : <span className="tag pending">Waiting for AI</span>}
                  {l.language && <span className="tag lang">{langName(l.language)}</span>}
                  {l.status !== 'new' && <span className={`tag st-${l.status}`}>{STATUS[l.status]}</span>}
                </div>
              </button>
            </li>
          ))}
        </ul>
      </section>
      <section className="detail" ref={detailRef}>{selected ? <Detail key={selected.id} lead={selected} onChange={onChange} /> : null}</section>
    </div>
  )
}

function Urgency({ n }) {
  if (!n) return <span className="urg" />
  return <span className={`urg u${n}`} title={`Urgency ${n}/5`} />
}

function CatTag({ c }) {
  const m = CAT[c]
  if (!m) return null
  return <span className={`tag cat-${m.tone}`}>{m.label}</span>
}

function Detail({ lead, onChange }) {
  const [events, setEvents] = useState([])
  const [draft, setDraft] = useState(lead.reply_draft || '')
  const [notes, setNotes] = useState(lead.notes || '')
  const [busy, setBusy] = useState('')
  const [err, setErr] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    api.lead(lead.id).then((d) => setEvents(d.events)).catch(() => {})
  }, [lead.id, lead.status, lead.reply_draft, lead.triaged_at])

  useEffect(() => setDraft(lead.reply_draft || ''), [lead.reply_draft])

  const act = async (label, fn) => {
    setBusy(label)
    setErr('')
    try {
      const d = await fn()
      if (d?.lead) onChange(d.lead)
      if (d?.events) setEvents(d.events)
    } catch (e) {
      setErr(e.message)
    } finally {
      setBusy('')
    }
  }

  const mailto = lead.email
    ? `mailto:${lead.email}?subject=${encodeURIComponent(lead.reply_subject || '')}&body=${encodeURIComponent(draft)}`
    : null

  const copy = async () => {
    await navigator.clipboard.writeText(draft)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <article className="card-detail">
      <header className="d-head">
        <div>
          <h1>{lead.name || 'Unknown sender'}</h1>
          <p className="muted">
            {[lead.company, lead.email, lead.phone].filter(Boolean).join(' · ')}
          </p>
        </div>
        <div className="d-meta">
          <span className="mono">{lead.source}</span>
          <time>{new Date(lead.created_at).toLocaleString()}</time>
        </div>
      </header>

      {lead.triaged_at ? (
        <div className="ai-box">
          <div className="ai-label">
            <Spark /> AI triage <span className="mono">{lead.ai_model}</span>
          </div>
          <p className="ai-summary">{lead.summary}</p>
          <div className="row-tags">
            <CatTag c={lead.category} />
            <span className="tag">Urgency {lead.urgency}/5</span>
            <span className="tag lang">{langName(lead.language)}</span>
            {lead.intent && <span className="tag">{lead.intent}</span>}
          </div>
        </div>
      ) : (
        <div className="ai-box pending">
          <p>This lead hasn't been read by the AI yet.</p>
          <button className="btn" disabled={!!busy} onClick={() => act('triage', () => api.retriage(lead.id))}>
            {busy === 'triage' ? 'Reading…' : 'Run AI triage'}
          </button>
        </div>
      )}

      <section className="block">
        <h2>Their message</h2>
        <blockquote>{lead.message}</blockquote>
      </section>

      {lead.category !== 'spam' && (
        <section className="block">
          <div className="block-head">
            <h2>Reply draft {lead.reply_subject && <span className="muted">· {lead.reply_subject}</span>}</h2>
            <div className="tools">
              {['warm', 'formal', 'short'].map((t) => (
                <button key={t} className="mini" disabled={!!busy} onClick={() => act(t, () => api.redraft(lead.id, t))}>
                  {busy === t ? '…' : t[0].toUpperCase() + t.slice(1)}
                </button>
              ))}
              <select
                className="mini"
                disabled={!!busy}
                value=""
                onChange={(e) => e.target.value && act('lang', () => api.redraft(lead.id, 'warm', e.target.value))}
              >
                <option value="">Translate…</option>
                <option value="en">English</option>
                <option value="fr">French</option>
                <option value="ht">Haitian Creole</option>
                <option value="es">Spanish</option>
              </select>
            </div>
          </div>
          <textarea
            className="draft"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => draft !== (lead.reply_draft || '') && act('save', () => api.update(lead.id, { reply_draft: draft }))}
            placeholder={lead.triaged_at ? 'No draft' : 'The draft appears after AI triage.'}
            rows={10}
          />
          <div className="actions">
            <button className="btn ghost" onClick={copy} disabled={!draft}>{copied ? 'Copied' : 'Copy reply'}</button>
            {mailto && (
              <a className="btn ghost" href={mailto}>Open in email app</a>
            )}
            <span className="muted small">FormPilot drafts; you send. Nothing is emailed automatically.</span>
          </div>
        </section>
      )}

      <section className="block">
        <h2>Status</h2>
        <div className="status-row">
          {Object.entries(STATUS).map(([k, v]) => (
            <button
              key={k}
              className={lead.status === k ? `st on st-${k}` : 'st'}
              disabled={!!busy}
              onClick={() => act('status', () => api.update(lead.id, { status: k }))}
            >
              {v}
            </button>
          ))}
        </div>
      </section>

      <section className="block">
        <h2>Notes</h2>
        <textarea
          className="notes"
          value={notes}
          rows={3}
          placeholder="Private notes for your team"
          onChange={(e) => setNotes(e.target.value)}
          onBlur={() => notes !== (lead.notes || '') && act('save', () => api.update(lead.id, { notes }))}
        />
      </section>

      <section className="block">
        <h2>History</h2>
        <ol className="timeline">
          {events.map((e) => (
            <li key={e.id}>
              <span className={`tl-dot k-${e.kind}`} />
              <span>{e.detail}</span>
              <time>{ago(e.at)}</time>
            </li>
          ))}
        </ol>
      </section>
      {err && <div className="banner err">{err}</div>}
    </article>
  )
}

function Spark() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <path d="M8 0c.4 3.6 2.4 5.6 6 6-3.6.4-5.6 2.4-6 6-.4-3.6-2.4-5.6-6-6 3.6-.4 5.6-2.4 6-6Z" fill="currentColor" />
    </svg>
  )
}

/* ---------------- Pipeline ---------------- */

const COLUMNS = ['new', 'replied', 'won', 'lost']

function Pipeline({ leads, onChange, onOpen }) {
  const [dragId, setDragId] = useState(null)
  const move = async (id, status) => {
    const d = await api.update(id, { status })
    onChange(d.lead)
  }
  return (
    <div className="pipeline">
      <header className="page-head">
        <h1>Pipeline</h1>
        <p className="muted">Drag a card to move it. Every move is saved in Netlify Database with a timestamp.</p>
      </header>
      <div className="cols">
        {COLUMNS.map((c) => {
          const items = leads.filter((l) => l.status === c && l.category !== 'spam')
          return (
            <div
              key={c}
              className="col"
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => dragId && move(dragId, c)}
            >
              <div className="col-head">
                <span className={`tag st-${c}`}>{STATUS[c]}</span>
                <span className="muted">{items.length}</span>
              </div>
              {items.map((l) => (
                <div
                  key={l.id}
                  className="kcard"
                  draggable
                  onDragStart={() => setDragId(l.id)}
                  onDragEnd={() => setDragId(null)}
                  onClick={() => onOpen(l.id)}
                >
                  <div className="row-top">
                    <Urgency n={l.urgency} />
                    <strong>{l.name}</strong>
                  </div>
                  <p>{l.intent || l.summary}</p>
                  <div className="row-tags">
                    <CatTag c={l.category} />
                    {l.language && <span className="tag lang">{langName(l.language)}</span>}
                  </div>
                </div>
              ))}
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* ---------------- Insights ---------------- */

function Insights({ leads }) {
  const [s, setS] = useState(null)
  useEffect(() => {
    api.stats().then(setS).catch(() => {})
  }, [leads])
  if (!s) return <p className="muted pad">Loading…</p>
  const t = s.totals
  const max = (arr) => Math.max(1, ...arr.map((x) => x.n))
  return (
    <div className="insights">
      <header className="page-head">
        <h1>Insights</h1>
        <p className="muted">Live numbers straight from Netlify Database.</p>
      </header>
      <div className="kpis">
        <Kpi label="Leads this week" value={t.this_week} />
        <Kpi label="Waiting for a reply" value={t.waiting} hint={`${t.hot_waiting} hot`} />
        <Kpi label="Avg. time to reply" value={t.avg_reply_hours != null ? `${t.avg_reply_hours}h` : '—'} />
        <Kpi label="Won" value={t.won} />
        <Kpi label="Spam caught" value={t.spam} />
      </div>
      <div className="charts">
        <Bars title="What people want" rows={s.byCategory.map((r) => ({ ...r, label: CAT[r.key]?.label || 'Waiting for AI' }))} max={max(s.byCategory)} />
        <Bars title="Languages (spam excluded)" rows={s.byLanguage.map((r) => ({ ...r, label: r.key === '?' ? 'Not read yet' : langName(r.key) }))} max={max(s.byLanguage)} />
      </div>
      <div className="ai-usage">
        <h2>AI usage</h2>
        <p>
          <b>{s.ai.calls}</b> calls to <span className="mono">{s.ai.model}</span> through Netlify AI Gateway ·{' '}
          {s.ai.input_tokens.toLocaleString()} input / {s.ai.output_tokens.toLocaleString()} output tokens
          {s.ai.model === 'claude-haiku-5-5' && <> · about <b>{estCredits(s.ai)}</b> Netlify credits</>}.
        </p>
        <p className="muted">
          Each lead is read once and the result is stored. Safety cap: {s.ai.hourly_cap} AI calls per hour ({s.ai.left_this_hour} left this hour).
        </p>
      </div>
    </div>
  )
}

// Estimate using Haiku 5.5's listed AI Gateway price ($0.10 in / $0.50 out per million tokens)
// and Netlify's rate of 180 credits per $1 of AI usage.
function estCredits(ai) {
  const usd = (ai.input_tokens * 0.1 + ai.output_tokens * 0.5) / 1e6
  const c = usd * 180
  return c < 0.1 ? '< 0.1' : c.toFixed(1)
}

function Kpi({ label, value, hint }) {
  return (
    <div className="kpi">
      <span>{label}</span>
      <strong>{value}</strong>
      {hint && <em>{hint}</em>}
    </div>
  )
}

function Bars({ title, rows, max }) {
  return (
    <div className="bars">
      <h2>{title}</h2>
      {rows.map((r) => (
        <div key={r.key} className="bar">
          <span>{r.label}</span>
          <div className="track">
            <div className="fill" style={{ width: `${(r.n / max) * 100}%` }} />
          </div>
          <b>{r.n}</b>
        </div>
      ))}
    </div>
  )
}

/* ---------------- Try it ---------------- */

const SAMPLES = [
  {
    label: 'Creole · shop owner',
    name: 'Ti Mafi Store',
    email: 'timafi@example.com',
    message: 'Bonjou! Mwen vann rad sou Instagram e mwen vle kliyan lòt bò ka peye m an dola. Konbyen sa ap koute m e konbyen tan pou m kòmanse?',
  },
  {
    label: 'French · urgent support',
    name: 'Garage Excellence',
    email: 'garage@example.com',
    message: "Bonjour, depuis ce matin aucun paiement par carte ne passe sur notre terminal. Nous avons des clients qui attendent, c'est urgent !",
  },
  {
    label: 'English · developer',
    name: 'Ana Ruiz',
    email: 'ana.ruiz@example.com',
    message: "I'm building a food delivery app in Jamaica. Does your API support split payments between restaurants and drivers? We launch in January.",
  },
]

function TryIt({ onLanded }) {
  const [f, setF] = useState({ name: '', email: '', company: '', message: '' })
  const [state, setState] = useState('idle')
  const [msg, setMsg] = useState('')

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const send = async (e) => {
    e.preventDefault()
    setState('sending')
    setMsg('')
    const sentAt = Date.now()
    try {
      await submitContact({ ...f, 'bot-field': '' })
      setState('waiting')
      for (let i = 0; i < 30; i++) {
        await new Promise((r) => setTimeout(r, 2000))
        const { leads } = await api.leads()
        const hit = leads.find(
          (l) => l.email === f.email && new Date(l.created_at).getTime() > sentAt - 60000 && l.triaged_at,
        )
        if (hit) {
          setState('done')
          onLanded(hit.id)
          return
        }
      }
      setState('idle')
      setMsg('Submitted. Netlify can take a moment to verify a submission; check the inbox in a minute.')
    } catch (err) {
      setState('idle')
      setMsg(err.message)
    }
  }

  return (
    <div className="try">
      <header className="page-head">
        <h1>Send a test lead</h1>
        <p className="muted">
          This is a real Netlify Form. When Netlify verifies the submission, a function stores it in Netlify Database and asks the AI to triage it. Watch it land in the inbox.
        </p>
      </header>
      <div className="samples">
        {SAMPLES.map((s) => (
          <button key={s.label} className="chip" onClick={() => setF({ name: s.name, email: s.email, company: '', message: s.message })}>
            {s.label}
          </button>
        ))}
      </div>
      <form className="form" onSubmit={send}>
        <label>
          Name
          <input value={f.name} onChange={set('name')} required maxLength={120} />
        </label>
        <label>
          Email
          <input type="email" value={f.email} onChange={set('email')} required maxLength={200} />
        </label>
        <label>
          <span>Company <span className="muted">(optional)</span></span>
          <input value={f.company} onChange={set('company')} maxLength={160} />
        </label>
        <label>
          Message
          <textarea value={f.message} onChange={set('message')} required rows={5} maxLength={2000} />
        </label>
        <p className="muted small">Please use made-up details. This demo inbox is public.</p>
        <button className="btn" disabled={state === 'sending' || state === 'waiting'}>
          {state === 'sending' ? 'Sending…' : state === 'waiting' ? 'AI is reading it…' : 'Send lead'}
        </button>
        {msg && <p className="muted">{msg}</p>}
      </form>
    </div>
  )
}
