import { Fragment, useEffect, useMemo, useState, type ReactNode } from 'react'
import { AlertTriangle, CheckCircle2, Link2, MailWarning, RotateCcw, ShieldX, XCircle, MinusCircle } from 'lucide-react'
import { EMAIL_CASES } from '../data/emailCases'
import type { Analysis, AuthStatus, EmailFields, SocialCategory } from '../lib/phishing'
import { apiPost } from '../lib/api'

const AUTH_STYLE: Record<AuthStatus, { cls: string; Icon: typeof CheckCircle2 }> = {
  PASS: { cls: 'border-neon/60 bg-neon/10 text-neon', Icon: CheckCircle2 },
  FAIL: { cls: 'border-crimson/60 bg-crimson/10 text-crimson', Icon: XCircle },
  NONE: { cls: 'border-slate-600 bg-slate-700/20 text-slate-400', Icon: MinusCircle },
}
const SOCIAL_LABEL: Record<SocialCategory, string> = {
  urgency: 'Urgencia', impersonation: 'Suplantación', credentials: 'Solicitud de credenciales', financial: 'Presión financiera', secrecy: 'Secretismo',
}
const SOCIAL_BADGE: Record<SocialCategory, string> = {
  urgency: 'text-amber border-amber/50', impersonation: 'text-cyber border-cyber/50', credentials: 'text-crimson border-crimson/50',
  financial: 'text-crimson border-crimson/50', secrecy: 'text-purple-400 border-purple-400/50',
}
const SOCIAL_MARK: Record<SocialCategory, string> = {
  urgency: 'se se-urgency', impersonation: 'se se-impersonation', credentials: 'se se-credentials', financial: 'se se-financial', secrecy: 'se se-secrecy',
}
const VERDICT_STYLE = {
  LEGITIMATE: { cls: 'text-neon border-neon/60 bg-neon/10', label: 'LEGÍTIMO', bar: '#39ff14' },
  SUSPICIOUS: { cls: 'text-amber border-amber/60 bg-amber/10', label: 'SOSPECHOSO', bar: '#ffb020' },
  MALICIOUS: { cls: 'text-crimson border-crimson/60 bg-crimson/10', label: 'PHISHING / MALICIOSO', bar: '#ff1e56' },
} as const

const EMPTY: EmailFields = { subject: '', from: '', returnPath: '', receivedIp: '', replyTo: '', authResults: '', body: '' }
const EMPTY_ANALYSIS: Analysis = { spf: 'NONE', dkim: 'NONE', dmarc: 'NONE', headerFlags: [], urls: [], social: [], score: 0, verdict: 'LEGITIMATE' }

function Field({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block font-mono text-[10px] tracking-widest text-slate-500">{label}</span>
      <input className="term-input" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} spellCheck={false} />
    </label>
  )
}

export function PhishingAnalyzer() {
  const [caseId, setCaseId] = useState<string>(EMAIL_CASES[0].id)
  const [f, setF] = useState<EmailFields>(EMAIL_CASES[0].fields)
  const set = (k: keyof EmailFields) => (v: string) => { setF((p) => ({ ...p, [k]: v })); setCaseId('custom') }
  const load = (id: string) => { const c = EMAIL_CASES.find((x) => x.id === id); if (c) { setF(c.fields); setCaseId(id) } }

  const [a, setA] = useState<Analysis>(EMPTY_ANALYSIS)
  const [analyzing, setAnalyzing] = useState(false)
  useEffect(() => {
    let active = true
    const timer = window.setTimeout(() => {
      setAnalyzing(true)
      apiPost<Analysis>('/phishing/analyze', f)
        .then((result) => { if (active) setA(result) })
        .catch(() => { if (active) setA(EMPTY_ANALYSIS) })
        .finally(() => { if (active) setAnalyzing(false) })
    }, 180)
    return () => { active = false; window.clearTimeout(timer) }
  }, [f])
  const v = VERDICT_STYLE[a.verdict]

  const bodyNodes = useMemo(() => {
    const out: ReactNode[] = []
    let cur = 0
    a.social.forEach((h, i) => {
      if (h.start > cur) out.push(<Fragment key={`t${i}`}>{f.body.slice(cur, h.start)}</Fragment>)
      out.push(<mark key={`m${i}`} className={SOCIAL_MARK[h.category]} title={SOCIAL_LABEL[h.category]}>{f.body.slice(h.start, h.end)}</mark>)
      cur = h.end
    })
    out.push(<Fragment key="end">{f.body.slice(cur)}</Fragment>)
    return out
  }, [a.social, f.body])

  const socialCats = Array.from(new Set(a.social.map((h) => h.category)))

  return (
    <div className="space-y-5">
      <div className="hud-panel">
        <div className="hud-titlebar text-neon"><span className="dot bg-crimson" /><span className="dot bg-amber" /><span className="dot bg-neon" /><span className="ml-2">02 // phishing_analyzer — casos precargados</span></div>
        <div className="grid gap-2 p-4 sm:grid-cols-2 xl:grid-cols-4">
          {EMAIL_CASES.map((c, i) => (
            <button key={c.id} onClick={() => load(c.id)}
              className={`border p-3 text-left font-mono transition ${caseId === c.id ? 'border-neon bg-neon/5 box-glow-green' : 'border-edge hover:border-cyber/60'}`}>
              <div className="mb-1 flex items-center justify-between text-[10px] tracking-widest text-slate-500"><span>CASO {i + 1}</span><span className={c.id === 'github' ? 'text-neon' : 'text-crimson'}>{c.tag}</span></div>
              <div className="text-xs leading-snug text-slate-200">{c.title}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="hud-panel">
          <div className="hud-titlebar text-cyber"><span>email_inspector</span>
            <div className="ml-auto flex gap-1">
              <button className="flex items-center gap-1 border border-edge px-2 py-0.5 text-[10px] normal-case tracking-normal text-slate-400 hover:text-cyber" onClick={() => { setF(EMPTY); setCaseId('custom') }}>LIMPIAR / PEGAR</button>
              <button className="flex items-center gap-1 border border-edge px-2 py-0.5 text-[10px] normal-case tracking-normal text-slate-400 hover:text-cyber" onClick={() => load(caseId === 'custom' ? EMAIL_CASES[0].id : caseId)}>
                <RotateCcw className="h-3 w-3" /> RESET
              </button>
            </div>
          </div>
          <div className="space-y-3 p-4">
            <Field label="SUBJECT" value={f.subject} onChange={set('subject')} />
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="FROM" value={f.from} onChange={set('from')} placeholder={'"Nombre" <user@dominio.com>'} />
              <Field label="RETURN-PATH" value={f.returnPath} onChange={set('returnPath')} placeholder="<bounce@dominio.com>" />
              <Field label="RECEIVED-IP" value={f.receivedIp} onChange={set('receivedIp')} placeholder="203.0.113.10" />
              <Field label="REPLY-TO" value={f.replyTo} onChange={set('replyTo')} placeholder="(opcional)" />
            </div>
            <Field label="AUTHENTICATION-RESULTS" value={f.authResults} onChange={set('authResults')} placeholder="spf=pass; dkim=pass; dmarc=pass" />
            <label className="block">
              <span className="mb-1 block font-mono text-[10px] tracking-widest text-slate-500">BODY</span>
              <textarea className="term-input min-h-48 resize-y leading-relaxed" value={f.body} onChange={(e) => set('body')(e.target.value)} spellCheck={false} placeholder="Pega aquí el cuerpo del mensaje…" />
            </label>
          </div>
        </div>

        <div className="space-y-5">
          <div className={`hud-panel ${a.verdict === 'MALICIOUS' ? 'box-glow-red' : ''}`}>
            <div className="hud-titlebar text-amber"><span>diagnóstico</span><span className="ml-auto text-[10px] text-slate-500">{analyzing ? 'API ANALYZING' : 'API READY'}</span></div>
            <div className="space-y-4 p-4">
              <div className="flex flex-wrap items-center gap-3">
                {a.verdict === 'LEGITIMATE' ? <CheckCircle2 className="h-8 w-8 text-neon" /> : a.verdict === 'SUSPICIOUS' ? <AlertTriangle className="h-8 w-8 text-amber" /> : <ShieldX className="h-8 w-8 text-crimson" />}
                <span className={`border px-3 py-1 font-mono text-sm font-bold tracking-widest ${v.cls}`}>{v.label}</span>
                <span className="ml-auto font-mono text-xs text-slate-400">RISK SCORE <span className="text-lg font-bold text-slate-100">{a.score}</span>/100</span>
              </div>
              <div className="h-2 border border-edge bg-obsidian"><div className="h-full transition-all" style={{ width: `${a.score}%`, background: v.bar, boxShadow: `0 0 10px ${v.bar}` }} /></div>

              <div>
                <div className="mb-2 font-mono text-[11px] tracking-widest text-slate-500">&gt; PROTOCOLOS DE AUTENTICACIÓN</div>
                <div className="grid grid-cols-3 gap-2">
                  {([['SPF', a.spf], ['DKIM', a.dkim], ['DMARC', a.dmarc]] as const).map(([k, s]) => {
                    const { cls, Icon } = AUTH_STYLE[s]
                    return (
                      <div key={k} className={`flex flex-col items-center gap-1 border px-2 py-3 font-mono ${cls}`}>
                        <Icon className="h-5 w-5" />
                        <span className="text-xs tracking-widest">{k}</span>
                        <span className="text-sm font-bold">{s}</span>
                      </div>
                    )
                  })}
                </div>
              </div>

              {a.headerFlags.length > 0 && (
                <ul className="space-y-1.5">
                  {a.headerFlags.map((h) => (
                    <li key={h} className="flex items-start gap-2 text-xs text-amber"><MailWarning className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {h}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="hud-panel">
            <div className="hud-titlebar text-cyber"><Link2 className="h-3.5 w-3.5" /> análisis_de_urls ({a.urls.length})</div>
            <div className="space-y-2 p-4">
              {a.urls.length === 0 && <div className="font-mono text-xs text-slate-500">No se detectaron URLs en el cuerpo.</div>}
              {a.urls.map((u) => {
                const sev = u.severity === 'danger' ? 'border-crimson/50 bg-crimson/5' : u.severity === 'warn' ? 'border-amber/50 bg-amber/5' : 'border-ok/30 bg-ok/5'
                return (
                  <div key={u.url} className={`border p-2.5 ${sev}`}>
                    <div className="break-all font-mono text-[11px] text-slate-200">{u.url}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] text-slate-500">
                      <span>dominio: <span className="text-cyber">{u.domain}</span></span>
                      <span>antigüedad (est.): <span className={u.ageDays < 30 ? 'text-crimson' : 'text-slate-300'}>{u.ageDays} días</span></span>
                    </div>
                    {u.flags.length === 0 ? (
                      <div className="mt-1 font-mono text-[11px] text-ok">✔ Sin indicadores de riesgo</div>
                    ) : (
                      <ul className="mt-1 space-y-0.5">{u.flags.map((fl) => <li key={fl} className="font-mono text-[11px] text-crimson">⚠ {fl}</li>)}</ul>
                    )}
                  </div>
                )
              })}
              <div className="font-mono text-[10px] text-slate-600">Antigüedad de dominio estimada localmente (sin consulta WHOIS ni APIs externas).</div>
            </div>
          </div>
        </div>
      </div>

      <div className="hud-panel">
        <div className="hud-titlebar text-crimson"><span>indicadores_de_ingeniería_social</span></div>
        <div className="space-y-3 p-4">
          <div className="flex flex-wrap gap-2">
            {socialCats.length === 0 ? <span className="font-mono text-xs text-neon">✔ Sin indicadores de ingeniería social</span> :
              socialCats.map((c) => (
                <span key={c} className={`border px-2 py-0.5 font-mono text-[11px] ${SOCIAL_BADGE[c]}`}>{SOCIAL_LABEL[c]} ×{a.social.filter((h) => h.category === c).length}</span>
              ))}
          </div>
          <pre className="max-h-72 overflow-auto whitespace-pre-wrap break-words border border-edge bg-obsidian p-3 font-sans text-sm leading-relaxed text-slate-300">{bodyNodes}</pre>
        </div>
      </div>
    </div>
  )
}
