import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.tsx';
import './index.css';
import './utils/verifyRLS'; // Auto-verify RLS in development

// StrictMode disabled to prevent MediaPipe WASM double initialization
createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>
);
