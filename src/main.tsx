import { StrictMode, Suspense, lazy } from 'react';
import { ehRotaDemoGrafo } from './rotas';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import { App } from './App';
import { applyTheme, initialTheme } from './lib/theme';
import './index.css';

window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
  const chave = 'prdal:chunk-reload';
  if (!sessionStorage.getItem(chave)) {
    sessionStorage.setItem(chave, '1');
    window.location.reload();
  } else {
    sessionStorage.removeItem(chave);
  }
});

applyTheme(initialTheme());

const queryClient = new QueryClient();

const PaginaDemo =
  import.meta.env.VITE_DEMO_GRAFO === '1' && ehRotaDemoGrafo(window.location.pathname, import.meta.env.VITE_DEMO_GRAFO)
    ? lazy(() => import('./demo/PaginaDemo'))
    : null;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {PaginaDemo ? (
      <Suspense fallback={null}>
        <PaginaDemo />
      </Suspense>
    ) : (
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    )}
  </StrictMode>,
);
