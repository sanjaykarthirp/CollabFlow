import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext'
import { SocketProvider } from './context/SocketContext'
import { WorkspaceProvider } from './context/WorkspaceContext'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <SocketProvider>
        <WorkspaceProvider>
          <App />
        </WorkspaceProvider>
      </SocketProvider>
    </AuthProvider>
  </StrictMode>,
)
