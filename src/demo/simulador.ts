import {
  AGLOMERADOS,
  IDS_AI_SERVICE,
  IDS_API,
  IDS_BATCH,
  IDS_COPILOTO,
  IDS_DOC_SERVICE,
  IDS_RABBITMQ,
  IDS_WEB,
  IDS_WORKER,
  idExecutor,
} from './topologia.ts';
import type {
  EstadoServico,
  EstadoSistema,
  FonteSinais,
  JobSinal,
  OuvintesSinais,
  Sinal,
  StatusSinal,
  TipoSinal,
} from './sinais.ts';

export type Mundo = EstadoSistema;

export type Passo = {
  aposMs: number;
  sinal?: Omit<Sinal, 'id' | 'ocorridoEm' | 'correlacaoId'>;
  mudarMundo?: (mundo: Mundo) => void;
};

export type NomeCenario =
  | 'servicos_subindo'
  | 'login'
  | 'mensagem_copiloto'
  | 'geracao_curriculo'
  | 'job_ate_dlq'
  | 'circuito_aberto'
  | 'batch'
  | 'conteiner_caindo';

export const ORDEM_CENARIOS: NomeCenario[] = [
  'servicos_subindo',
  'login',
  'mensagem_copiloto',
  'geracao_curriculo',
  'job_ate_dlq',
  'circuito_aberto',
  'batch',
  'conteiner_caindo',
];

const INTERVALO_ESTADO_MS = 2_000;
const PAUSA_ENTRE_CENARIOS_MS = 4_000;
const SERVICOS_ADORMECIDOS = ['batch', 'lembrete'];
const FILAS = ['prdal.jobs', 'prdal.jobs.dlq', 'prdal.eventos.conversa', 'prdal.eventos.webhook'];
const ETAPAS_GERACAO = 5;
const TENTATIVAS_ATE_DLQ = 3;
const TOKENS_POR_PEDACO = 37;
const PEDACOS_STREAMING = 8;

export function mundoInicial(): Mundo {
  const servicos: Record<string, EstadoServico> = {};
  for (const aglomerado of AGLOMERADOS) {
    servicos[aglomerado.id] = SERVICOS_ADORMECIDOS.includes(aglomerado.id) ? 'adormecido' : 'pronto';
  }
  return {
    servicos,
    filas: Object.fromEntries(FILAS.map((fila) => [fila, { mensagens: 0, consumidores: 1 }])),
    circuitos: { 'api->ai-service': 'fechado', 'api->doc-service': 'fechado', 'worker->ai-service': 'fechado' },
  };
}

function passo(
  aposMs: number,
  origem: string,
  destino: string,
  tipo: TipoSinal,
  extra: { rota?: string; status?: StatusSinal; duracaoMs?: number; job?: JobSinal; tokens?: number } = {},
): Passo {
  return { aposMs, sinal: { origem, destino, tipo, ...extra } };
}

function mudar(aposMs: number, mudarMundo: (mundo: Mundo) => void): Passo {
  return { aposMs, mudarMundo };
}

function streamingLlm(origem: string, inicioMs: number): Passo[] {
  return Array.from({ length: PEDACOS_STREAMING }, (_, indice) =>
    passo(inicioMs + indice * 250, origem, 'llm', 'llm', { status: 'ok', tokens: (indice + 1) * TOKENS_POR_PEDACO }),
  );
}

function filaMais(nome: string, delta: number) {
  return (mundo: Mundo) => {
    const fila = mundo.filas[nome];
    if (fila) fila.mensagens = Math.max(0, fila.mensagens + delta);
  };
}

function cenarioServicosSubindo(): Passo[] {
  const ordem = ['postgres', 'armazenamento', 'rabbitmq', 'llm', 'ai-service', 'doc-service', 'api', 'worker', 'copiloto', 'web'];
  return [
    mudar(0, (mundo) => {
      for (const id of ordem) mundo.servicos[id] = 'subindo';
    }),
    ...ordem.map((id, indice) =>
      mudar(1_500 + indice * 700, (mundo) => {
        mundo.servicos[id] = 'pronto';
      }),
    ),
  ];
}

function cenarioLogin(): Passo[] {
  return [
    passo(0, IDS_WEB.login, IDS_API.auth, 'http', { rota: 'POST /auth/login' }),
    passo(150, IDS_API.auth, 'postgres', 'interno', { status: 'ok', duracaoMs: 12 }),
    passo(320, IDS_API.auth, IDS_WEB.login, 'http', { rota: 'POST /auth/login', status: 200, duracaoMs: 180 }),
  ];
}

function cenarioMensagemCopiloto(): Passo[] {
  return [
    passo(0, IDS_WEB.copiloto, IDS_API.copiloto, 'http', { rota: 'POST /copiloto/mensagens' }),
    passo(120, IDS_API.copiloto, IDS_COPILOTO.turno, 'interno'),
    passo(250, IDS_COPILOTO.turno, IDS_AI_SERVICE.copiloto, 'http', { rota: 'POST /copiloto/turno' }),
    ...streamingLlm(IDS_AI_SERVICE.copiloto, 400),
    passo(2_500, IDS_COPILOTO.turno, IDS_COPILOTO.analisarVaga, 'interno'),
    passo(2_700, IDS_COPILOTO.analisarVaga, IDS_AI_SERVICE.analiseAts, 'http', { rota: 'POST /analise-ats' }),
    passo(3_000, IDS_AI_SERVICE.analiseAts, 'llm', 'llm', { status: 'ok', duracaoMs: 900 }),
    passo(4_000, IDS_AI_SERVICE.analiseAts, IDS_COPILOTO.analisarVaga, 'http', { status: 200, duracaoMs: 1_300 }),
    passo(4_200, IDS_AI_SERVICE.copiloto, IDS_COPILOTO.turno, 'http', { status: 200, duracaoMs: 3_900 }),
    passo(4_400, IDS_API.copiloto, IDS_WEB.copiloto, 'http', { rota: 'POST /copiloto/mensagens', status: 200, duracaoMs: 4_400 }),
  ];
}

function etapaJob(id: string, estado: JobSinal['estado'], etapa?: number): JobSinal {
  return { id, tipo: 'gerar_curriculo', estado, etapa, totalEtapas: ETAPAS_GERACAO };
}

function cenarioGeracaoCurriculo(jobId: string): Passo[] {
  const executor = idExecutor('gerar_curriculo');
  return [
    passo(0, IDS_WEB.curriculos, IDS_API.curriculos, 'http', { rota: 'POST /curriculos' }),
    passo(150, IDS_API.curriculos, IDS_RABBITMQ.exchangeJobs, 'mensagem', { job: etapaJob(jobId, 'na_fila') }),
    passo(300, IDS_RABBITMQ.exchangeJobs, IDS_RABBITMQ.filaJobs, 'mensagem'),
    mudar(300, filaMais('prdal.jobs', 1)),
    passo(400, IDS_API.curriculos, IDS_WEB.curriculos, 'http', { status: 202, duracaoMs: 60 }),
    passo(1_500, IDS_RABBITMQ.filaJobs, executor, 'mensagem', { job: etapaJob(jobId, 'executando', 1) }),
    mudar(1_500, filaMais('prdal.jobs', -1)),
    passo(1_800, executor, IDS_AI_SERVICE.rag, 'http', { status: 200, duracaoMs: 220 }),
    passo(2_400, executor, IDS_AI_SERVICE.analiseAts, 'http', { job: etapaJob(jobId, 'executando', 2) }),
    passo(2_700, IDS_AI_SERVICE.analiseAts, 'llm', 'llm', { status: 'ok', duracaoMs: 800 }),
    passo(3_800, executor, IDS_AI_SERVICE.geracao, 'http', { job: etapaJob(jobId, 'executando', 3) }),
    ...streamingLlm(IDS_AI_SERVICE.geracao, 4_000),
    passo(6_400, executor, IDS_AI_SERVICE.score, 'http', { status: 200, duracaoMs: 300, job: etapaJob(jobId, 'executando', 4) }),
    passo(7_200, executor, IDS_DOC_SERVICE.pdf, 'http', { rota: 'POST /pdf', job: etapaJob(jobId, 'executando', 5) }),
    passo(7_800, IDS_DOC_SERVICE.pdf, 'armazenamento', 'interno', { status: 'ok', duracaoMs: 40 }),
    passo(8_000, executor, 'postgres', 'interno', { status: 'ok', job: etapaJob(jobId, 'concluido', ETAPAS_GERACAO) }),
    passo(8_600, IDS_WORKER.outbox, 'postgres', 'interno', { status: 'ok' }),
    passo(8_800, IDS_WORKER.outbox, IDS_RABBITMQ.exchangeEventos, 'mensagem', { rota: 'curriculo.gerado' }),
    passo(9_000, IDS_RABBITMQ.exchangeEventos, IDS_RABBITMQ.filaEventosConversa, 'mensagem', { rota: 'curriculo.gerado' }),
    passo(9_000, IDS_RABBITMQ.exchangeEventos, IDS_RABBITMQ.filaEventosWebhook, 'mensagem', { rota: 'curriculo.gerado' }),
    passo(9_400, IDS_RABBITMQ.filaEventosConversa, IDS_WORKER.consumidorConversa, 'mensagem'),
    passo(9_700, IDS_WORKER.consumidorConversa, 'postgres', 'interno', { status: 'ok' }),
  ];
}

function cenarioJobAteDlq(jobId: string): Passo[] {
  const executor = idExecutor('extrair_keywords');
  const job = (estado: JobSinal['estado']): JobSinal => ({ id: jobId, tipo: 'extrair_keywords', estado });
  const tentativas = Array.from({ length: TENTATIVAS_ATE_DLQ }, (_, indice) => [
    passo(800 + indice * 1_200, IDS_RABBITMQ.filaJobs, executor, 'mensagem', { job: job('executando') }),
    passo(1_100 + indice * 1_200, executor, IDS_AI_SERVICE.keywords, 'http', { status: 500, duracaoMs: 300 }),
  ]).flat();
  return [
    passo(0, IDS_API.oportunidades, IDS_RABBITMQ.exchangeJobs, 'mensagem', { job: job('na_fila') }),
    passo(200, IDS_RABBITMQ.exchangeJobs, IDS_RABBITMQ.filaJobs, 'mensagem'),
    ...tentativas,
    passo(4_600, IDS_RABBITMQ.filaJobs, IDS_RABBITMQ.exchangeJobsDlx, 'mensagem', { status: 'dlq' }),
    passo(4_800, IDS_RABBITMQ.exchangeJobsDlx, IDS_RABBITMQ.filaJobsDlq, 'mensagem', { status: 'dlq', job: job('falhou') }),
    mudar(4_800, filaMais('prdal.jobs.dlq', 1)),
  ];
}

function cenarioCircuitoAberto(): Passo[] {
  const falhas = [0, 600, 1_200].map((aposMs) =>
    passo(aposMs, IDS_API.oportunidades, IDS_AI_SERVICE.classificacao, 'http', { status: 503, duracaoMs: 2_000 }),
  );
  return [
    mudar(0, (mundo) => {
      mundo.servicos['ai-service'] = 'fora';
      mundo.servicos.api = 'degradado';
    }),
    ...falhas,
    mudar(1_400, (mundo) => {
      mundo.circuitos['api->ai-service'] = 'aberto';
    }),
    passo(2_000, 'api', 'ai-service', 'http', { status: 'circuito_aberto', duracaoMs: 1 }),
    mudar(9_000, (mundo) => {
      mundo.servicos['ai-service'] = 'subindo';
      mundo.circuitos['api->ai-service'] = 'meio_aberto';
    }),
    mudar(11_000, (mundo) => {
      mundo.servicos['ai-service'] = 'pronto';
      mundo.servicos.api = 'pronto';
      mundo.circuitos['api->ai-service'] = 'fechado';
    }),
  ];
}

function cenarioBatch(): Passo[] {
  return [
    mudar(0, (mundo) => {
      mundo.servicos.batch = 'subindo';
    }),
    mudar(1_500, (mundo) => {
      mundo.servicos.batch = 'pronto';
    }),
    passo(1_600, IDS_BATCH.reprocessarKeywords, 'postgres', 'interno', { status: 'ok', duracaoMs: 30 }),
    passo(2_000, IDS_BATCH.reprocessarKeywords, IDS_AI_SERVICE.keywords, 'http', { status: 200, duracaoMs: 400 }),
    passo(2_600, IDS_BATCH.reprocessarKeywords, IDS_AI_SERVICE.keywords, 'http', { status: 200, duracaoMs: 380 }),
    passo(3_200, IDS_BATCH.reprocessarKeywords, 'postgres', 'interno', { status: 'ok', duracaoMs: 25 }),
    mudar(5_000, (mundo) => {
      mundo.servicos.batch = 'adormecido';
    }),
  ];
}

function cenarioConteinerCaindo(): Passo[] {
  return [
    mudar(0, (mundo) => {
      mundo.servicos['doc-service'] = 'fora';
      mundo.servicos.worker = 'degradado';
    }),
    passo(800, idExecutor('gerar_curriculo'), IDS_DOC_SERVICE.pdf, 'http', { status: 'erro', duracaoMs: 5_000 }),
    mudar(6_000, (mundo) => {
      mundo.servicos['doc-service'] = 'subindo';
    }),
    mudar(8_000, (mundo) => {
      mundo.servicos['doc-service'] = 'pronto';
      mundo.servicos.worker = 'pronto';
    }),
  ];
}

export function montarCenario(nome: NomeCenario, sufixo: string): Passo[] {
  switch (nome) {
    case 'servicos_subindo':
      return cenarioServicosSubindo();
    case 'login':
      return cenarioLogin();
    case 'mensagem_copiloto':
      return cenarioMensagemCopiloto();
    case 'geracao_curriculo':
      return cenarioGeracaoCurriculo(`job-${sufixo}`);
    case 'job_ate_dlq':
      return cenarioJobAteDlq(`job-${sufixo}`);
    case 'circuito_aberto':
      return cenarioCircuitoAberto();
    case 'batch':
      return cenarioBatch();
    case 'conteiner_caindo':
      return cenarioConteinerCaindo();
  }
}

export function duracaoCenario(passos: Passo[]): number {
  return passos.reduce((maior, item) => Math.max(maior, item.aposMs), 0);
}

function copiarMundo(mundo: Mundo): Mundo {
  return {
    servicos: { ...mundo.servicos },
    filas: Object.fromEntries(Object.entries(mundo.filas).map(([nome, fila]) => [nome, { ...fila }])),
    circuitos: { ...mundo.circuitos },
  };
}

export class SimuladorSinais implements FonteSinais {
  iniciar({ aoSinal, aoEstado, aoConexao }: OuvintesSinais): () => void {
    const mundo = mundoInicial();
    const temporizadores: ReturnType<typeof setTimeout>[] = [];
    let contador = 0;

    const agendarCenario = (indice: number) => {
      const nome = ORDEM_CENARIOS[indice % ORDEM_CENARIOS.length];
      contador += 1;
      const sufixo = `${contador}`;
      const correlacaoId = `sim-${nome}-${sufixo}`;
      const passos = montarCenario(nome, sufixo);
      passos.forEach((item, posicao) => {
        temporizadores.push(
          setTimeout(() => {
            item.mudarMundo?.(mundo);
            if (item.sinal) {
              aoSinal({
                ...item.sinal,
                id: `${correlacaoId}-${posicao}`,
                ocorridoEm: new Date().toISOString(),
                correlacaoId,
              });
            }
          }, item.aposMs),
        );
      });
      temporizadores.push(setTimeout(() => agendarCenario(indice + 1), duracaoCenario(passos) + PAUSA_ENTRE_CENARIOS_MS));
    };

    aoConexao('conectada');
    aoEstado(copiarMundo(mundo));
    const relogio = setInterval(() => aoEstado(copiarMundo(mundo)), INTERVALO_ESTADO_MS);
    agendarCenario(0);
    return () => {
      clearInterval(relogio);
      temporizadores.forEach(clearTimeout);
    };
  }
}
