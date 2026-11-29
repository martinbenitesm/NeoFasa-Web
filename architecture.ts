export interface ArchNode {
  id: string
  step: number
  title: string
  subtitle: string
  desc: string
  tech: string[]
  protocols: string[]
  ports: string[]
  latencyMs: number
  throughput: number
  throughputUnit: string
  role: string
  container: string
}

export const ARCH_NODES: Record<string, ArchNode> = {
  frontend: {
    id: 'frontend', step: 1, title: 'FRONTEND', subtitle: 'Webpack 5 + Module Federation',
    desc: 'Shell React que carga tres microfrontends independientes: motor de malware, analizador de phishing y bóveda de cuarentena.',
    tech: ['React 18', 'Webpack 5', 'Module Federation', 'Nginx', 'Tailwind v4'],
    protocols: ['HTTP (local)', 'Module Federation remoteEntry.js', 'REST/JSON'],
    ports: ['3000 (web)', '/malware', '/phishing', '/quarantine'],
    latencyMs: 38, throughput: 1200, throughputUnit: 'req/s',
    role: 'Punto de entrada del analista. Calcula SHA-256 en el navegador, carga los microfrontends bajo demanda y comparte el contexto React mediante un paquete singleton.',
    container: `image: neofasa/frontend:2.0
container: nginx:alpine
exposes: 3000:80
remotes:
  - malware/remoteEntry.js
  - phishing/remoteEntry.js
  - quarantine/remoteEntry.js
shared: [react, react-dom, @neofasa/shared]`,
  },
  gateway: {
    id: 'gateway', step: 2, title: 'API GATEWAY', subtitle: 'Node.js HTTP Gateway',
    desc: 'Gateway HTTP liviano que publica una API única al navegador y enruta cada solicitud hacia el microservicio correspondiente.',
    tech: ['Node.js 20', 'Fetch API', 'Health aggregation'],
    protocols: ['HTTP/1.1', 'REST/JSON', 'CORS'],
    ports: ['4000 (API Gateway)'],
    latencyMs: 6, throughput: 8500, throughputUnit: 'req/s',
    role: 'Centraliza las rutas /scan, /phishing/analyze y /quarantine. Comprueba la salud de sus dependencias y devuelve errores de upstream sin acoplar el frontend a cada servicio.',
    container: `container: node:20-alpine
command: npm run start:gateway
port: 4000
routes:
  /api/scan -> malware-service:4101
  /api/phishing/analyze -> phishing-service:4102
  /api/quarantine -> quarantine-service:4103`,
  },
  backend: {
    id: 'backend', step: 3, title: 'MALWARE SERVICE', subtitle: 'Motor de análisis',
    desc: 'Servicio independiente que ejecuta la lógica heurística existente con los primeros 64 KB del archivo y metadatos validados.',
    tech: ['Node.js 20', 'TypeScript', 'Heurísticas', 'YARA rules (simuladas)'],
    protocols: ['REST/JSON'],
    ports: ['4101 (interno)'],
    latencyMs: 85, throughput: 420, throughputUnit: 'scans/s',
    role: 'Recibe nombre, tamaño, MIME, SHA-256 y cabecera limitada a 64 KB. Devuelve el veredicto, señales, reglas y matriz de motores AV simulados.',
    container: `container: node:20-alpine
command: npm run start:malware
port: 4101
request:
  head: max 64 KB
  sha256: 64 hex chars
response: ScanResult`,
  },
  bus: {
    id: 'bus', step: 4, title: 'PHISHING SERVICE', subtitle: 'Email threat analysis',
    desc: 'Microservicio que analiza cabeceras, dominios, URLs e indicadores de ingeniería social de los mensajes.',
    tech: ['Node.js 20', 'TypeScript', 'SPF/DKIM/DMARC parsing', 'URL heuristics'],
    protocols: ['REST/JSON'],
    ports: ['4102 (interno)'],
    latencyMs: 4, throughput: 25000, throughputUnit: 'analyses/s',
    role: 'Recibe campos del correo y aplica las reglas locales de reputación y detección. No consulta WHOIS ni APIs externas; esa limitación se conserva en el análisis.',
    container: `container: node:20-alpine
command: npm run start:phishing
port: 4102
endpoint: POST /analyze
max_body: 50 KB`,
  },
  consumer: {
    id: 'consumer', step: 5, title: 'QUARANTINE SERVICE', subtitle: 'Vault + CDR metadata',
    desc: 'Servicio de bóveda que administra altas, listados y cambios de estado de los elementos en cuarentena.',
    tech: ['Node.js 20', 'TypeScript', 'JSON persistence', 'Docker volume'],
    protocols: ['REST/JSON', 'Filesystem volume'],
    ports: ['4103 (interno)'],
    latencyMs: 420, throughput: 150, throughputUnit: 'ops/s',
    role: 'Valida duplicados por SHA-256, persiste registros y guarda los resultados de CDR que reporta la interfaz. El CDR de esta versión continúa siendo una simulación educativa.',
    container: `container: node:20-alpine
command: npm run start:quarantine
port: 4103
volume: quarantine-data:/data
file: /data/quarantine.json`,
  },
  data: {
    id: 'data', step: 6, title: 'PERSISTENCIA', subtitle: 'Docker named volume',
    desc: 'Volumen persistente para la bóveda de cuarentena. La API de metadatos carga el fichero JSON cuando arranca y actualiza el fichero ante cada operación.',
    tech: ['Docker Volume', 'JSON', 'Atomic file replace'],
    protocols: ['Filesystem'],
    ports: ['/data/quarantine.json'],
    latencyMs: 3, throughput: 12000, throughputUnit: 'ops/s',
    role: 'Conserva el historial y los estados de cuarentena al recrear los contenedores. No almacena los archivos originales: solo metadatos, hashes, IoCs y reportes.',
    container: `volumes:
  quarantine-data:
    driver: local
service_mount:
  quarantine-service:/data
file: /data/quarantine.json
write: temp file + atomic rename`,
  },
}
