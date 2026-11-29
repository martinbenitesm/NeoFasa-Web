import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from 'react'
import { SEED_ITEMS } from '../../../src/data/seed'
import type { CdrReport, QuarantineItem, ScanResult } from '../../../src/types'
import { apiGet, apiPost } from '../../../src/lib/api'

export type ToastKind = 'ok' | 'warn' | 'error' | 'info'
export interface Toast { id: number; kind: ToastKind; msg: string }
export type AlertLevel = 'LOW' | 'ELEVATED' | 'HIGH' | 'CRITICAL'

interface State { analyzed: number; items: QuarantineItem[]; toasts: Toast[] }
type Action =
  | { type: 'HYDRATE'; items: QuarantineItem[] }
  | { type: 'ANALYZED' }
  | { type: 'ADD'; item: QuarantineItem }
  | { type: 'SANITIZE'; id: string; cdr: CdrReport }
  | { type: 'TOAST'; toast: Toast }
  | { type: 'DISMISS'; id: number }

const initial: State = { analyzed: 1284, items: SEED_ITEMS, toasts: [] }

function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'HYDRATE': return { ...s, items: [...a.items, ...s.items.filter((item) => !a.items.some((loaded) => loaded.id === item.id))] }
    case 'ANALYZED': return { ...s, analyzed: s.analyzed + 1 }
    case 'ADD': return { ...s, items: [a.item, ...s.items] }
    case 'SANITIZE':
      return { ...s, items: s.items.map((i) => (i.id === a.id ? { ...i, status: 'SANITIZED_CDR', cdr: a.cdr } : i)) }
    case 'TOAST': return { ...s, toasts: [...s.toasts, a.toast].slice(-4) }
    case 'DISMISS': return { ...s, toasts: s.toasts.filter((t) => t.id !== a.id) }
  }
}

interface Store {
  analyzed: number
  items: QuarantineItem[]
  toasts: Toast[]
  activeThreats: number
  alertLevel: AlertLevel
  registerAnalysis: () => void
  quarantine: (r: ScanResult) => boolean
  sanitize: (id: string, cdr: CdrReport) => void
  toast: (msg: string, kind?: ToastKind) => void
  dismiss: (id: number) => void
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initial)
  useEffect(() => {
    let active = true
    apiGet<QuarantineItem[]>('/quarantine').then((items) => { if (active) dispatch({ type: 'HYDRATE', items }) }).catch(() => {
      if (active) console.warn('[NEOFASA] quarantine-service no disponible; se mantiene el estado local inicial')
    })
    return () => { active = false }
  }, [])
  const stateRef = useRef(state)
  const nextId = useRef(1)
  useEffect(() => { stateRef.current = state }, [state])

  const dismiss = useCallback((id: number) => dispatch({ type: 'DISMISS', id }), [])
  const toast = useCallback((msg: string, kind: ToastKind = 'info') => {
    const id = nextId.current++
    dispatch({ type: 'TOAST', toast: { id, kind, msg } })
    setTimeout(() => dispatch({ type: 'DISMISS', id }), 4200)
  }, [])
  const registerAnalysis = useCallback(() => dispatch({ type: 'ANALYZED' }), [])
  const sanitize = useCallback((id: string, cdr: CdrReport) => {
    dispatch({ type: 'SANITIZE', id, cdr })
    void apiPost(`/quarantine/${encodeURIComponent(id)}/sanitize`, { cdr }).catch((error) => console.error('[NEOFASA] No se pudo persistir la sanitización', error))
  }, [])

  const quarantine = useCallback((r: ScanResult) => {
    if (stateRef.current.items.some((i) => i.sha256 === r.sha256 && i.status === 'QUARANTINED')) {
      toast(`[WARN] ${r.name} ya está en cuarentena`, 'warn')
      return false
    }
    const item: QuarantineItem = {
      id: `q-${r.id}`, ts: new Date().toISOString(), name: r.name, sha256: r.sha256, size: r.size, mime: r.mime,
      kind: r.kind, vector: r.vector, risk: r.risk, detections: r.detections, total: r.total, yara: r.yara,
      iocs: r.iocs, status: 'QUARANTINED',
    }
    stateRef.current = { ...stateRef.current, items: [item, ...stateRef.current.items] }
    dispatch({ type: 'ADD', item })
    void apiPost('/quarantine', item).catch((error) => toast(`[WARN] Cuarentena local; fallo al persistir: ${error instanceof Error ? error.message : 'API no disponible'}`, 'warn'))
    toast(`[OK] ${r.name} → CUARENTENA. Amenaza aislada.`, 'ok')
    return true
  }, [toast])

  const value = useMemo<Store>(() => {
    const active = state.items.filter((i) => i.status === 'QUARANTINED')
    const score = active.length + active.filter((i) => i.risk === 'CRITICAL').length
    const alertLevel: AlertLevel = active.length === 0 ? 'LOW' : score <= 4 ? 'ELEVATED' : score <= 8 ? 'HIGH' : 'CRITICAL'
    return { analyzed: state.analyzed, items: state.items, toasts: state.toasts, activeThreats: active.length, alertLevel, registerAnalysis, quarantine, sanitize, toast, dismiss }
  }, [state, registerAnalysis, quarantine, sanitize, toast, dismiss])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore(): Store {
  const v = useContext(Ctx)
  if (!v) throw new Error('useStore fuera de StoreProvider')
  return v
}
