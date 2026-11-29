import { createServer } from 'node:http'
import { runScan } from '../../src/lib/scan'

const PORT = Number(process.env.PORT || 4101)
const MAX_HEAD_BYTES = 64 * 1024

function send(res: any, status: number, payload: unknown) {
  const body = JSON.stringify(payload)
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*' })
  res.end(body)
}

async function readJson(req: any) {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > 2 * 1024 * 1024) throw new Error('payload_too_large')
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

const server = createServer(async (req, res) => {
  const path = new URL(req.url || '/', 'http://malware.local').pathname
  if (path === '/health') return send(res, 200, { service: 'malware-service', status: 'ok' })
  if (path !== '/scan' || req.method !== 'POST') return send(res, 404, { error: 'route_not_found' })
  try {
    const body = await readJson(req)
    if (typeof body.name !== 'string' || !body.name.trim()) return send(res, 400, { error: 'invalid_name' })
    if (!/^[a-f0-9]{64}$/i.test(body.sha256 || '')) return send(res, 400, { error: 'invalid_sha256' })
    const head = Buffer.from(body.headBase64 || '', 'base64')
    if (head.length > MAX_HEAD_BYTES) return send(res, 413, { error: 'head_exceeds_64kb' })
    const result = runScan({
      name: body.name.slice(0, 255),
      size: Math.max(0, Number(body.size) || 0),
      mime: String(body.mime || 'application/octet-stream').slice(0, 160),
      sha256: body.sha256.toLowerCase(),
      head: new Uint8Array(head),
      sampleId: typeof body.sampleId === 'string' ? body.sampleId : undefined,
      detectionsOverride: Number.isInteger(body.detectionsOverride) ? body.detectionsOverride : undefined,
      iocs: Array.isArray(body.iocs) ? body.iocs.filter((v: unknown) => typeof v === 'string').slice(0, 30) : undefined,
    })
    return send(res, 200, result)
  } catch (error) {
    console.error('[malware-service]', error)
    return send(res, 400, { error: 'invalid_scan_request', message: error instanceof Error ? error.message : 'bad request' })
  }
})

server.listen(PORT, '0.0.0.0', () => console.log(`[malware-service] listening on :${PORT}`))
