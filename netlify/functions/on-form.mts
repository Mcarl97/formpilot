import type { FormSubmittedEvent } from '@netlify/functions'
import { insertLead, normalizeSubmission } from '../lib/db.mts'
import { aiBudgetLeft, triageLead } from '../lib/ai.mts'

// Fires for every verified Netlify Forms submission on this site.
export default {
  async formSubmitted(event: FormSubmittedEvent) {
    const data = (event.data ?? {}) as Record<string, unknown>
    if (data['bot-field']) return // honeypot filled: a bot
    const lead = normalizeSubmission(data)
    if (!lead.message && !lead.email) return
    const row = await insertLead(lead, 'netlify-forms', String(data['form-name'] ?? 'contact'), data)
    if ((await aiBudgetLeft()) > 0) {
      try {
        await triageLead(row)
      } catch (err) {
        console.error('triage failed', err)
      }
    }
  },
}
