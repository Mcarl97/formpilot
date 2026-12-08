import type { Config } from '@netlify/functions'

// Shows which AI Gateway settings this function receives. Never prints key values.
export default async () => {
  const get = (k: string) => process.env[k] ?? (globalThis as any).Netlify?.env?.get?.(k)
  const keys = ['ANTHROPIC_API_KEY', 'ANTHROPIC_BASE_URL', 'NETLIFY_AI_GATEWAY_KEY', 'NETLIFY_AI_GATEWAY_URL', 'NETLIFY_AI_GATEWAY_BASE_URL', 'OPENAI_API_KEY', 'OPENAI_BASE_URL']
  const present = Object.fromEntries(keys.map((k) => [k, Boolean(get(k))]))
  const urls = {
    ANTHROPIC_BASE_URL: get('ANTHROPIC_BASE_URL') ?? null,
    NETLIFY_AI_GATEWAY_URL: get('NETLIFY_AI_GATEWAY_URL') ?? null,
    NETLIFY_AI_GATEWAY_BASE_URL: get('NETLIFY_AI_GATEWAY_BASE_URL') ?? null,
    OPENAI_BASE_URL: get('OPENAI_BASE_URL') ?? null,
  }
  const related = Object.keys(process.env).filter((k) => /AI_GATEWAY|ANTHROPIC|OPENAI|GEMINI/.test(k))
  return Response.json({ present, urls, related, db: Boolean(get('NETLIFY_DB_URL')) })
}

export const config: Config = { path: '/api/health' }
