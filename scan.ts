import { AV_ENGINES } from '../data/engines'
import type { EngineVerdict, FileKind, Risk, ScanResult } from '../types'

export interface ScanInput {
  name: string
  size: number
  mime: string
  sha256: string
  head: Uint8Array
  sampleId?: string
  detectionsOverride?: number
  iocs?: string[]
}

const EXT_KIND: Record<string, FileKind> = {
  exe: 'binary', dll: 'binary', scr: 'binary', msi: 'binary', com: 'binary', sys: 'binary',
  ps1: 'script', vbs: 'script', js: 'script', bat: 'script', cmd: 'script', sh: 'script', py: 'script', hta: 'script',
  doc: 'office', docx: 'office', docm: 'office', xls: 'office', xlsx: 'office', xlsm: 'office', ppt: 'office', pptx: 'office', pptm: 'office',
  pdf: 'pdf',
  zip: 'archive', rar: 'archive', '7z': 'archive', iso: 'archive', gz: 'archive', tar: 'archive',
}

export const riskFromDetections = (d: number): Risk => (d >= 35 ? 'CRITICAL' : d >= 15 ? 'HIGH' : d >= 5 ? 'MEDIUM' : 'LOW')

function rng(seedHex: string) {
  let a = parseInt(seedHex.slice(0, 8), 16) >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

interface Signal {
  id: string
  label: string
  weight: number
  vector: string
  family: string
  yara?: string
}

const FAMILIES: Record<string, string[]> = {
  eicar: ['EICAR-Test-File', 'Eicar.TestFile', 'Win.Test.EICAR_HDB-1'],
  ransom: ['Ransom.Win32.Filecoder', 'Trojan-Ransom.Win32.Gen', 'Win32/Filecoder.NHQ', 'Ransom:Win32/Cryptor'],
  ps: ['HEUR:Trojan.PowerShell.Obfus', 'PowerShell/Obfuscated.A', 'Trojan.PS.Downloader'],
  office: ['Macro.Downloader.AutoOpen', 'W97M/Downloader.gen', 'Trojan.VBA.Agent'],
  pdf: ['PDF/JS.Exploit.Gen', 'Trojan.PDF.OpenAction', 'Heur.PDF.Embedded'],
  generic: ['Trojan.Generic', 'Gen:Variant.Suspicious', 'Heur.Packed.Unknown', 'Win32/Agent.gen'],
}

export function analyzeSignals(text: string, ext: string, mz: boolean, kind: FileKind): { signals: Signal[]; disguised: boolean } {
  const s: Signal[] = []
  const disguised = mz && kind !== 'binary' && ext !== ''
  if (text.includes('EICAR-STANDARD-ANTIVIRUS-TEST-FILE'))
    s.push({ id: 'eicar', label: 'Cadena de prueba EICAR', weight: 58, vector: 'Archivo de prueba EICAR (estándar de la industria)', family: 'eicar', yara: 'EICAR_Test_File' })
  if (/vssadmin(\.exe)?\s+delete\s+shadows|recoveryenabled\s+no|your files (have been|are) encrypted|\.encrypted\b|cipher\s+\/w/i.test(text))
    s.push({ id: 'ransom', label: 'Cadenas de ransomware (shadow copies / cifrado)', weight: 22, vector: 'Comportamiento de ransomware (borrado de shadow copies / cifrado)', family: 'ransom', yara: 'Ransomware_Behavior' })
  if (mz && /UPX[0-2!]/.test(text))
    s.push({ id: 'upx', label: 'Secciones UPX (binario empaquetado)', weight: 12, vector: 'Binario empaquetado con UPX', family: 'generic', yara: 'Packed_UPX_Section' })
  const inj = ['VirtualAllocEx', 'WriteProcessMemory', 'CreateRemoteThread', 'VirtualAlloc', 'NtUnmapViewOfSection'].filter((a) => text.includes(a))
  if (inj.length >= 2)
    s.push({ id: 'inject', label: `Imports de inyección (${inj.join(', ')})`, weight: 12, vector: 'Técnicas de inyección de procesos', family: 'generic' })
  if (disguised)
    s.push({ id: 'disguised', label: `Cabecera MZ con extensión .${ext}`, weight: 14, vector: 'Ejecutable PE disfrazado con extensión falsa', family: 'generic' })
  if (/-enc(odedcommand)?\s+[A-Za-z0-9+/=]{20,}|FromBase64String|\[char\]\s*\d+\s*\+|-join\s*\(|\bIEX\b|Invoke-Expression|-nop\s+-w\s+hidden/i.test(text))
    s.push({ id: 'psobf', label: 'PowerShell ofuscado (Base64 / IEX)', weight: 25, vector: 'Script PowerShell ofuscado (descarga y ejecución en memoria)', family: 'ps', yara: 'PowerShell_Obfuscated' })
  if (/DownloadString|DownloadFile|WScript\.Shell|ActiveXObject|certutil\s+-urlcache|bitsadmin\s+\/transfer|\bmshta\b/i.test(text))
    s.push({ id: 'dropper', label: 'Patrones de descarga/ejecución remota', weight: 16, vector: 'Script dropper / downloader', family: 'ps', yara: 'Suspicious_Script_Dropper' })
  if (/Auto_?Open|Document_Open|Workbook_Open/.test(text) && /Shell|CreateObject|URLDownloadToFile/i.test(text))
    s.push({ id: 'macro', label: 'Macro con auto-ejecución + Shell', weight: 24, vector: 'Macro VBA con auto-ejecución', family: 'office', yara: 'Office_Macro_AutoOpen' })
  if (/\/(JavaScript|JS)\b/.test(text) && /\/(OpenAction|AA|Launch)\b/.test(text))
    s.push({ id: 'pdfjs', label: 'JavaScript + OpenAction en PDF', weight: 16, vector: 'PDF con JavaScript embebido / OpenAction', family: 'pdf', yara: 'PDF_Embedded_JS' })
  return { signals: s, disguised }
}

export function runScan(input: ScanInput): ScanResult {
  const ext = input.name.includes('.') ? input.name.split('.').pop()!.toLowerCase() : ''
  const mz = input.head.length > 1 && input.head[0] === 0x4d && input.head[1] === 0x5a
  let kind: FileKind = EXT_KIND[ext] ?? 'other'
  if (mz && kind === 'other') kind = 'binary'
  const text = new TextDecoder('latin1').decode(input.head)
  const { signals, disguised } = analyzeSignals(text, ext, mz, kind)
  if (disguised) kind = 'binary'
  const r = rng(input.sha256)

  const base = kind === 'binary' ? 2 : kind === 'other' || kind === 'pdf' ? 0 : 1
  const macroExt = ['docm', 'xlsm', 'pptm'].includes(ext) ? 4 : 0
  const sum = signals.reduce((a, b) => a + b.weight, 0)
  let detections = base + macroExt + sum + (signals.length ? Math.floor(r() * 4) : Math.floor(r() * 2))
  detections = Math.max(0, Math.min(AV_ENGINES.length, detections))
  if (input.detectionsOverride !== undefined) detections = input.detectionsOverride

  // SUSP_PE_Header si es PE con empaquetado, inyección o extensión falsa
  const yara = new Set<string>()
  signals.forEach((s) => s.yara && yara.add(s.yara))
  if (mz && signals.some((s) => ['upx', 'inject', 'disguised'].includes(s.id))) yara.add('SUSP_PE_Header')

  const order = AV_ENGINES.map((_, i) => i)
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  const malicious = new Set(order.slice(0, detections))
  const top = [...signals].sort((a, b) => b.weight - a.weight)[0]
  const labels = FAMILIES[top?.family ?? 'generic']
  const engines: EngineVerdict[] = AV_ENGINES.map((name, i) => ({
    name,
    malicious: malicious.has(i),
    label: malicious.has(i) ? labels[Math.floor(r() * labels.length)] : 'Undetected',
  }))

  const vector = top ? top.vector : detections >= 5 ? 'Heurística genérica' : 'Sin indicadores relevantes'

  return {
    id: `${input.sha256.slice(0, 12)}-${Date.now().toString(36)}`,
    name: input.name,
    size: input.size,
    mime: input.mime || 'application/octet-stream',
    sha256: input.sha256,
    kind,
    detections,
    total: AV_ENGINES.length,
    risk: riskFromDetections(detections),
    yara: [...yara],
    engines,
    vector,
    iocs: [`sha256:${input.sha256}`, `filename:${input.name}`, ...(input.iocs ?? [])],
    signals: signals.map((s) => s.label),
    scannedAt: new Date().toISOString(),
    isSample: !!input.sampleId,
  }
}
