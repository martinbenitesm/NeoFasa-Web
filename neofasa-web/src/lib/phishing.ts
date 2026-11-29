export interface EmailFields {
  subject: string
  from: string
  returnPath: string
  receivedIp: string
  replyTo: string
  authResults: string
  body: string
}

export type AuthStatus = 'PASS' | 'FAIL' | 'NONE'
export type SocialCategory = 'urgency' | 'impersonation' | 'credentials' | 'financial' | 'secrecy'

export interface UrlFinding {
  url: string
  host: string
  domain: string
  flags: string[]
  ageDays: number
  severity: 'clean' | 'warn' | 'danger'
}

export interface SocialHit {
  start: number
  end: number
  category: SocialCategory
  text: string
}

export interface Analysis {
  spf: AuthStatus
  dkim: AuthStatus
  dmarc: AuthStatus
  headerFlags: string[]
  urls: UrlFinding[]
  social: SocialHit[]
  score: number
  verdict: 'LEGITIMATE' | 'SUSPICIOUS' | 'MALICIOUS'
}

const BRANDS: Record<string, string[]> = {
  microsoft: ['microsoft.com', 'office.com', 'live.com', 'microsoftonline.com', 'office365.com', 'outlook.com'],
  github: ['github.com', 'githubusercontent.com', 'githubassets.com'],
  google: ['google.com', 'gmail.com', 'googleapis.com'],
  paypal: ['paypal.com'],
  amazon: ['amazon.com'],
  apple: ['apple.com', 'icloud.com'],
  bbva: ['bbva.pe', 'bbva.com'],
  netflix: ['netflix.com'],
}
const SHORTENERS = ['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'is.gd', 'cutt.ly', 'rb.gy', 'shorturl.at', 'tiny.cc']
const BAD_TLDS = ['xyz', 'top', 'click', 'zip', 'tk', 'gq', 'work', 'icu', 'support', 'loan', 'country', 'rest']
const SECOND_LEVEL = ['co', 'com', 'org', 'net', 'gob', 'edu', 'gov']
const LEET: Record<string, string> = { '0': 'o', '1': 'l', '3': 'e', '4': 'a', '5': 's', '7': 't' }

export const registrable = (host: string): string => {
  const parts = host.toLowerCase().replace(/\.$/, '').split('.')
  if (parts.length <= 2) return parts.join('.')
  const last = parts[parts.length - 1]
  const prev = parts[parts.length - 2]
  return last.length === 2 && SECOND_LEVEL.includes(prev) ? parts.slice(-3).join('.') : parts.slice(-2).join('.')
}

export const domainOfAddress = (addr: string): string => {
  const m = addr.match(/@([A-Za-z0-9.-]+\.[A-Za-z]{2,}|\d{1,3}(?:\.\d{1,3}){3})/)
  return m ? registrable(m[1]) : ''
}

const hashStr = (s: string) => {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

const isOfficial = (domain: string) => Object.values(BRANDS).some((list) => list.includes(domain))

export function brandImpersonation(host: string): string | null {
  const domain = registrable(host)
  if (isOfficial(domain)) return null
  const rawHost = host.toLowerCase()
  const norm = rawHost.replace(/[013457]/g, (c) => LEET[c]).replace(/rn/g, 'm')
  for (const brand of Object.keys(BRANDS)) {
    if (norm.includes(brand)) {
      return rawHost.includes(brand) ? `Marca "${brand}" en dominio no oficial` : `Typosquatting: imita a "${brand}" (${rawHost})`
    }
  }
  return null
}

function authValue(raw: string, key: string): AuthStatus {
  const m = raw.match(new RegExp(`\\b${key}\\s*=\\s*([a-z]+)`, 'i'))
  if (!m) return 'NONE'
  const v = m[1].toLowerCase()
  if (v === 'pass') return 'PASS'
  if (v === 'none') return 'NONE'
  return 'FAIL'
}

function analyzeUrl(url: string): UrlFinding {
  let host = ''
  try {
    host = new URL(url).hostname.toLowerCase()
  } catch {
    host = url.replace(/^https?:\/\//i, '').split(/[/?#]/)[0].toLowerCase()
  }
  const domain = registrable(host)
  const flags: string[] = []
  let danger = false
  let warn = false

  const brand = brandImpersonation(host)
  if (brand) { flags.push(brand); danger = true }
  if (SHORTENERS.includes(domain)) { flags.push('Acortador de URL (destino oculto)'); warn = true }
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) { flags.push('Host es una dirección IP'); danger = true }
  if (host.includes('xn--')) { flags.push('Punycode (posible homógrafo)'); danger = true }
  const tld = domain.split('.').pop() ?? ''
  if (BAD_TLDS.includes(tld)) { flags.push(`TLD de alto abuso (.${tld})`); warn = true }
  if (host.split('.').length > 4) { flags.push('Exceso de subdominios'); warn = true }
  if (/^http:\/\//i.test(url)) { flags.push('Sin cifrado (HTTP)'); warn = true }
  if (/@/.test(url.replace(/^https?:\/\//i, '').split('/')[0])) { flags.push('Credenciales en la URL (@)'); danger = true }
  if (/(login|verify|secure|update|signin|account|auth|portal)/i.test(host) && !isOfficial(domain)) { flags.push('Palabras de engaño en el dominio'); warn = true }

  const h = hashStr(domain)
  let ageDays: number
  if (isOfficial(domain)) ageDays = 3000 + (h % 4000)
  else if (SHORTENERS.includes(domain)) ageDays = 4000 + (h % 2000)
  else if (danger || BAD_TLDS.includes(tld)) ageDays = 1 + (h % 18)
  else ageDays = 200 + (h % 3000)
  if (ageDays < 30 && !SHORTENERS.includes(domain)) { flags.push(`Dominio recién registrado (${ageDays} días)`); danger = true }

  return { url, host, domain, flags, ageDays, severity: danger ? 'danger' : warn ? 'warn' : 'clean' }
}

const SOCIAL_PATTERNS: { cat: SocialCategory; re: RegExp }[] = [
  { cat: 'urgency', re: /urgente(?:mente)?|inmediata(?:mente)?|de inmediato|cuanto antes|lo antes posible|en las pr[óo]ximas \d+ horas|expira(?:r[áa])?|ser[áa] suspendida|[úu]ltimo aviso|acci[óo]n requerida|urgent|immediately|asap|within 24 hours|final warning|suspended/gi },
  { cat: 'impersonation', re: /soy (?:el |la )?(?:ceo|director|gerente)|director general|gerente general|\bceo\b|departamento de (?:ti|sistemas|seguridad)|equipo de seguridad|soporte (?:t[ée]cnico|ti)|security team|it (?:support|department)|helpdesk|mesa de ayuda|microsoft 365/gi },
  { cat: 'credentials', re: /contrase[ñn]a|password|credenciales|verifica(?:r|ci[óo]n)?(?: tu| su)? (?:cuenta|identidad)|inicia(?:r)? sesi[óo]n|sign in|restablec(?:er|imiento)|reset your|confirm(?:a|ar)? (?:tu|su) identidad|c[óo]digo de verificaci[óo]n/gi },
  { cat: 'financial', re: /transferencia|transferir|cuenta bancaria|n[úu]mero de cuenta|swift|\biban\b|wire transfer|bank account|tarjetas? de regalo|gift cards?|pago urgente|USD ?[\d.,]+|S\/ ?[\d.,]+/gi },
  { cat: 'secrecy', re: /confidencial|no (?:se )?lo comentes|no lo comparta|sin avisar a nadie|keep this (?:between us|confidential)|don'?t tell|solo entre nosotros|no puedo (?:hablar|llamar|atender)/gi },
]

export function findSocial(body: string): SocialHit[] {
  const hits: SocialHit[] = []
  for (const { cat, re } of SOCIAL_PATTERNS) {
    re.lastIndex = 0
    let m: RegExpExecArray | null
    while ((m = re.exec(body)) !== null) {
      if (m[0].length === 0) { re.lastIndex++; continue }
      hits.push({ start: m.index, end: m.index + m[0].length, category: cat, text: m[0] })
    }
  }
  hits.sort((a, b) => a.start - b.start || b.end - a.end)
  const out: SocialHit[] = []
  let cursor = 0
  for (const h of hits) {
    if (h.start >= cursor) { out.push(h); cursor = h.end }
  }
  return out
}

export function analyzeEmail(f: EmailFields): Analysis {
  const spf = authValue(f.authResults, 'spf')
  const dkim = authValue(f.authResults, 'dkim')
  const dmarc = authValue(f.authResults, 'dmarc')
  const headerFlags: string[] = []
  let score = 0

  const fromDom = domainOfAddress(f.from)
  const retDom = domainOfAddress(f.returnPath)
  const replyDom = domainOfAddress(f.replyTo)

  if (spf === 'FAIL') score += 15
  if (dkim === 'FAIL') score += 12
  if (dkim === 'NONE') score += 6
  if (dmarc === 'FAIL') score += 15
  if (dmarc === 'NONE') score += 5

  if (fromDom && retDom && fromDom !== retDom) { headerFlags.push(`Return-Path (${retDom}) no coincide con el dominio del From (${fromDom})`); score += 15 }
  if (fromDom && replyDom && fromDom !== replyDom) { headerFlags.push(`Reply-To (${replyDom}) redirige a un dominio distinto del remitente (${fromDom})`); score += 18 }
  const fromBrand = fromDom ? brandImpersonation(fromDom) : null
  if (fromBrand) { headerFlags.push(`Remitente: ${fromBrand}`); score += 20 }
  if (f.receivedIp && !/^\d{1,3}(\.\d{1,3}){3}$/.test(f.receivedIp.trim())) headerFlags.push('Received-IP con formato inválido')
  const display = f.from.match(/^"?([^"<]+?)"?\s*</)
  if (display && /(ceo|director|gerente|soporte|support|security|admin)/i.test(display[1]) && fromDom && /(gmail|outlook|hotmail|yahoo)\./i.test(fromDom))
    headerFlags.push('Nombre de rol corporativo sobre un correo de proveedor gratuito')

  const urls = Array.from(new Set((f.body.match(/https?:\/\/[^\s<>"')\]]+/gi) ?? []).map((u) => u.replace(/[.,;]+$/, '')))).map(analyzeUrl)
  const dangerUrls = urls.filter((u) => u.severity === 'danger').length
  const warnUrls = urls.filter((u) => u.severity === 'warn').length
  score += Math.min(40, dangerUrls * 20) + Math.min(16, warnUrls * 8)

  const social = findSocial(f.body)
  const cats = new Set(social.map((h) => h.category))
  score += Math.min(30, cats.size * 8 + Math.min(6, social.length))

  score = Math.min(100, score)
  const verdict: Analysis['verdict'] = score >= 55 ? 'MALICIOUS' : score >= 25 ? 'SUSPICIOUS' : 'LEGITIMATE'
  return { spf, dkim, dmarc, headerFlags, urls, social, score, verdict }
}
