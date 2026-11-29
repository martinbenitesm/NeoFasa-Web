import { Component, lazy, Suspense, useState, type ErrorInfo, type ReactNode } from 'react'
import { NavbarHUD, type ViewId } from './components/NavbarHUD'
import { ArchitectureVisualizer } from './components/ArchitectureVisualizer'
import { Toasts } from './components/Toasts'

const MalwareEngine = lazy(() => import('malware/Module'))
const PhishingAnalyzer = lazy(() => import('phishing/Module'))
const QuarantineVault = lazy(() => import('quarantine/Module'))
const RemoteFallback = () => <div className="hud-panel p-6 font-mono text-xs text-amber">Cargando microfrontend…</div>

class RemoteErrorBoundary extends Component<{ name: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`[NEOFASA] Error cargando microfrontend ${this.props.name}:`, error, info)
  }

  render() {
    if (this.state.failed) {
      return (
        <div className="hud-panel border border-crimson/50 p-6 font-mono text-xs">
          <div className="mb-2 font-bold text-crimson">ERROR DE MICROFRONTEND // {this.props.name.toUpperCase()}</div>
          <p className="text-slate-300">El Shell está activo, pero este módulo remoto no pudo inicializarse.</p>
          <p className="mt-2 text-slate-500">Verifica la carga de remoteEntry.js y los chunks en la pestaña Network del navegador.</p>
          <button className="term-btn mt-4" onClick={() => window.location.reload()}>REINTENTAR</button>
        </div>
      )
    }
    return this.props.children
  }
}

export default function App() {
  const [view, setView] = useState<ViewId>('malware')
  const show = (v: ViewId) => (view === v ? '' : 'hidden')
  return (
    <div className="min-h-screen">
      <NavbarHUD view={view} onChange={setView} />
      <main className="mx-auto max-w-7xl px-4 py-6">
        <section className={show('malware')}><RemoteErrorBoundary name="malware"><Suspense fallback={<RemoteFallback />}><MalwareEngine /></Suspense></RemoteErrorBoundary></section>
        <section className={show('phishing')}><RemoteErrorBoundary name="phishing"><Suspense fallback={<RemoteFallback />}><PhishingAnalyzer /></Suspense></RemoteErrorBoundary></section>
        <section className={show('quarantine')}><RemoteErrorBoundary name="quarantine"><Suspense fallback={<RemoteFallback />}><QuarantineVault /></Suspense></RemoteErrorBoundary></section>
        <section className={show('architecture')}><ArchitectureVisualizer /></section>
      </main>
      <footer className="mx-auto max-w-7xl px-4 pb-8 pt-2 font-mono text-[10px] tracking-widest text-slate-600">
        NEOFASA WEB // plataforma educativa: hashes SHA-256 reales (Web Crypto) · veredictos de motores AV y datos de reputación simulados
      </footer>
      <Toasts />
    </div>
  )
}
