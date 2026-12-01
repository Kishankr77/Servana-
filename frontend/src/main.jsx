import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { authService } from './services/api'
import './index.css'

// Restore the in-memory access token from the httpOnly refresh cookie before
// React mounts, so protected screens render with an authenticated client.
authService.bootstrap().finally(() => {
  ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  )
})
