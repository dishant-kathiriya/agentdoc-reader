import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { SidebarApp } from './SidebarApp';
import './styles/app.css';

declare global {
  interface Window {
    __AGENTSTACK_VIEW_TYPE__?: 'sidebar' | 'reader';
  }
}

const rootEl = document.getElementById('root');
if (rootEl) {
  const viewType =
    rootEl.dataset.viewType ||
    window.__AGENTSTACK_VIEW_TYPE__ ||
    'reader';

  createRoot(rootEl).render(
    <StrictMode>
      {viewType === 'sidebar' ? <SidebarApp /> : <App />}
    </StrictMode>
  );
}
