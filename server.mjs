import { createServer } from 'node:http'

const PORT = Number(process.env.PORT || 4000)
const services = {
  malware: process.env.MALWARE_SERVICE_URL || 'http://malware-service:4101',
  phishing: process.env.PHISHING_SERVICE_URL || 'http://phishing-service:4102',
  quarantine: process.env.QUARANTINE_SERVICE_URL || 'http://quarantine-service:4103',
}

function send(res, status, payload) {
  const body = Buffer.from(JSON.stringify(payload))
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'content-length': body.length, 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET,POST,OPTIONS', 'access-control-allow-headers': 'Content-Type,Accept' })
  res.end(body)
}

async function readBody(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > 2 * 1024 * 1024) throw new Error('payload_too_large')
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

async function proxy(req, res, target) {
  const body = req.method === 'GET' ? undefined : await readBody(req)
  const upstream = await fetch(target, {
    method: req.method,
    headers: body ? { 'content-type': req.headers['content-type'] || 'application/json' } : undefined,
    body: body?.length ? body : undefined,
  })
  const data = Buffer.from(await upstream.arrayBuffer())
  res.writeHead(upstream.status, {
    'content-type': upstream.headers.get('content-type') || 'application/json',
    'content-length': data.length,
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'GET,POST,OPTIONS',
    'access-control-allow-headers': 'Content-Type,Accept',
  })
  res.end(data)
}

const server = createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET,POST,OPTIONS', 'access-control-allow-headers': 'Content-Type,Accept' })
    return res.end()
  }
  const path = new URL(req.url || '/', 'http://gateway.local').pathname
  try {
    if (path === '/api/health') {
      const checks = await Promise.all(Object.entries(services).map(async ([name, base]) => {
        try { const r = await fetch(`${base}/health`); return [name, r.ok] }
        catch { return [name, false] }
      }))
      return send(res, checks.every(([, ok]) => ok) ? 200 : 503, { service: 'api-gateway', status: checks.every(([, ok]) => ok) ? 'ok' : 'degraded', dependencies: Object.fromEntries(checks) })
    }
    if (path === '/api/scan' && req.method === 'POST') return await proxy(req, res, `${services.malware}/scan`)
    if (path === '/api/phishing/analyze' && req.method === 'POST') return await proxy(req, res, `${services.phishing}/analyze`)
    if (path === '/api/quarantine' && req.method === 'GET') return await proxy(req, res, `${services.quarantine}/quarantine`)
    if (path === '/api/quarantine' && req.method === 'POST') return await proxy(req, res, `${services.quarantine}/quarantine`)
    const sanitize = path.match(/^\/api\/quarantine\/([^/]+)\/sanitize$/)
    if (sanitize && req.method === 'POST') return await proxy(req, res, `${services.quarantine}/quarantine/${sanitize[1]}/sanitize`)
    return send(res, 404, { error: 'route_not_found', path })
  } catch (error) {
    console.error('[api-gateway]', error)
    return send(res, 502, { error: 'upstream_unavailable', message: error instanceof Error ? error.message : 'Error de upstream' })
  }
})

server.listen(PORT, '0.0.0.0', () => console.log(`[api-gateway] listening on :${PORT}`))
