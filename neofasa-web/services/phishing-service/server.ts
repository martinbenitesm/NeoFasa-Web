import { createServer } from 'node:http'
import { analyzeEmail, type EmailFields } from '../../src/lib/phishing'

const PORT = Number(process.env.PORT || 4102)
const fields = ['subject', 'from', 'returnPath', 'receivedIp', 'replyTo', 'authResults', 'body'] as const

function send(res: any, status: number, payload: unknown) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*' })
  res.end(JSON.stringify(payload))
}

async function readJson(req: any) {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > 1024 * 1024) throw new Error('payload_too_large')
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

const server = createServer(async (req, res) => {
  const path = new URL(req.url || '/', 'http://phishing.local').pathname
  if (path === '/health') return send(res, 200, { service: 'phishing-service', status: 'ok' })
  if (path !== '/analyze' || req.method !== 'POST') return send(res, 404, { error: 'route_not_found' })
  try {
    const body = await readJson(req)
    const normalized = Object.fromEntries(fields.map((key) => [key, String(body[key] ?? '').slice(0, key === 'body' ? 50000 : 2048)])) as EmailFields
    return send(res, 200, analyzeEmail(normalized))
  } catch (error) {
    console.error('[phishing-service]', error)
    return send(res, 400, { error: 'invalid_analysis_request' })
  }
})

server.listen(PORT, '0.0.0.0', () => console.log(`[phishing-service] listening on :${PORT}`))
