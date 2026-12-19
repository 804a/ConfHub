import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { onlineManager } from '@tanstack/react-query'
import { Provider } from 'react-redux'
import { createBrowserStore } from './store/store'
import QueryProvider from './query/QueryProvider'
import './index.css'
import App from './App.tsx'

onlineManager.setOnline(navigator.onLine)

const store = createBrowserStore(window)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}><QueryProvider><App /></QueryProvider></Provider>
  </StrictMode>,
)
