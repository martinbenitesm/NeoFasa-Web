import { useEffect, useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, Cpu, Database, Globe, Server, Share2, ShieldCheck, type LucideIcon } from 'lucide-react'
import { ARCH_NODES, type ArchNode } from '../data/architecture'
import { SecurityPipeline } from './SecurityPipeline'

const ICONS: Record<string, LucideIcon> = { frontend: Globe, gateway: ShieldCheck, backend: Server, bus: Share2, consumer: Cpu, data: Database }

type Dir = 'right' | 'left' | 'down'

function Arrow({ dir }: { dir: Dir }) {
  const horizontal = dir !== 'down'
  const Head = dir === 'right' ? ChevronRight : dir === 'left' ? ChevronLeft : ChevronDown
  return (
    <div className={`relative ${horizontal ? 'h-6 w-full min-w-8' : 'h-full min-h-8 w-6'}`} aria-hidden>
      <div className={horizontal ? 'absolute inset-x-0 top-1/2 h-px bg-neon/50' : 'absolute inset-y-0 left-1/2 w-px bg-neon/50'} />
      <span className={`flow-dot ${horizontal ? 'flow-dot-x' : 'flow-dot-y'} ${dir === 'left' ? 'rev' : ''}`} />
      <Head
        className={`absolute h-5 w-5 text-neon ${dir === 'right' ? 'right-[-6px] top-1/2 -translate-y-1/2' : dir === 'left' ? 'left-[-6px] top-1/2 -translate-y-1/2' : 'bottom-[-6px] left-1/2 -translate-x-1/2'}`}
      />
    </div>
  )
}

type Cell =
  | { kind: 'node'; id: string; pos: string }
  | { kind: 'arrow'; dir: Dir; pos: string }

// Orden lógico (para móvil: flujo vertical). En lg se colocan por posición explícita (recorrido en U).
const CELLS: Cell[] = [
  { kind: 'node', id: 'frontend', pos: 'lg:col-start-1 lg:row-start-1' },
  { kind: 'arrow', dir: 'right', pos: 'lg:col-start-2 lg:row-start-1' },
  { kind: 'node', id: 'gateway', pos: 'lg:col-start-3 lg:row-start-1' },
  { kind: 'arrow', dir: 'right', pos: 'lg:col-start-4 lg:row-start-1' },
  { kind: 'node', id: 'backend', pos: 'lg:col-start-5 lg:row-start-1' },
  { kind: 'arrow', dir: 'down', pos: 'lg:col-start-5 lg:row-start-2' },
  { kind: 'node', id: 'bus', pos: 'lg:col-start-5 lg:row-start-3' },
  { kind: 'arrow', dir: 'left', pos: 'lg:col-start-4 lg:row-start-3' },
  { kind: 'node', id: 'consumer', pos: 'lg:col-start-3 lg:row-start-3' },
  { kind: 'arrow', dir: 'left', pos: 'lg:col-start-2 lg:row-start-3' },
  { kind: 'node', id: 'data', pos: 'lg:col-start-1 lg:row-start-3' },
]

function NodeWindow({ node, selected, onSelect }: { node: ArchNode; selected: boolean; onSelect: () => void }) {
  const Icon = ICONS[node.id]
  return (
    <button onClick={onSelect} aria-pressed={selected}
      className={`group block h-full w-full overflow-hidden border bg-obsidian text-left transition ${selected ? 'border-cyber box-glow-cyan' : 'border-edge hover:border-neon/70 hover:shadow-[0_0_18px_rgba(57,255,20,0.2)]'}`}>
      <div className="flex items-center gap-1.5 border-b border-edge bg-[#0b0f14] px-2 py-1.5">
        <span className="dot bg-crimson" /><span className="dot bg-amber" /><span className="dot bg-neon" />
        <span className="ml-2 truncate font-mono text-[10px] tracking-wider text-slate-500">node_{node.step}.sh</span>
      </div>
      <div className="space-y-2 p-3">
        <div className="flex items-center gap-2">
          <Icon className="h-5 w-5 text-neon" />
          <span className="font-mono text-sm font-bold tracking-widest glow-green">{node.title}</span>
        </div>
        <div className="font-mono text-[11px] text-cyber">&gt; {node.subtitle}</div>
        <p className="text-xs leading-relaxed text-slate-400">{node.desc}</p>
      </div>
    </button>
  )
}

export function ArchitectureVisualizer() {
  const [sel, setSel] = useState<string>('frontend')
  const node = ARCH_NODES[sel]
  const [jitter, setJitter] = useState({ l: 1, t: 1 })

  useEffect(() => {
    const t = setInterval(() => setJitter({ l: 0.85 + Math.random() * 0.3, t: 0.9 + Math.random() * 0.2 }), 1500)
    return () => clearInterval(t)
  }, [])

  const lat = Math.max(1, Math.round(node.latencyMs * jitter.l))
  const thr = Math.round(node.throughput * jitter.t)

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <div className="h-px flex-1 bg-gradient-to-r from-transparent to-neon/60" />
        <h2 className="font-mono text-2xl font-bold tracking-[0.35em] glow-green sm:text-3xl">ARQUITECTURA</h2>
        <div className="h-px flex-1 bg-gradient-to-l from-transparent to-neon/60" />
      </div>
      <p className="text-center font-mono text-[11px] tracking-wider text-slate-500">Haz clic en cualquier nodo para abrir el inspector técnico · flujo en U: 1→2→3↓4→5→6</p>

      <div className="grid grid-cols-1 gap-0 lg:grid-cols-[1fr_3rem_1fr_3rem_1fr] lg:grid-rows-[auto_3rem_auto]">
        {CELLS.map((c, i) =>
          c.kind === 'node' ? (
            <div key={c.id} className={`${c.pos} py-0`}>
              <NodeWindow node={ARCH_NODES[c.id]} selected={sel === c.id} onSelect={() => setSel(c.id)} />
            </div>
          ) : (
            <div key={`a${i}`} className={`${c.pos} flex items-center justify-center`}>
              <div className="flex h-10 items-center lg:hidden"><div className="h-full"><Arrow dir="down" /></div></div>
              <div className="hidden h-full w-full items-center justify-center lg:flex"><Arrow dir={c.dir} /></div>
            </div>
          ),
        )}
      </div>

      <div className="hud-panel box-glow-cyan">
        <div className="hud-titlebar text-cyber">
          <span className="dot bg-crimson" /><span className="dot bg-amber" /><span className="dot bg-neon" />
          <span className="ml-2">inspector // {node.title.toLowerCase().replace(' ', '_')}</span>
          <span className="ml-auto text-slate-500 normal-case tracking-normal">paso {node.step} de 6</span>
        </div>
        <div className="grid gap-5 p-4 lg:grid-cols-[1.1fr_1fr]">
          <div className="space-y-4">
            <div>
              <div className="mb-1 font-mono text-[11px] tracking-widest text-slate-500">&gt; ROL EN LA PIPELINE</div>
              <p className="text-sm leading-relaxed text-slate-300">{node.role}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="border border-edge bg-obsidian p-3">
                <div className="font-mono text-[10px] tracking-widest text-slate-500">LATENCIA P95 (sim.)</div>
                <div className="font-mono text-2xl font-bold text-cyber tabular-nums">{lat}<span className="ml-1 text-xs text-slate-500">ms</span></div>
              </div>
              <div className="border border-edge bg-obsidian p-3">
                <div className="font-mono text-[10px] tracking-widest text-slate-500">THROUGHPUT (sim.)</div>
                <div className="font-mono text-2xl font-bold text-neon tabular-nums">{thr.toLocaleString('en-US')}<span className="ml-1 text-xs text-slate-500">{node.throughputUnit}</span></div>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <div className="mb-1 font-mono text-[11px] tracking-widest text-slate-500">&gt; PROTOCOLOS</div>
                <ul className="space-y-0.5 font-mono text-xs text-slate-300">{node.protocols.map((p) => <li key={p}>• {p}</li>)}</ul>
              </div>
              <div>
                <div className="mb-1 font-mono text-[11px] tracking-widest text-slate-500">&gt; PUERTOS</div>
                <ul className="space-y-0.5 font-mono text-xs text-amber">{node.ports.map((p) => <li key={p}>• {p}</li>)}</ul>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">{node.tech.map((t) => <span key={t} className="border border-cyber/40 px-2 py-0.5 font-mono text-[11px] text-cyber">{t}</span>)}</div>
          </div>
          <div>
            <div className="mb-1 font-mono text-[11px] tracking-widest text-slate-500">&gt; CONFIGURACIÓN DE CONTENEDOR</div>
            <pre className="overflow-x-auto border border-edge bg-obsidian p-3 font-mono text-[11px] leading-relaxed text-neon">{node.container}</pre>
          </div>
        </div>
      </div>
      <SecurityPipeline />
    </div>
  )
}
