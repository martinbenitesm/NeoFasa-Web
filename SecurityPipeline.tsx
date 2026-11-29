import { useState } from 'react'
import { Lock, ShieldCheck } from 'lucide-react'

type Tone = 'plain' | 'id' | 'waf'
interface Hop { id: string; label: string; tone: Tone; detail: string }

const HOPS: Hop[] = [
  { id: 'react', label: 'React', tone: 'plain', detail: 'Cliente web. Obtiene el token con Keycloak y lo envía en cada petición (Authorization: Bearer). Nunca habla con servicios internos sin TLS.' },
  { id: 'keycloak', label: 'Keycloak (RS256)', tone: 'id', detail: 'Servidor de identidad y autenticación. Firma los tokens con RS256 (clave privada en Keycloak; los servicios validan con la clave pública vía JWKS). Interactúa con React, Kong y los microservicios.' },
  { id: 'jwt', label: 'JWT', tone: 'id', detail: 'Token firmado con claims (sub, roles, exp). Kong y NestJS verifican firma, expiración y audiencia antes de autorizar.' },
  { id: 'waf', label: 'WAF', tone: 'waf', detail: 'Web Application Firewall: protege las peticiones HTTP/HTTPS que llegan a la aplicación (inyecciones, XSS, bots, abuso de API). Un firewall tradicional solo protege puertos y servidores.' },
  { id: 'kong', label: 'Kong', tone: 'plain', detail: 'API Gateway: valida el JWT, aplica rate-limiting, límites de carga y tipos MIME antes de reenviar a NestJS.' },
  { id: 'nest', label: 'NestJS', tone: 'plain', detail: 'Backend: aplica autorización por roles (guards), calcula hashes y publica trabajos en Kafka.' },
  { id: 'kafka', label: 'Kafka', tone: 'plain', detail: 'Bus de eventos con listeners SSL y autenticación SASL entre productores y consumidores.' },
  { id: 'pg', label: 'PostgreSQL', tone: 'plain', detail: 'Persistencia de metadatos. Conexiones con TLS obligatorio (sslmode=verify-full) y cifrado en reposo.' },
]

// TLS entre: React→Keycloak, JWT→WAF, NestJS→Kafka, Kafka→PostgreSQL
const TLS_AFTER = new Set(['react', 'jwt', 'nest', 'kafka'])

const TONE: Record<Tone, string> = {
  plain: 'border-edge text-slate-200 hover:border-neon/70',
  id: 'border-cyber/50 text-cyber hover:border-cyber',
  waf: 'border-yellow-300/60 text-yellow-300 hover:border-yellow-300',
}

function Link({ tls }: { tls: boolean }) {
  return (
    <div className="flex flex-col items-center" aria-hidden>
      <div className={`h-3 w-px ${tls ? 'bg-crimson' : 'bg-slate-600'}`} />
      {tls && (
        <div className="flex items-center gap-1 border border-crimson/60 bg-crimson/10 px-2 py-0.5 font-mono text-[10px] font-bold tracking-widest text-crimson">
          <Lock className="h-3 w-3" /> TLS
        </div>
      )}
      <div className={`relative h-5 w-px ${tls ? 'bg-crimson' : 'bg-slate-600'}`}>
        <span className="flow-dot flow-dot-y" style={{ left: -2.5 }} />
      </div>
    </div>
  )
}

export function SecurityPipeline() {
  const [sel, setSel] = useState('keycloak')
  const hop = HOPS.find((h) => h.id === sel)!

  return (
    <section className="space-y-5">
      <div className="flex items-center gap-4">
        <div className="h-px flex-1 bg-gradient-to-r from-transparent to-crimson/60" />
        <h2 className="flex items-center gap-2 font-mono text-xl font-bold tracking-[0.3em] glow-red"><ShieldCheck className="h-6 w-6" /> 7. SEGURIDAD</h2>
        <div className="h-px flex-1 bg-gradient-to-l from-transparent to-crimson/60" />
      </div>

      <div className="grid gap-5 lg:grid-cols-[18rem_1fr]">
        <div className="hud-panel p-4">
          <div className="flex flex-col items-center font-mono text-sm">
            {HOPS.map((h, i) => (
              <div key={h.id} className="flex w-full flex-col items-center">
                <button onClick={() => setSel(h.id)} aria-pressed={sel === h.id}
                  className={`w-full border bg-obsidian px-3 py-1.5 text-center transition ${TONE[h.tone]} ${sel === h.id ? 'box-glow-cyan' : ''}`}>
                  {h.label}
                </button>
                {i < HOPS.length - 1 && <Link tls={TLS_AFTER.has(h.id)} />}
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2 font-mono text-[10px] text-slate-500">
            <span className="text-crimson">■ TLS</span><span className="text-cyber">■ Identidad</span><span className="text-yellow-300">■ WAF</span>
          </div>
        </div>

        <div className="space-y-4">
          <div className="hud-panel box-glow-cyan">
            <div className="hud-titlebar text-cyber">inspector // {hop.label.toLowerCase()}</div>
            <p className="p-4 text-sm leading-relaxed text-slate-300">{hop.detail}</p>
          </div>
          {[
            { t: 'WAF', c: 'text-yellow-300', d: 'WAF (Web Application Firewall) es un firewall especializado en proteger aplicaciones web y APIs. Mientras un firewall tradicional protege puertos y servidores, un WAF protege las peticiones HTTP/HTTPS que llegan a tu aplicación.' },
            { t: 'TLS', c: 'text-crimson', d: 'TLS (Transport Layer Security) es un protocolo de seguridad que cifra la comunicación entre dos sistemas para que nadie pueda leer ni modificar los datos durante la transmisión.' },
            { t: 'KEYCLOAK', c: 'text-cyber', d: 'Keycloak actúa como servidor de identidad y autenticación. Interactúa con React, Kong y microservicios.' },
          ].map((x) => (
            <div key={x.t} className="hud-panel p-4">
              <div className={`mb-1 font-mono text-xs font-bold tracking-widest ${x.c}`}>&gt; {x.t}</div>
              <p className="text-sm leading-relaxed text-slate-400">{x.d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
