import React from 'react'
import ReactDOM from 'react-dom/client'
import App from '@/App.jsx'
import '@/index.css'
import '@/styles/upgrades.css'
import { initWhatsAppClickTracking } from '@/lib/analytics'

initWhatsAppClickTracking()

ReactDOM.createRoot(document.getElementById('root')).render(
  <App />
)
