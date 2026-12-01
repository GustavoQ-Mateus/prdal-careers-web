export type TipoSinal = 'http' | 'mensagem' | 'llm' | 'interno';
export type StatusSinal = number | 'ok' | 'erro' | 'dlq' | 'circuito_aberto';
export type EstadoJob = 'na_fila' | 'executando' | 'concluido' | 'falhou';

export type JobSinal = { id: string; tipo: string; estado: EstadoJob; etapa?: number; totalEtapas?: number };

export type Sinal = {
  id: string;
  ocorridoEm: string;
  correlacaoId: string;
  origem: string;
  destino: string;
  tipo: TipoSinal;
  rota?: string;
  status?: StatusSinal;
  duracaoMs?: number;
  job?: JobSinal;
  tokens?: number;
};

export type EstadoServico = 'subindo' | 'pronto' | 'degradado' | 'fora' | 'adormecido';
export type EstadoCircuito = 'fechado' | 'meio_aberto' | 'aberto';

export type EstadoSistema = {
  servicos: Record<string, EstadoServico>;
  filas: Record<string, { mensagens: number; consumidores: number }>;
  circuitos: Record<string, EstadoCircuito>;
};

export type Conexao = 'conectando' | 'conectada' | 'caiu';

export type OuvintesSinais = {
  aoSinal: (sinal: Sinal) => void;
  aoEstado: (estado: EstadoSistema) => void;
  aoConexao: (conexao: Conexao) => void;
};

export interface FonteSinais {
  iniciar(ouvintes: OuvintesSinais): () => void;
}

const TIPOS: TipoSinal[] = ['http', 'mensagem', 'llm', 'interno'];
const CODIGO_ERRO_HTTP = 500;

export function lerSinal(texto: string): Sinal | null {
  const dados = lerJson(texto);
  if (!dados) return null;
  const { id, ocorridoEm, correlacaoId, origem, destino, tipo } = dados;
  if ([id, ocorridoEm, correlacaoId, origem, destino].some((valor) => typeof valor !== 'string')) return null;
  if (!TIPOS.includes(tipo as TipoSinal)) return null;
  return dados as Sinal;
}

export function lerEstado(texto: string): EstadoSistema | null {
  const dados = lerJson(texto);
  if (!dados) return null;
  return {
    servicos: (dados.servicos ?? {}) as EstadoSistema['servicos'],
    filas: (dados.filas ?? {}) as EstadoSistema['filas'],
    circuitos: (dados.circuitos ?? {}) as EstadoSistema['circuitos'],
  };
}

export function sinalComErro(sinal: Sinal): boolean {
  const { status } = sinal;
  if (typeof status === 'number') return status >= CODIGO_ERRO_HTTP;
  return status === 'erro' || status === 'dlq' || status === 'circuito_aberto' || sinal.job?.estado === 'falhou';
}

function lerJson(texto: string): Record<string, unknown> | null {
  try {
    const dados: unknown = JSON.parse(texto);
    return dados && typeof dados === 'object' ? (dados as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}
