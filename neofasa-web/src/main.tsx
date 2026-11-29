// Module Federation necesita un punto de entrada asíncrono antes de consumir
// módulos compartidos (React, ReactDOM y @neofasa/shared).
import('./bootstrap').catch((error: unknown) => {
  console.error('[NEOFASA] No se pudo iniciar la aplicación:', error)
  const root = document.getElementById('root')
  if (root) {
    root.innerHTML = `
      <main style="min-height:100vh;background:#06080b;color:#cbd5e1;padding:32px;font-family:ui-monospace,monospace">
        <h1 style="color:#ff1e56">NEOFASA WEB // ERROR DE INICIO</h1>
        <p>No se pudo inicializar React o los módulos compartidos.</p>
        <p>Abre las herramientas del navegador (F12) y revisa Console.</p>
      </main>`
  }
})
