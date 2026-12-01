import { AGLOMERADOS, ARESTAS, NOS, chaveAresta } from './topologia.ts';
import type { NoGrafo } from './desenho-2d.ts';
import type { Sinal } from './sinais.ts';

export type ArestaGrafo = {
  source: string | NoGrafo;
  target: string | NoGrafo;
  chave: string;
  interna: boolean;
  corParticula?: string;
};

export type DadosGrafo = { nodes: NoGrafo[]; links: ArestaGrafo[] };

export function montarDadosGrafo(): DadosGrafo {
  return {
    nodes: NOS.map((no) => ({ ...no })),
    links: ARESTAS.map((aresta) => ({
      source: aresta.origem,
      target: aresta.destino,
      chave: chaveAresta(aresta.origem, aresta.destino),
      interna: aresta.origem === aresta.destino.split(':')[0],
    })),
  };
}

export function mapaVizinhos(): Map<string, Set<string>> {
  const vizinhos = new Map<string, Set<string>>();
  const ligar = (de: string, para: string) => vizinhos.set(de, (vizinhos.get(de) ?? new Set()).add(para));
  for (const aresta of ARESTAS) {
    ligar(aresta.origem, aresta.destino);
    ligar(aresta.destino, aresta.origem);
  }
  return vizinhos;
}

export function servicoDoNo(no: NoGrafo): string {
  return AGLOMERADOS.find((aglomerado) => aglomerado.id === no.aglomerado)?.servico ?? no.aglomerado;
}

function escapar(texto: string): string {
  return texto.replace(/[&<>"']/g, (caractere) => `&#${caractere.charCodeAt(0)};`);
}

export function baloesDoNo(no: NoGrafo, ultimos: Sinal[]): string {
  const linhas = ultimos.map(
    (sinal) =>
      `<div style="color:#94a3b8">${escapar(sinal.origem)} → ${escapar(sinal.destino)}${
        sinal.status !== undefined ? ` · ${escapar(String(sinal.status))}` : ''
      }${sinal.duracaoMs !== undefined ? ` · ${sinal.duracaoMs} ms` : ''}</div>`,
  );
  return `<div style="font:12px 'Inter Variable',sans-serif;padding:6px 8px;background:#0f172a;border:1px solid #334155;border-radius:6px;color:#e2e8f0;max-width:320px">
<div style="font-weight:600">${escapar(no.rotulo)}</div>
<div style="color:#94a3b8;margin-bottom:4px">${escapar(servicoDoNo(no))} · <code>${escapar(no.id)}</code></div>
${linhas.length ? linhas.join('') : '<div style="color:#64748b">sem sinais recentes</div>'}
</div>`;
}
