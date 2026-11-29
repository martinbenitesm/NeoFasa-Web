import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-600.css'
import '@fontsource/jetbrains-mono/latin-400.css'
import '../index.css'
import { StoreProvider } from '@neofasa/shared'
import QuarantineModule from './quarantine'

createRoot(document.getElementById('root')!).render(<StrictMode><StoreProvider><main className="p-6"><QuarantineModule /></main></StoreProvider></StrictMode>)
