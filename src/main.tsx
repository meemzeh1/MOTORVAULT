import { createRoot } from 'react-dom/client';
import { BrowserRouter, HashRouter } from 'react-router-dom';
import { App } from './App';
import '@fontsource-variable/manrope';
import './styles/main.css';

if (import.meta.env.DEV && location.hash.startsWith('#figmacapture=')) {
  const capture = document.createElement('script');
  capture.src = 'https://mcp.figma.com/mcp/html-to-design/capture.js';
  capture.async = true;
  document.head.appendChild(capture);
}

const Router = import.meta.env.PROD ? HashRouter : BrowserRouter;
createRoot(document.getElementById('root')!).render(<Router><App /></Router>);
