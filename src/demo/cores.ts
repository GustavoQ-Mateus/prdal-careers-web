import type { CorSinal } from './estado-tela.ts';
import type { EstadoServico } from './sinais.ts';

export const COR_FUNDO = '#0b0f14';
export const COR_NO = '#18202b';
export const COR_NO_BORDA = '#334155';
export const COR_ICONE_APAGADO = '#94a3b8';
export const COR_ICONE_ACESO = '#f8fafc';
export const COR_ARESTA = 'rgba(148, 163, 184, 0.14)';
export const COR_ROTULO = '#cbd5e1';
export const COR_ERRO = '#ef4444';

export const CORES_SINAL: Record<CorSinal, string> = {
  http: '#38bdf8',
  mensagem: '#f59e0b',
  llm: '#c084fc',
  interno: '#34d399',
  erro: COR_ERRO,
};

export const ROTULOS_TIPO: Record<CorSinal, string> = {
  http: 'HTTP',
  mensagem: 'Mensagem',
  llm: 'LLM',
  interno: 'Interno',
  erro: 'Erro',
};

export const CORES_ESTADO: Record<EstadoServico, string> = {
  subindo: '#38bdf8',
  pronto: '#22c55e',
  degradado: '#eab308',
  fora: '#64748b',
  adormecido: '#475569',
};

export const ROTULOS_ESTADO: Record<EstadoServico, string> = {
  subindo: 'subindo',
  pronto: 'pronto',
  degradado: 'degradado',
  fora: 'fora do ar',
  adormecido: 'adormecido',
};

export function comAlfa(hex: string, alfa: number): string {
  const valor = Number.parseInt(hex.slice(1), 16);
  const vermelho = (valor >> 16) & 255;
  const verde = (valor >> 8) & 255;
  const azul = valor & 255;
  return `rgba(${vermelho}, ${verde}, ${azul}, ${Math.max(0, Math.min(1, alfa))})`;
}
