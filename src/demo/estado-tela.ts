import { ETAPAS_ATS, aglomeradoDe, chaveAresta, idExecutor } from './topologia.ts';
import { sinalComErro, type EstadoSistema, type JobSinal, type Sinal, type TipoSinal } from './sinais.ts';

export type CorSinal = TipoSinal | 'erro';
export type Aceso = { em: number; cor: CorSinal };
export type JobNaTela = { job: JobSinal; executor: string; atualizadoEm: number };
export type EtapaAts = { ordem: number; em: number };
export type Latencia = { soma: number; quantidade: number };

export type EstadoTela = {
  acesos: Record<string, Aceso>;
  arestasAcesas: Record<string, Aceso>;
  trilha: Sinal[];
  ultimosPorNo: Record<string, Sinal[]>;
  jobs: Record<string, JobNaTela>;
  etapasAts: Record<string, EtapaAts>;
  ordemAts: { correlacaoId: string; vistos: string[] };
  tokensPorCorrelacao: Record<string, number>;
  tokensAtuais: number;
  tokensEm: number;
  tokensSessao: number;
  chamadasLlm: number;
  horariosHttp: number[];
  latencias: Record<string, Latencia>;
  sistema: EstadoSistema;
};

export const DURACAO_ACESO_PADRAO_MS = 10_000;
export const LIMITE_TRILHA = 200;
export const LIMITE_ULTIMOS_POR_NO = 3;
export const JANELA_REQUISICOES_MS = 5_000;

export function estadoInicial(): EstadoTela {
  return {
    acesos: {},
    arestasAcesas: {},
    trilha: [],
    ultimosPorNo: {},
    jobs: {},
    etapasAts: {},
    ordemAts: { correlacaoId: '', vistos: [] },
    tokensPorCorrelacao: {},
    tokensAtuais: 0,
    tokensEm: 0,
    tokensSessao: 0,
    chamadasLlm: 0,
    horariosHttp: [],
    latencias: {},
    sistema: { servicos: {}, filas: {}, circuitos: {} },
  };
}

export function brilho(acesoEm: number, agora: number, duracaoMs: number): number {
  if (duracaoMs <= 0) return 0;
  const progresso = (agora - acesoEm) / duracaoMs;
  if (progresso <= 0) return 1;
  if (progresso >= 1) return 0;
  return 0.5 * (1 + Math.cos(Math.PI * progresso));
}

export function corDoSinal(sinal: Sinal): CorSinal {
  return sinalComErro(sinal) ? 'erro' : sinal.tipo;
}

export function aplicarSinal(estado: EstadoTela, sinal: Sinal, agora: number): EstadoTela {
  const aceso: Aceso = { em: agora, cor: corDoSinal(sinal) };
  const proximo: EstadoTela = {
    ...estado,
    acesos: { ...estado.acesos, [sinal.origem]: aceso, [sinal.destino]: aceso },
    arestasAcesas: { ...estado.arestasAcesas, [chaveAresta(sinal.origem, sinal.destino)]: aceso },
    trilha: [sinal, ...estado.trilha].slice(0, LIMITE_TRILHA),
    ultimosPorNo: registrarUltimos(estado.ultimosPorNo, sinal),
    horariosHttp: sinal.tipo === 'http' ? [...podarHorarios(estado.horariosHttp, agora), agora] : estado.horariosHttp,
    latencias: registrarLatencia(estado.latencias, sinal),
  };
  return aplicarEtapaAts(aplicarLlm(aplicarJob(proximo, sinal, agora), sinal, agora), sinal, agora);
}

export const ACESO_ATE_APAGAR = Number.POSITIVE_INFINITY;

export function iluminar(estado: EstadoTela, sinal: Sinal, agora: number): EstadoTela {
  const aceso: Aceso = { em: agora, cor: corDoSinal(sinal) };
  return {
    ...estado,
    acesos: { ...estado.acesos, [sinal.origem]: aceso, [sinal.destino]: aceso },
    arestasAcesas: { ...estado.arestasAcesas, [chaveAresta(sinal.origem, sinal.destino)]: aceso },
  };
}

export function apagarAcesosFixos(estado: EstadoTela): EstadoTela {
  const temporario = (aceso: Aceso) => aceso.em !== ACESO_ATE_APAGAR;
  return {
    ...estado,
    acesos: filtrarRegistro(estado.acesos, temporario),
    arestasAcesas: filtrarRegistro(estado.arestasAcesas, temporario),
  };
}

export function aplicarEstadoSistema(estado: EstadoTela, sistema: EstadoSistema): EstadoTela {
  return { ...estado, sistema };
}

export function podar(estado: EstadoTela, agora: number, duracaoMs: number): EstadoTela {
  const vivo = (aceso: Aceso) => agora - aceso.em < duracaoMs;
  const jobs = Object.fromEntries(
    Object.entries(estado.jobs).filter(([, item]) => !jobTerminou(item.job) || agora - item.atualizadoEm < duracaoMs),
  );
  return {
    ...estado,
    acesos: filtrarRegistro(estado.acesos, vivo),
    arestasAcesas: filtrarRegistro(estado.arestasAcesas, vivo),
    etapasAts: filtrarRegistro(estado.etapasAts, (etapa) => agora - etapa.em < duracaoMs),
    jobs,
    horariosHttp: podarHorarios(estado.horariosHttp, agora),
  };
}

export function caminhoDaCorrelacao(trilha: Sinal[], correlacaoId: string): { nos: Set<string>; arestas: Set<string> } {
  const nos = new Set<string>();
  const arestas = new Set<string>();
  for (const sinal of trilha) {
    if (sinal.correlacaoId !== correlacaoId) continue;
    nos.add(sinal.origem);
    nos.add(sinal.destino);
    arestas.add(chaveAresta(sinal.origem, sinal.destino));
  }
  return { nos, arestas };
}

export function filtrarTrilha(trilha: Sinal[], correlacaoId: string | null): Sinal[] {
  if (!correlacaoId) return trilha;
  return trilha.filter((sinal) => sinal.correlacaoId === correlacaoId);
}

export function agendaRepeticao(
  trilha: Sinal[],
  inicioId: string | null,
  passoMs: number,
): { atrasoMs: number; sinal: Sinal }[] {
  const vistos = new Set<string>();
  const cronologica: Sinal[] = [];
  for (let indice = trilha.length - 1; indice >= 0; indice -= 1) {
    const sinal = trilha[indice];
    if (vistos.has(sinal.id)) continue;
    vistos.add(sinal.id);
    cronologica.push(sinal);
  }
  const posicaoInicio = inicioId ? cronologica.findIndex((sinal) => sinal.id === inicioId) : 0;
  return cronologica.slice(Math.max(posicaoInicio, 0)).map((sinal, indice) => ({ atrasoMs: indice * passoMs, sinal }));
}

export type Metricas = {
  requisicoesPorSegundo: number;
  mensagensEmTransito: number;
  jobsEmExecucao: number;
  chamadasLlm: number;
  tokensSessao: number;
  circuitosAbertos: number;
  latenciaMediaPorServico: Record<string, number>;
};

export function calcularMetricas(estado: EstadoTela, agora: number): Metricas {
  const filas = Object.values(estado.sistema.filas);
  const latenciaMediaPorServico = Object.fromEntries(
    Object.entries(estado.latencias).map(([servico, { soma, quantidade }]) => [servico, Math.round(soma / quantidade)]),
  );
  return {
    requisicoesPorSegundo: podarHorarios(estado.horariosHttp, agora).length / (JANELA_REQUISICOES_MS / 1000),
    mensagensEmTransito: filas.reduce((total, fila) => total + fila.mensagens, 0),
    jobsEmExecucao: Object.values(estado.jobs).filter((item) => !jobTerminou(item.job)).length,
    chamadasLlm: estado.chamadasLlm,
    tokensSessao: estado.tokensSessao,
    circuitosAbertos: Object.values(estado.sistema.circuitos).filter((circuito) => circuito === 'aberto').length,
    latenciaMediaPorServico,
  };
}

export function correlacaoMaisRecente(trilha: Sinal[]): string | null {
  return trilha[0]?.correlacaoId ?? null;
}

function jobTerminou(job: JobSinal): boolean {
  return job.estado === 'concluido' || job.estado === 'falhou';
}

function aplicarJob(estado: EstadoTela, sinal: Sinal, agora: number): EstadoTela {
  if (!sinal.job) return estado;
  const executor = idExecutor(sinal.job.tipo);
  return { ...estado, jobs: { ...estado.jobs, [sinal.job.id]: { job: sinal.job, executor, atualizadoEm: agora } } };
}

function aplicarLlm(estado: EstadoTela, sinal: Sinal, agora: number): EstadoTela {
  if (sinal.destino !== 'llm' && sinal.origem !== 'llm') return estado;
  const anterior = estado.tokensPorCorrelacao[sinal.correlacaoId];
  const novaChamada = sinal.destino === 'llm' && (sinal.tokens === undefined || anterior === undefined);
  const chamadasLlm = estado.chamadasLlm + (novaChamada ? 1 : 0);
  if (sinal.tokens === undefined) return { ...estado, chamadasLlm };
  const delta = Math.max(0, sinal.tokens - (anterior ?? 0));
  return {
    ...estado,
    chamadasLlm,
    tokensPorCorrelacao: { ...estado.tokensPorCorrelacao, [sinal.correlacaoId]: Math.max(sinal.tokens, anterior ?? 0) },
    tokensAtuais: sinal.tokens,
    tokensEm: agora,
    tokensSessao: estado.tokensSessao + delta,
  };
}

function aplicarEtapaAts(estado: EstadoTela, sinal: Sinal, agora: number): EstadoTela {
  if (!ETAPAS_ATS.includes(sinal.destino)) return estado;
  const mesmaOperacao = estado.ordemAts.correlacaoId === sinal.correlacaoId;
  const vistos = mesmaOperacao ? estado.ordemAts.vistos : [];
  const jaVisto = vistos.includes(sinal.destino);
  const proximosVistos = jaVisto ? vistos : [...vistos, sinal.destino];
  const etapasAts = mesmaOperacao ? { ...estado.etapasAts } : {};
  etapasAts[sinal.destino] = { ordem: proximosVistos.indexOf(sinal.destino) + 1, em: agora };
  return { ...estado, etapasAts, ordemAts: { correlacaoId: sinal.correlacaoId, vistos: proximosVistos } };
}

function registrarUltimos(ultimos: Record<string, Sinal[]>, sinal: Sinal): Record<string, Sinal[]> {
  const proximo = { ...ultimos };
  for (const id of new Set([sinal.origem, sinal.destino])) {
    proximo[id] = [sinal, ...(ultimos[id] ?? [])].slice(0, LIMITE_ULTIMOS_POR_NO);
  }
  return proximo;
}

function registrarLatencia(latencias: Record<string, Latencia>, sinal: Sinal): Record<string, Latencia> {
  const servico = aglomeradoDe(sinal.destino);
  if (sinal.duracaoMs === undefined || !servico) return latencias;
  const atual = latencias[servico] ?? { soma: 0, quantidade: 0 };
  return { ...latencias, [servico]: { soma: atual.soma + sinal.duracaoMs, quantidade: atual.quantidade + 1 } };
}

function podarHorarios(horarios: number[], agora: number): number[] {
  return horarios.filter((horario) => agora - horario < JANELA_REQUISICOES_MS);
}

function filtrarRegistro<T>(registro: Record<string, T>, manter: (valor: T) => boolean): Record<string, T> {
  return Object.fromEntries(Object.entries(registro).filter(([, valor]) => manter(valor)));
}
