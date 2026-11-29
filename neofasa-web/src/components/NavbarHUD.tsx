import { useEffect, useState } from 'react'
import { Biohazard, Building2, FileSearch, Mail, ShieldAlert } from 'lucide-react'
import { useStore, type AlertLevel } from '@neofasa/shared'

export type ViewId = 'malware' | 'phishing' | 'quarantine' | 'architecture'

const TABS: { id: ViewId; label: string; icon: typeof Biohazard }[] = [
  { id: 'malware', label: '01 // MALWARE_ENGINE', icon: FileSearch },
  { id: 'phishing', label: '02 // PHISHING_ANALYZER', icon: Mail },
  { id: 'quarantine', label: '03 // QUARANTINE_CDR', icon: Biohazard },
  { id: 'architecture', label: '04 // SYSTEM_ARCHITECTURE', icon: Building2 },
]

const ALERT_STYLE: Record<AlertLevel, string> = {
  LOW: 'text-neon',
  ELEVATED: 'text-amber',
  HIGH: 'text-orange-400',
  CRITICAL: 'text-crimson animate-pulse',
}

function PulseBars() {
  const [bars, setBars] = useState<number[]>(() => Array.from({ length: 14 }, () => 20 + Math.random() * 80))
  useEffect(() => {
    const t = setInterval(() => setBars((b) => b.map(() => 15 + Math.random() * 85)), 650)
    return () => clearInterval(t)
  }, [])
  return (
    <div className="flex h-6 items-end gap-[3px]" aria-hidden>
      {bars.map((h, i) => (
        <span key={i} className="pulse-bar" style={{ height: `${h}%`, opacity: 0.4 + (h / 100) * 0.6 }} />
      ))}
    </div>
  )
}

export function NavbarHUD({ view, onChange }: { view: ViewId; onChange: (v: ViewId) => void }) {
  const { analyzed, activeThreats, alertLevel } = useStore()
  return (
    <header className="sticky top-0 z-50 border-b border-edge bg-obsidian/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center border border-neon/60 box-glow-green">
            <ShieldAlert className="h-5 w-5 text-neon" />
          </div>
          <div className="leading-tight">
            <div className="font-mono text-sm font-bold tracking-[0.18em] glow-green">NEOFASA WEB</div>
            <div className="font-mono text-[10px] tracking-[0.2em] text-slate-500">// SOC-CTI PLATFORM</div>
          </div>
          <div className="ml-2 hidden items-center gap-2 border border-neon/30 bg-neon/5 px-2 py-1 font-mono text-[10px] tracking-widest text-neon sm:flex">
            <span className="led led-green" /> SYSTEM: ONLINE
          </div>
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[11px]">
          <PulseBars />
          <div>
            <div className="text-[9px] tracking-widest text-slate-500">ARCHIVOS ANALIZADOS</div>
            <div className="text-base font-bold text-cyber tabular-nums">{analyzed.toLocaleString('en-US')}</div>
          </div>
          <div>
            <div className="text-[9px] tracking-widest text-slate-500">EN CUARENTENA</div>
            <div className="text-base font-bold text-crimson tabular-nums">{activeThreats}</div>
          </div>
          <div>
            <div className="text-[9px] tracking-widest text-slate-500">NIVEL DE ALERTA GLOBAL</div>
            <div className={`text-base font-bold ${ALERT_STYLE[alertLevel]}`}>{alertLevel}</div>
          </div>
        </div>
      </div>

      <nav className="mx-auto max-w-7xl overflow-x-auto px-4" aria-label="Módulos">
        <ul className="flex min-w-max gap-1">
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = view === id
            return (
              <li key={id}>
                <button
                  onClick={() => onChange(id)}
                  className={`flex items-center gap-2 border-b-2 px-4 py-2.5 font-mono text-xs tracking-wider transition ${
                    active ? 'border-neon text-neon glow-green bg-neon/5' : 'border-transparent text-slate-400 hover:text-cyber'
                  }`}
                  aria-current={active ? 'page' : undefined}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              </li>
            )
          })}
        </ul>
      </nav>
    </header>
  )
}
