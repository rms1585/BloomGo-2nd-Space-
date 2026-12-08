// AI provider layer. No API keys live in this app.
// Order of preference:
//   1. Claude artifact runtime (window.claude.use('sample')) when the app runs as a Claude Artifact.
//   2. Your own backend endpoint, set at build time with VITE_AI_ENDPOINT. The backend holds the key.
//      Contract: POST { system, messages:[{role,content}], json:boolean } -> { text }
//   3. Demo mode: built-in sample answers, so the UI always works.

export const CONTEXT = `You are BloomGo AI, the assistant inside BloomGo's internal workspace. BloomGo provides lithium batteries for electric auto rickshaws (easy bikes) in Bangladesh. It sells and leases batteries, tracks every battery through the BloomGo app (charge cycles, location, health), and offers service: swaps, repairs, warranty and charging. Customers are rickshaw garage owners (who run fleets of 5 to 60 rickshaws) and individual drivers. Money is in Bangladeshi taka (৳). When you lack real company data, say figures are illustrative. Reply in the user's language (Bangla or English). Be concise and practical.`

const ENDPOINT = import.meta.env.VITE_AI_ENDPOINT || ''

let provider = null // { kind, chat(messages,{onText}), json(prompt) }
let readyPromise = null

export class AIOff extends Error {
  constructor() { super('AI is off'); this.code = 'off' }
}

function extractJSON(text) {
  const m = String(text || '').match(/\{[\s\S]*\}/)
  if (!m) throw Object.assign(new Error('No JSON in reply'), { code: 'parse_error' })
  return JSON.parse(m[0])
}

async function artifactProvider() {
  const s = await window.claude.use('sample')
  if (!s) return null
  return {
    kind: 'artifact',
    async chat(messages, { onText } = {}) {
      const r = await s(messages, { cache: false, onText: onText ? ({ text }) => onText(text) : undefined })
      return r.text
    },
    async json(prompt) {
      try { return await s.json(prompt, { modelTier: 'default' }) }
      catch (e) {
        if (e && e.code && e.code !== 'parse_error') throw e
        const r = await s(prompt, { modelTier: 'default' })
        return extractJSON(r.text)
      }
    },
  }
}

function endpointProvider() {
  const call = async (body) => {
    const res = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    if (!res.ok) throw Object.assign(new Error(`AI server error ${res.status}`), { code: 'http' })
    const data = await res.json()
    return data.text || ''
  }
  return {
    kind: 'endpoint',
    async chat(messages, { onText } = {}) {
      const text = await call({ system: CONTEXT + '\n\nFormat replies in Markdown.', messages, json: false })
      onText && onText(text)
      return text
    },
    async json(prompt) {
      return extractJSON(await call({ system: CONTEXT, messages: [{ role: 'user', content: prompt }], json: true }))
    },
  }
}

export function initAI() {
  if (readyPromise) return readyPromise
  readyPromise = (async () => {
    try {
      if (window.claude?.use) provider = await artifactProvider()
    } catch { provider = null }
    if (!provider && ENDPOINT) provider = endpointProvider()
    return provider ? provider.kind : 'demo'
  })()
  return readyPromise
}

export async function chat(messages, opts) {
  await initAI()
  if (!provider) throw new AIOff()
  // The artifact runtime has no system prompt slot, so the context rides on the first user turn.
  const hist = provider.kind === 'artifact'
    ? messages.map((m, i) => (i === 0 ? { ...m, content: CONTEXT + '\n\nFormat replies in Markdown.\n\n' + m.content } : m))
    : messages
  return provider.chat(hist, opts)
}

export async function askJSON(prompt) {
  await initAI()
  if (!provider) throw new AIOff()
  const full = (provider.kind === 'artifact' ? CONTEXT + '\n\n' : '') + prompt + '\n\nReturn only valid JSON, no prose, no code fences.'
  return provider.json(full)
}

export const isOff = (e) => e && (e.code === 'off' || e.code === 'not_granted')
