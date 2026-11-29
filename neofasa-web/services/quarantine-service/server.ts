import { createServer } from 'node:http'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { SEED_ITEMS } from '../../src/data/seed'
import type { CdrReport, QuarantineItem } from '../../src/types'

const PORT = Number(process.env.PORT || 4103)
const DATA_FILE = process.env.QUARANTINE_DATA_FILE || '/data/quarantine.json'
let items: QuarantineItem[] = []
let writeQueue = Promise.resolve()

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

function persist() {
  writeQueue = writeQueue.then(async () => {
    await mkdir(dirname(DATA_FILE), { recursive: true })
    const tmp = `${DATA_FILE}.tmp`
    await writeFile(tmp, JSON.stringify(items, null, 2), 'utf8')
    await rename(tmp, DATA_FILE)
  })
  return writeQueue
}

async function initialize() {
  try {
    const saved = JSON.parse(await readFile(DATA_FILE, 'utf8'))
    items = Array.isArray(saved) ? saved : [...SEED_ITEMS]
  } catch {
    items = [...SEED_ITEMS]
    await persist()
  }
}

const server = createServer(async (req, res) => {
  const path = new URL(req.url || '/', 'http://quarantine.local').pathname
  if (path === '/health') return send(res, 200, { service: 'quarantine-service', status: 'ok', records: items.length })
  if (path === '/quarantine' && req.method === 'GET') return send(res, 200, items)
  if (path === '/quarantine' && req.method === 'POST') {
    try {
      const item = await readJson(req) as QuarantineItem
      if (!item || typeof item.id !== 'string' || typeof item.sha256 !== 'string' || typeof item.name !== 'string') return send(res, 400, { error: 'invalid_quarantine_item' })
      const duplicate = items.some((entry) => entry.sha256 === item.sha256 && entry.status === 'QUARANTINED')
      if (duplicate) return send(res, 409, { error: 'already_quarantined' })
      items = [item, ...items.filter((entry) => entry.id !== item.id)]
      await persist()
      return send(res, 201, item)
    } catch (error) {
      console.error('[quarantine-service]', error)
      return send(res, 400, { error: 'invalid_quarantine_request' })
    }
  }
  const sanitize = path.match(/^\/quarantine\/([^/]+)\/sanitize$/)
  if (sanitize && req.method === 'POST') {
    try {
      const { cdr } = await readJson(req) as { cdr: CdrReport }
      const id = decodeURIComponent(sanitize[1])
      const index = items.findIndex((entry) => entry.id === id)
      if (index < 0) return send(res, 404, { error: 'quarantine_item_not_found' })
      items = items.map((entry) => entry.id === id ? { ...entry, status: 'SANITIZED_CDR', cdr } : entry)
      await persist()
      return send(res, 200, items.find((entry) => entry.id === id))
    } catch (error) {
      console.error('[quarantine-service]', error)
      return send(res, 400, { error: 'invalid_sanitization_request' })
    }
  }
  return send(res, 404, { error: 'route_not_found' })
})

await initialize()
server.listen(PORT, '0.0.0.0', () => console.log(`[quarantine-service] listening on :${PORT}; ${items.length} records loaded`))
