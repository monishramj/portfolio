import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'

// old hash links (/#/?view=projects&channel=x) still land in the right place: /projects/x
if (location.hash.startsWith('#/')) {
  const [path, query] = location.hash.slice(1).split('?');
  const q = new URLSearchParams(query);
  const channel = q.get('channel');
  history.replaceState(null, '', query ? '/' + [q.get('view') || (channel && 'projects'), channel].filter(Boolean).join('/') : path);
}

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>
)
