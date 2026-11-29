import { useEffect, useRef, useState } from 'react'
import { Biohazard, Download, ShieldCheck, Wand2, X } from 'lucide-react'
import { useStore } from '@neofasa/shared'
import { clockTime, formatBytes, sha256Hex, shortHash, sleep } from '../lib/format'
import { RISK_STYLE } from '../lib/ui'
import { YARA_RULES } from '../data/yara'
import type { CdrReport, FileKind, QuarantineItem } from '../types'

interface Step { log: string; removed?: string }

const CDR_STEPS: Record<FileKind, Step[]> = {
  office: [
    { log: 'Abriendo contenedor OOXML/OLE en sandbox aislado' },
    { log: 'Extrayendo estructura: [Content_Types].xml, document.xml, styles.xml, vbaProject.bin' },
    { log: 'Macro VBA detectada: AutoOpen() → Shell(...)', removed: 'vbaProject.bin (macros VBA / AutoOpen)' },
    { log: 'Eliminando objetos OLE incrustados, DDE y plantillas remotas', removed: 'Relaciones externas (oleObject / attachedTemplate / DDE)' },
    { log: 'Reconstruyendo documento limpio: texto, estilos e imágenes revalidadas' },
    { log: 'Validando esquema OOXML y recalculando SHA-256' },
  ],
  pdf: [
    { log: 'Parseando árbol de objetos PDF en sandbox' },
    { log: 'Extrayendo páginas, fuentes e imágenes' },
    { log: 'Acción /OpenAction + /JavaScript detectada', removed: 'JavaScript embebido y /OpenAction' },
    { log: 'Eliminando /Launch, /EmbeddedFiles y /URI sospechosos', removed: 'Acciones /Launch y archivos adjuntos embebidos' },
    { log: 'Reconstruyendo PDF desde contenido visual verificado' },
    { log: 'Validando estructura y recalculando SHA-256' },
  ],
  script: [
    { log: 'Analizando script en modo estático (sin ejecución)' },
    { log: 'Extrayendo AST y literales codificados (Base64/IEX)' },
    { log: 'Neutralizando cadenas de ejecución y descarga', removed: 'Comandos de ejecución (IEX / DownloadString)' },
    { log: 'Reconstruyendo como texto inerte (.txt) con cabecera de advertencia' },
    { log: 'Recalculando SHA-256 del artefacto saneado' },
  ],
  binary: [
    { log: 'Binario ejecutable: no existe reconstrucción funcional segura' },
    { log: 'Extrayendo metadatos, cabeceras PE e imports para el reporte' },
    { log: 'Eliminando payload ejecutable', removed: 'Secciones .text/.data (payload ejecutable)' },
    { log: 'Generando contenedor inerte con reporte forense' },
    { log: 'Recalculando SHA-256 del artefacto saneado' },
  ],
  archive: [
    { log: 'Listando contenido del archivo comprimido' },
    { log: 'Extrayendo miembros y aplicando CDR por tipo', removed: 'Miembros ejecutables / scripts' },
    { log: 'Reempaquetando archivo con miembros saneados' },
    { log: 'Recalculando SHA-256' },
  ],
  other: [
    { log: 'Inspeccionando estructura del archivo' },
    { log: 'Eliminando datos embebidos no esenciales', removed: 'Datos embebidos activos' },
    { log: 'Reconstruyendo archivo limpio' },
    { log: 'Recalculando SHA-256' },
  ],
}

function CdrConsole({ item, onClose }: { item: QuarantineItem; onClose: () => void }) {
  const { sanitize, toast } = useStore()
  const [lines, setLines] = useState<string[]>([])
  const [done, setDone] = useState(false)
  const [pct, setPct] = useState(0)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let cancelled = false
    const steps = CDR_STEPS[item.kind]
    const removed: string[] = []
    const add = (l: string) => { if (!cancelled) setLines((p) => [...p, l]) }
    ;(async () => {
      add(`$ neofasa-cdr --input "${item.name}" --sandbox --mode reconstruct`)
      await sleep(350)
      for (let i = 0; i < steps.length; i++) {
        if (cancelled) return
        add(`[${i + 1}/${steps.length}] ${steps[i].log}`)
        if (steps[i].removed) { removed.push(steps[i].removed!); add(`      ✖ removido: ${steps[i].removed}`) }
        setPct(Math.round(((i + 1) / steps.length) * 100))
        await sleep(650)
      }
      const reconstructed = await sha256Hex(new TextEncoder().encode(`cdr:${item.sha256}:${Date.now()}`))
      if (cancelled) return
      add(`sha256(reconstruido)=${reconstructed}`)
      add('✔ CDR completado — estado: CLEAN / RECONSTRUCTED')
      const cdr: CdrReport = { completedAt: new Date().toISOString(), removed, verdict: 'CLEAN / RECONSTRUCTED', reconstructedSha256: reconstructed }
      sanitize(item.id, cdr)
      toast(`[OK] ${item.name} sanitizado vía CDR`, 'ok')
      setDone(true)
    })()
    return () => { cancelled = true }
  }, [item, sanitize, toast])

  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }) }, [lines])

  return (
    <div className="fixed inset-0 z-[9990] flex items-center justify-center bg-black/75 p-4" role="dialog" aria-modal="true" aria-label="Consola CDR">
      <div className="hud-panel box-glow-green w-full max-w-2xl">
        <div className="hud-titlebar text-neon">
          <span className="dot bg-crimson" /><span className="dot bg-amber" /><span className="dot bg-neon" />
          <span className="ml-2">cdr_console — {item.name}</span>
          <button onClick={onClose} className="ml-auto text-slate-400 hover:text-crimson" aria-label="Cerrar"><X className="h-4 w-4" /></button>
        </div>
        <div className="space-y-3 p-4">
          <div className="h-2 border border-edge bg-obsidian"><div className="h-full bg-neon transition-all duration-500" style={{ width: `${pct}%`, boxShadow: '0 0 10px #39ff14' }} /></div>
          <div className="h-72 overflow-y-auto border border-edge bg-obsidian p-3 font-mono text-xs leading-relaxed text-slate-300">
            {lines.map((l, i) => (
              <div key={i} className={l.includes('✖') ? 'text-crimson' : l.startsWith('✔') ? 'font-bold text-neon' : l.startsWith('$') ? 'text-cyber' : ''}>{l}</div>
            ))}
            {!done && <div className="cursor text-neon">&nbsp;</div>}
            <div ref={endRef} />
          </div>
          <div className="flex items-center justify-between">
            {done ? <span className="border border-neon/60 bg-neon/10 px-2 py-1 font-mono text-xs text-neon">CLEAN / RECONSTRUCTED</span> : <span className="font-mono text-xs text-slate-500">procesando en sandbox…</span>}
            <button className="term-btn" onClick={onClose}>{done ? 'Cerrar' : 'Ocultar'}</button>
          </div>
        </div>
      </div>
    </div>
  )
}

export function QuarantineVault() {
  const { items, toast } = useStore()
  const [cdrId, setCdrId] = useState<string | null>(null)
  const cdrItem = items.find((i) => i.id === cdrId) ?? null
  const quarantined = items.filter((i) => i.status === 'QUARANTINED').length

  const exportJson = () => {
    const report = {
      schema: 'neofasa.siem.report/1.0',
      generated_at: new Date().toISOString(),
      generator: 'Neofasa Web SOC-CTI Platform',
      summary: { total: items.length, quarantined, sanitized_cdr: items.length - quarantined },
      items: items.map((i) => ({
        id: i.id,
        '@timestamp': i.ts,
        status: i.status,
        file: { name: i.name, size_bytes: i.size, mime_type: i.mime, kind: i.kind, hash: { sha256: i.sha256 } },
        verdict: { risk: i.risk, detections: i.detections, engines_total: i.total, threat_vector: i.vector },
        yara: i.yara.map((id) => ({ rule: id, severity: YARA_RULES[id]?.severity ?? 'unknown', description: YARA_RULES[id]?.desc ?? '' })),
        iocs: i.iocs,
        cdr: i.cdr ? { status: i.cdr.verdict, completed_at: i.cdr.completedAt, removed_elements: i.cdr.removed, reconstructed_sha256: i.cdr.reconstructedSha256 } : null,
      })),
      notes: 'Hashes SHA-256 calculados en cliente. Veredictos de motores AV, IoCs de muestras y resultados CDR son simulados con fines educativos.',
    }
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `neofasa-siem-report-${new Date().toISOString().replace(/[:.]/g, '-')}.json`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    toast(`[OK] Reporte JSON exportado (${items.length} elementos)`, 'ok')
  }

  return (
    <div className="space-y-5">
      <div className="hud-panel">
        <div className="hud-titlebar text-neon">
          <span className="dot bg-crimson" /><span className="dot bg-amber" /><span className="dot bg-neon" />
          <span className="ml-2">03 // quarantine_vault + cdr</span>
          <span className="ml-auto text-slate-500 normal-case tracking-normal">{quarantined} aislados · {items.length - quarantined} sanitizados</span>
        </div>
        <div className="flex flex-wrap items-center gap-3 p-4">
          <Biohazard className="h-6 w-6 text-crimson" />
          <div className="min-w-0 flex-1 text-sm text-slate-400">
            Bóveda de contención en tiempo real. Los archivos aislados desde el <span className="font-mono text-neon">MALWARE_ENGINE</span> aparecen aquí al instante.
          </div>
          <button onClick={exportJson} className="term-btn term-btn-cyan flex items-center gap-2"><Download className="h-4 w-4" /> Exportar Reporte JSON</button>
        </div>
      </div>

      <div className="hud-panel overflow-x-auto">
        <table className="w-full min-w-[860px] border-collapse font-mono text-xs">
          <thead>
            <tr className="border-b border-edge bg-obsidian text-left text-[10px] tracking-widest text-slate-500">
              <th className="px-3 py-2">TIMESTAMP</th><th className="px-3 py-2">ARCHIVO</th><th className="px-3 py-2">SHA-256</th>
              <th className="px-3 py-2">VECTOR DE AMENAZA</th><th className="px-3 py-2">ESTADO</th><th className="px-3 py-2 text-right">ACCIÓN</th>
            </tr>
          </thead>
          <tbody>
            {items.map((i) => {
              const r = RISK_STYLE[i.risk]
              const clean = i.status === 'SANITIZED_CDR'
              return (
                <tr key={i.id} className="border-b border-edge/60 align-top hover:bg-white/[0.02]">
                  <td className="whitespace-nowrap px-3 py-2.5 text-slate-400">{clockTime(i.ts)}</td>
                  <td className="px-3 py-2.5">
                    <div className="break-all font-bold text-slate-100">{i.name}</div>
                    <div className="text-[10px] text-slate-500">{formatBytes(i.size)} · {i.detections}/{i.total} · <span className={r.text}>{r.label}</span></div>
                  </td>
                  <td className="px-3 py-2.5 text-cyber" title={i.sha256}>{shortHash(i.sha256)}</td>
                  <td className="px-3 py-2.5 text-slate-300">
                    <div className="font-sans">{i.vector}</div>
                    {i.yara.length > 0 && <div className="mt-1 flex flex-wrap gap-1">{i.yara.map((y) => <span key={y} className="border border-amber/40 px-1 text-[10px] text-amber">{y}</span>)}</div>}
                  </td>
                  <td className="px-3 py-2.5">
                    {clean ? (
                      <div><span className="inline-flex items-center gap-1 border border-neon/60 bg-neon/10 px-2 py-0.5 text-neon"><ShieldCheck className="h-3 w-3" /> SANITIZED_CDR</span>
                        <div className="mt-1 text-[10px] text-ok">CLEAN / RECONSTRUCTED</div></div>
                    ) : (
                      <span className="inline-flex items-center gap-1 border border-crimson/60 bg-crimson/10 px-2 py-0.5 text-crimson"><span className="led led-red" /> QUARANTINED</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <button className="term-btn inline-flex items-center gap-1.5" onClick={() => setCdrId(i.id)} disabled={clean && !i.cdr}>
                      <Wand2 className="h-3.5 w-3.5" /> {clean ? 'Ver CDR' : 'Ejecutar CDR'}
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {cdrItem && (cdrItem.status === 'QUARANTINED' ? <CdrConsole item={cdrItem} onClose={() => setCdrId(null)} /> : <CdrReportModal item={cdrItem} onClose={() => setCdrId(null)} />)}
    </div>
  )
}

function CdrReportModal({ item, onClose }: { item: QuarantineItem; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[9990] flex items-center justify-center bg-black/75 p-4" role="dialog" aria-modal="true">
      <div className="hud-panel box-glow-green w-full max-w-xl">
        <div className="hud-titlebar text-neon">cdr_report — {item.name}<button onClick={onClose} className="ml-auto text-slate-400 hover:text-crimson" aria-label="Cerrar"><X className="h-4 w-4" /></button></div>
        <div className="space-y-3 p-4 font-mono text-xs text-slate-300">
          <div className="text-neon">✔ CLEAN / RECONSTRUCTED</div>
          <div>Completado: {item.cdr ? clockTime(item.cdr.completedAt) : '—'}</div>
          <div>Elementos removidos:</div>
          <ul className="space-y-1 text-crimson">{(item.cdr?.removed ?? []).map((r) => <li key={r}>✖ {r}</li>)}</ul>
          <div className="break-all text-cyber">sha256(reconstruido): {item.cdr?.reconstructedSha256}</div>
          <div className="text-right"><button className="term-btn" onClick={onClose}>Cerrar</button></div>
        </div>
      </div>
    </div>
  )
}
