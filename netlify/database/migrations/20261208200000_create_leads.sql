CREATE TABLE leads (
  id SERIAL PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  source TEXT NOT NULL DEFAULT 'demo',
  form_name TEXT,
  name TEXT,
  email TEXT,
  phone TEXT,
  company TEXT,
  message TEXT NOT NULL DEFAULT '',
  raw JSONB NOT NULL DEFAULT '{}'::jsonb,
  category TEXT,
  urgency INT,
  language TEXT,
  summary TEXT,
  intent TEXT,
  reply_subject TEXT,
  reply_draft TEXT,
  status TEXT NOT NULL DEFAULT 'new',
  notes TEXT NOT NULL DEFAULT '',
  ai_model TEXT,
  triaged_at TIMESTAMPTZ,
  replied_at TIMESTAMPTZ,
  closed_at TIMESTAMPTZ
);

CREATE INDEX leads_status_idx ON leads (status);
CREATE INDEX leads_created_idx ON leads (created_at DESC);

CREATE TABLE lead_events (
  id SERIAL PRIMARY KEY,
  lead_id INT NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  at TIMESTAMPTZ NOT NULL DEFAULT now(),
  kind TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT ''
);

CREATE INDEX lead_events_lead_idx ON lead_events (lead_id, at);

CREATE TABLE ai_calls (
  id SERIAL PRIMARY KEY,
  at TIMESTAMPTZ NOT NULL DEFAULT now(),
  lead_id INT,
  purpose TEXT NOT NULL,
  model TEXT NOT NULL,
  input_tokens INT NOT NULL DEFAULT 0,
  output_tokens INT NOT NULL DEFAULT 0,
  ok BOOLEAN NOT NULL DEFAULT true
);

CREATE INDEX ai_calls_at_idx ON ai_calls (at);
