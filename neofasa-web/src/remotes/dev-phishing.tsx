import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-600.css'
import '@fontsource/jetbrains-mono/latin-400.css'
import '../index.css'
import PhishingModule from './phishing'

createRoot(document.getElementById('root')!).render(<StrictMode><main className="p-6"><PhishingModule /></main></StrictMode>)
