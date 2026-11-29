import type { QuarantineItem } from '../types'

const ago = (min: number) => new Date(Date.now() - min * 60_000).toISOString()

export const SEED_ITEMS: QuarantineItem[] = [
  {
    id: 'seed-1', ts: ago(14), name: 'svchost_update.exe',
    sha256: '9f2c1a7e4b6d03a58c91e7f2d4b8a6035ce1f9b7d2a4c68e0b13f5a79d8c2e41',
    size: 2_457_600, mime: 'application/x-msdownload', kind: 'binary',
    vector: 'Dropper PE empaquetado (UPX) vía adjunto de correo', risk: 'CRITICAL', detections: 52, total: 64,
    yara: ['SUSP_PE_Header', 'Packed_UPX_Section', 'Ransomware_Behavior'],
    iocs: ['ip:203.0.113.88 (C2)', 'url:hxxp://update-svc[.]example[.]invalid/b.bin'], status: 'QUARANTINED',
  },
  {
    id: 'seed-2', ts: ago(95), name: 'Presupuesto_2026_Q1.xlsm',
    sha256: 'c47be0129a3d5f68e1b7042c9d6a8f13e5b20c7d49a1f8e63b5d02c7a94e8f16',
    size: 318_976, mime: 'application/vnd.ms-excel.sheet.macroEnabled.12', kind: 'office',
    vector: 'Macro VBA con auto-ejecución (spearphishing)', risk: 'HIGH', detections: 31, total: 64,
    yara: ['Office_Macro_AutoOpen'], iocs: ['url:hxxp://update-sheet[.]example[.]invalid/gate.php'], status: 'QUARANTINED',
  },
  {
    id: 'seed-3', ts: ago(240), name: 'invoice_8842.pdf',
    sha256: '5ab38d7c0e91f246b3d8a5c7e02f19d64b8a3c5e7f10d29a6c4b8e3f7a15d902',
    size: 154_624, mime: 'application/pdf', kind: 'pdf',
    vector: 'PDF con JavaScript embebido / OpenAction', risk: 'MEDIUM', detections: 11, total: 64,
    yara: ['PDF_Embedded_JS'], iocs: ['url:hxxp://docs-view[.]example[.]invalid/open'], status: 'QUARANTINED',
  },
  {
    id: 'seed-4', ts: ago(1380), name: 'informe_ventas.docm',
    sha256: 'e1d90b34f7a2c586d0e3b91a47c8f5260d3b7e1a9c4f82d6053b8a1e7c94f2d0',
    size: 203_776, mime: 'application/vnd.ms-word.document.macroEnabled.12', kind: 'office',
    vector: 'Macro VBA con auto-ejecución', risk: 'HIGH', detections: 27, total: 64,
    yara: ['Office_Macro_AutoOpen'], iocs: ['url:hxxp://report-sync[.]example[.]invalid/x'], status: 'SANITIZED_CDR',
    cdr: {
      completedAt: ago(1370),
      removed: ['vbaProject.bin (macros VBA)', 'Relaciones externas (oleObject / attachedTemplate)'],
      verdict: 'CLEAN / RECONSTRUCTED',
      reconstructedSha256: '2b7f4e91c05a83d6f1e9b402c7a5d83e0f6b19c4a7d2e58b3f0c91a6d4e7b825',
    },
  },
]
