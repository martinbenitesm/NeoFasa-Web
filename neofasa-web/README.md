# NEOFASA WEB // SOC-CTI PLATFORM

Aplicación React 18 / TypeScript migrada a **Webpack 5 + Module Federation**, microfrontends y microservicios Node.js. El entorno completo se levanta con Docker Compose.

## Arquitectura

### Microfrontends

- **Shell** (`src/App.tsx`): navegación, contexto compartido y composición de los módulos remotos.
- **Malware** (`src/remotes/malware.tsx`): motor de análisis de archivos.
- **Phishing** (`src/remotes/phishing.tsx`): análisis de correo y URLs.
- **Quarantine** (`src/remotes/quarantine.tsx`): bóveda y visualización de reportes CDR.

Los remotos se publican mediante `remoteEntry.js` y comparten `react`, `react-dom` y `@neofasa/shared` como singletons. En producción, Nginx sirve el shell en `/` y los remotos en `/malware`, `/phishing` y `/quarantine`.

### Microservicios

| Servicio | Puerto interno | Función |
|---|---:|---|
| `api-gateway` | 4000 | API única y enrutamiento hacia los servicios |
| `malware-service` | 4101 | Ejecuta las heurísticas de escaneo existentes |
| `phishing-service` | 4102 | Analiza autenticación de correo, URLs e ingeniería social |
| `quarantine-service` | 4103 | Gestiona registros y resultados CDR de la bóveda |

El navegador se comunica con `/api`; Nginx reenvía esas llamadas al API Gateway. El servicio de cuarentena conserva metadatos en el volumen Docker `quarantine-data`, montado en `/data`.

## Levantar todo con Docker

Requisito: Docker Desktop o Docker Engine con el plugin `docker compose`.

Desde la carpeta del proyecto:

```bash
docker compose up --build -d
```

Abrir:

- Plataforma: <http://localhost:3000>
- Estado de microservicios: <http://localhost:4000/api/health>

Ver logs:

```bash
docker compose logs -f
```

Detener el entorno (conserva los datos del volumen):

```bash
docker compose down
```

Eliminar también los datos persistidos de cuarentena:

```bash
docker compose down -v
```

## Desarrollo local sin Docker

Requiere Node.js 20 o superior.

```bash
npm install
npm run dev
```

`npm run dev` inicia el shell (`3000`), los tres remotos (`3001`–`3003`), el gateway (`4000`) y los servicios backend (`4101`–`4103`). Para compilar todos los frontends:

```bash
npm run build
```

Comprobación de tipos:

```bash
npm run typecheck
```

## API

- `GET /api/health`
- `POST /api/scan`
- `POST /api/phishing/analyze`
- `GET /api/quarantine`
- `POST /api/quarantine`
- `POST /api/quarantine/:id/sanitize`

El servicio de malware recibe metadatos, SHA-256 y como máximo los primeros 64 KB del archivo; el archivo completo no se sube. El hash continúa calculándose en el navegador mediante Web Crypto.

## Notas funcionales y de seguridad

- Los hashes SHA-256, tamaño y MIME se obtienen del archivo real.
- Las señales heurísticas y el análisis de correo se ejecutan en los microservicios.
- Los veredictos de los 64 motores AV, la reputación/antigüedad de dominios y las salidas CDR siguen siendo **simulados con fines educativos**; no se conectó ClamAV, VirusTotal, WHOIS ni un motor CDR real.
- Los elementos de cuarentena son metadatos. Esta versión no transfiere ni almacena los archivos originales.
- Los ejemplos e IoCs mantienen su carácter inerte y utilizan dominios/rangos reservados.
- El despliegue incluido está pensado para desarrollo/demostración local. Antes de exponerlo a Internet, añadir autenticación, límites de peticiones, TLS, CSP estricta, validación adicional y endurecimiento de contenedores.


## Corrección de arranque de Module Federation

El Shell usa un bootstrap asíncrono (`main.tsx` -> `bootstrap.tsx`) para inicializar el share scope antes de consumir React, ReactDOM y `@neofasa/shared`. Esto evita el error habitual de Module Federation `Shared module is not available for eager consumption`. Los remotos de producción se resuelven con la URL del mismo origen del navegador y publican sus chunks bajo `/malware/`, `/phishing/` y `/quarantine/`. Si un remoto falla, el Shell permanece visible y muestra un error del módulo en lugar de dejar la página en blanco.
