export type Risk = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
export type FileKind = 'binary' | 'script' | 'office' | 'pdf' | 'archive' | 'other'
export type Severity = 'medium' | 'high' | 'critical'

export interface YaraRule {
  id: string
  severity: Severity
  desc: string
  snippet: string
}

export interface EngineVerdict {
  name: string
  malicious: boolean
  label: string
}

export interface ScanResult {
  id: string
  name: string
  size: number
  mime: string
  sha256: string
  kind: FileKind
  detections: number
  total: number
  risk: Risk
  yara: string[]
  engines: EngineVerdict[]
  vector: string
  iocs: string[]
  signals: string[]
  scannedAt: string
  isSample: boolean
}

export interface CdrReport {
  completedAt: string
  removed: string[]
  verdict: 'CLEAN / RECONSTRUCTED'
  reconstructedSha256: string
}

export type QStatus = 'QUARANTINED' | 'SANITIZED_CDR'

export interface QuarantineItem {
  id: string
  ts: string
  name: string
  sha256: string
  size: number
  mime: string
  kind: FileKind
  vector: string
  risk: Risk
  detections: number
  total: number
  yara: string[]
  iocs: string[]
  status: QStatus
  cdr?: CdrReport
}
