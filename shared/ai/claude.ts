// The one place QuePedo talks to Claude.
//
// Server-only: it reads ANTHROPIC_API_KEY. Deliberately NOT re-exported from
// shared/index.ts, so the Expo bundle never pulls in the SDK. Import it by path
// (`@chingon/shared/ai/claude`) from server actions and scripts.
//
// Every caller asks for JSON and validates the result with its own Zod schema.
// When the caller passes a JSON schema, structured outputs make the API return
// exactly that shape; without one (shapes the schema subset can't express, like
// the grammar union) we parse the text and let Zod decide.
import Anthropic from '@anthropic-ai/sdk'

/** Max picked Sonnet for every AI task (2026-12): better Spanish than Haiku, a fraction of Opus. */
export const CLAUDE_MODEL = 'claude-sonnet-5-5'

export type ClaudeEffort = 'low' | 'medium' | 'high'

export class ClaudeError extends Error {
  constructor(
    public code: 'KEY_MISSING' | 'REFUSED' | 'TRUNCATED' | 'EMPTY' | 'BAD_JSON',
    message: string,
  ) {
    super(message)
    this.name = 'ClaudeError'
  }
}

let cachedClient: Anthropic | null = null

export function getClaude(apiKey: string | undefined = process.env.ANTHROPIC_API_KEY): Anthropic {
  if (!apiKey) throw new ClaudeError('KEY_MISSING', 'ANTHROPIC_API_KEY is not set')
  if (!cachedClient || cachedClient.apiKey !== apiKey) {
    cachedClient = new Anthropic({ apiKey })
  }
  return cachedClient
}

export interface ClaudeJsonOptions {
  prompt: string
  system?: string
  /** JSON schema for structured outputs. The root must be an object. */
  schema?: Record<string, unknown>
  /** Defaults to medium. Use low for quick lookups (translation, single words). */
  effort?: ClaudeEffort
  maxTokens?: number
  client?: Anthropic
}

/** Ask Claude for JSON and return it parsed but unvalidated: callers run Zod on it. */
export async function claudeJson(opts: ClaudeJsonOptions): Promise<unknown> {
  const client = opts.client ?? getClaude()

  const response = await client.beta.messages.create({
    model: CLAUDE_MODEL,
    max_tokens: opts.maxTokens ?? 16000,
    // On a safety decline the API retries on a fallback model inside the same
    // call instead of returning nothing. Spanish vocab should never trip it, but
    // it costs nothing when it doesn't.
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    ...(opts.system ? { system: opts.system } : {}),
    output_config: {
      effort: opts.effort ?? 'medium',
      ...(opts.schema ? { format: { type: 'json_schema' as const, schema: opts.schema } } : {}),
    },
    messages: [{ role: 'user', content: opts.prompt }],
  })

  if (response.stop_reason === 'refusal') {
    throw new ClaudeError('REFUSED', response.stop_details?.explanation ?? 'Claude declined the request')
  }
  if (response.stop_reason === 'max_tokens') {
    throw new ClaudeError('TRUNCATED', 'Claude ran out of output tokens')
  }

  const text = response.content
    .flatMap((block) => (block.type === 'text' ? [block.text] : []))
    .join('')
    .trim()
  if (!text) throw new ClaudeError('EMPTY', 'Claude returned no text')

  try {
    return JSON.parse(stripFences(text))
  } catch {
    throw new ClaudeError('BAD_JSON', 'Claude returned invalid JSON')
  }
}

/** Without a schema the model may still wrap JSON in a ```json fence. */
function stripFences(text: string): string {
  const fenced = text.match(/^```(?:json)?\s*\n?([\s\S]*?)\n?```$/)
  return fenced ? fenced[1].trim() : text
}
