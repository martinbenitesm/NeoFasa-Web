import type { Risk } from '../types'

export const RISK_STYLE: Record<Risk, { text: string; border: string; bg: string; label: string; stroke: string }> = {
  LOW: { text: 'text-neon', border: 'border-neon/50', bg: 'bg-neon/10', label: 'BAJO', stroke: '#39ff14' },
  MEDIUM: { text: 'text-amber', border: 'border-amber/50', bg: 'bg-amber/10', label: 'MEDIO', stroke: '#ffb020' },
  HIGH: { text: 'text-orange-400', border: 'border-orange-400/50', bg: 'bg-orange-400/10', label: 'ALTO', stroke: '#fb923c' },
  CRITICAL: { text: 'text-crimson', border: 'border-crimson/60', bg: 'bg-crimson/10', label: 'CRÍTICO', stroke: '#ff1e56' },
}
