import type { WorkspaceOportunidade } from '../api';

type Oportunidade = WorkspaceOportunidade['oportunidade'];
export type EstadoExtracao = Oportunidade['keywordsExtracao'];

export const INTERVALO_EXTRACAO_MS = 3000;

export type ComExtracao = Pick<Oportunidade, 'keywordsStatus'> & Partial<Pick<Oportunidade, 'keywordsExtracao' | 'keywordsErro'>>;

export function extracaoEmAndamento(item: ComExtracao): boolean {
  return item.keywordsExtracao === 'PENDENTE' || item.keywordsExtracao === 'EXTRAINDO';
}

export function vagaProntaParaGerar(item: ComExtracao): boolean {
  return item.keywordsStatus !== 'PENDENTE' && !extracaoEmAndamento(item);
}

export function textoExtracao(item: ComExtracao): string | null {
  switch (item.keywordsExtracao) {
    case 'PENDENTE':
    case 'EXTRAINDO':
      return 'Lendo a vaga para encontrar as palavras-chave';
    case 'ERRO':
      return 'Não conseguimos ler as palavras-chave da vaga';
    case 'PRONTAS':
      return null;
    default:
      return item.keywordsStatus === 'PENDENTE' ? 'As palavras-chave da vaga ainda não estão prontas' : null;
  }
}
