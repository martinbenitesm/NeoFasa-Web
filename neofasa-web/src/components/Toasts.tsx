import { X } from 'lucide-react'
import { useStore, type ToastKind } from '@neofasa/shared'

const STYLE: Record<ToastKind, string> = {
  ok: 'border-neon/60 text-neon',
  warn: 'border-amber/60 text-amber',
  error: 'border-crimson/70 text-crimson',
  info: 'border-cyber/60 text-cyber',
}

export function Toasts() {
  const { toasts, dismiss } = useStore()
  return (
    <div className="fixed bottom-4 right-4 z-[10000] flex w-[min(92vw,26rem)] flex-col gap-2" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast-in flex items-start gap-2 border bg-obsidian/95 px-3 py-2 font-mono text-xs shadow-lg ${STYLE[t.kind]}`}>
          <span className="select-none">&gt;_</span>
          <span className="flex-1 break-words">{t.msg}</span>
          <button onClick={() => dismiss(t.id)} aria-label="Cerrar" className="opacity-60 hover:opacity-100">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  )
}
