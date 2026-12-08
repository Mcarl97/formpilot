# FormPilot

**An AI inbox for Netlify Forms.** FormPilot reads every form submission, sorts it, writes a reply in the sender's own language, and tracks it until the deal is won or lost.

Live demo: https://formpilot-inbox.netlify.app

Built for **Netlify Unwrapped**, Week 2, theme **Work tools**, with **Netlify AI Gateway** and **Netlify Database**.

## The problem

Contact forms are where small businesses get their best leads, and where those leads go to die. Submissions pile up in a list, nobody knows which ones are urgent, spam sits next to real customers, and in places like Haiti and the Caribbean the messages arrive in Haitian Creole, French, English and Spanish. A hot lead that waits two days goes to a competitor.

## What FormPilot does

1. **Catches every submission.** A Netlify Forms `formSubmitted` event function runs for each verified submission and stores it in Netlify Database.
2. **Triages it with AI.** One call through Netlify AI Gateway returns a category (hot lead, question, support, partnership, spam), an urgency score from 1 to 5, the language, a one-line summary and a short intent label.
3. **Drafts the reply in the sender's language.** The draft is written in the language of the message. Buttons rewrite it in a warm, formal or short tone, or translate it to English, French, Haitian Creole or Spanish.
4. **Runs a pipeline.** Each lead moves New, Replied, Won or Lost (drag and drop or one click). Every change is saved with a timestamp in a history log.
5. **Shows what's happening.** The Insights page reads live from the database: leads this week, leads waiting, average time to reply, wins, spam caught, requests by type and by language, and AI usage with an estimate of the Netlify credits it cost.

FormPilot drafts; you send. It never emails anyone by itself. "Open in email app" opens your own mail app with the reply filled in.

## How it uses Netlify

| Primitive | What it does in FormPilot |
|---|---|
| **AI Gateway** | All AI calls (`claude-haiku-5-5` through the Anthropic SDK). No provider account or API key of my own: the gateway provides `ANTHROPIC_API_KEY` and `ANTHROPIC_BASE_URL` at runtime. |
| **Netlify Database** | Postgres via `@netlify/database`. Tables `leads`, `lead_events` (history) and `ai_calls` (usage log and rate limit). Schema and demo data ship as migrations in `netlify/database/migrations/` and are applied on deploy. |
| **Netlify Forms** | The test page is a real Netlify Form (`public/__forms.html`). |
| **Netlify Functions** | `on-form` (form event), `leads`, `ai`, `stats`, `ingest`, and `reset-demo`, a scheduled function that resets the public demo every night. |

### Keeping AI costs under control

- Each lead is triaged **once** and the result is stored. Opening a lead never calls the AI again.
- Every AI call is logged in `ai_calls`. FormPilot stops calling the AI after **60 successful calls per hour** (configurable with `FORMPILOT_AI_CAP`), so a spam wave can't drain the team's credits. Leads that arrive over the limit are saved and wait for triage.
- The prompt treats the submission as untrusted text and tells the model never to follow instructions inside it, and never to invent prices or features.

## Try it

1. Open the live demo. The inbox holds 17 demo leads for **Lakay Pay**, a fictional payments business. Every name, email and phone number is made up.
2. Go to **Send a test lead**, pick a sample (or write your own, with made-up details) and send it.
3. When Netlify verifies the submission, it lands in the inbox already triaged, with a reply draft.

### A demo that stays clean

The demo inbox is public, so a scheduled function (`reset-demo`, every night at 08:00 UTC) restores it: demo leads get their original status back, visitor notes are cleared, timestamps shift so the demo looks fresh, visitor test leads older than two days are removed, and the demo leads are triaged again by the AI.

## Use it with your own sites

`/api/ingest` accepts leads from your other Netlify sites. Set `FORMPILOT_INGEST_KEY` on the FormPilot site, then add an outgoing **form submission** webhook on the other site pointing to `https://<your-formpilot>/api/ingest?key=<that key>`. The endpoint is disabled when the key isn't set. Set `FORMPILOT_BUSINESS` to describe your own business so replies fit it.

## Run it yourself

```
git clone https://github.com/Mcarl97/formpilot
cd formpilot
npm install
```

Create a Netlify site from the repo on a credit-based plan with AI features enabled, and turn on form detection for the site. The database and migrations are provisioned automatically on deploy. For local work, `netlify dev` starts a local database; the AI Gateway needs one production deploy first.

## Limitations

- The demo inbox is public and has no login, so anyone can change a lead's status or notes. A real deployment would put it behind Netlify Identity or another login.
- AI triage can be wrong. The category and draft are suggestions for a person to check before replying.
- Replies are not sent by FormPilot.

## Stack

React 19 and Vite, Netlify Functions (TypeScript), Netlify Database (Postgres), Netlify AI Gateway with the Anthropic SDK, Netlify Forms.

## Team

Carl Mesidor, built with Claude as a coding partner.
