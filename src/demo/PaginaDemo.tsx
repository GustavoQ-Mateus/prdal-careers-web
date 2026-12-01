import { useMemo } from 'react';
import { urlBaseApi } from '../lib/url-api';
import { FonteSinaisSse } from './fonte-sse.ts';
import { SimuladorSinais } from './simulador.ts';
import { TelaGrafo } from './TelaGrafo';

function simuladorPedido(): boolean {
  return import.meta.env.DEV && new URLSearchParams(window.location.search).get('simular') === '1';
}

export default function PaginaDemo() {
  const simulado = simuladorPedido();
  const fonte = useMemo(
    () =>
      simulado
        ? new SimuladorSinais()
        : new FonteSinaisSse(urlBaseApi(import.meta.env.VITE_API_URL ?? 'http://localhost:3000', import.meta.env.VITE_API_VERSAO)),
    [simulado],
  );
  return <TelaGrafo fonte={fonte} simulado={simulado} />;
}
