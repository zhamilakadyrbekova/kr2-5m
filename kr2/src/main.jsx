import {createRoot} from 'react-dom/client'
import {BrowserRouter} from 'react-router'
import {QueryClient, QueryClientProvider} from '@tanstack/react-query'
import App from './App.jsx'
import './index.css'

const queryClient = new QueryClient({defaultOptions: {queries: {staleTime: 60_000}}})

createRoot(document.getElementById('root')).render(
    <QueryClientProvider client={queryClient}>
        <BrowserRouter><App/></BrowserRouter>
    </QueryClientProvider>
)
