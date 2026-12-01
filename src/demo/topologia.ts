export type IdAglomerado =
  | 'web'
  | 'api'
  | 'copiloto'
  | 'ai-service'
  | 'llm'
  | 'doc-service'
  | 'rabbitmq'
  | 'worker'
  | 'batch'
  | 'lembrete'
  | 'postgres'
  | 'armazenamento';

export type AnimacaoIcone = 'girar' | 'pulsar' | 'mover' | 'piscar';

export type NoTopologia = {
  id: string;
  rotulo: string;
  aglomerado: IdAglomerado;
  icone: string;
  central: boolean;
  animacao?: AnimacaoIcone;
  fila?: string;
};

export type ArestaTopologia = { origem: string; destino: string };

export type Aglomerado = { id: IdAglomerado; rotulo: string; servico: string; icone: string; animacao?: AnimacaoIcone };

export const AGLOMERADOS: Aglomerado[] = [
  { id: 'web', rotulo: 'web', servico: 'Navegador', icone: 'Globe' },
  { id: 'api', rotulo: 'api', servico: 'API, NestJS', icone: 'Server' },
  { id: 'copiloto', rotulo: 'copiloto', servico: 'Copiloto', icone: 'Bot' },
  { id: 'ai-service', rotulo: 'ai-service', servico: 'ai-service, FastAPI', icone: 'Sparkles' },
  { id: 'llm', rotulo: 'llm', servico: 'Provedor de LLM', icone: 'Brain', animacao: 'pulsar' },
  { id: 'doc-service', rotulo: 'doc-service', servico: 'doc-service, .NET', icone: 'FileText' },
  { id: 'rabbitmq', rotulo: 'rabbitmq', servico: 'Mensageria, RabbitMQ', icone: 'Rabbit', animacao: 'mover' },
  { id: 'worker', rotulo: 'worker', servico: 'Worker', icone: 'Cog', animacao: 'girar' },
  { id: 'batch', rotulo: 'batch', servico: 'Batches', icone: 'Layers' },
  { id: 'lembrete', rotulo: 'lembrete', servico: 'Lambda', icone: 'BellRing' },
  { id: 'postgres', rotulo: 'postgres', servico: 'Dados, PostgreSQL', icone: 'Database', animacao: 'piscar' },
  { id: 'armazenamento', rotulo: 'armazenamento', servico: 'Dados, armazenamento', icone: 'HardDrive', animacao: 'piscar' },
];

export const IDS_WEB = {
  login: 'web:login',
  perfil: 'web:perfil',
  oportunidades: 'web:oportunidades',
  copiloto: 'web:copiloto',
  curriculos: 'web:curriculos',
  download: 'web:download',
} as const;

export const IDS_API = {
  auth: 'api:/auth',
  perfil: 'api:/perfil',
  oportunidades: 'api:/oportunidades',
  copiloto: 'api:/copiloto',
  curriculos: 'api:/curriculos',
  pipelineAts: 'api:/pipeline-ats',
  arquivos: 'api:/arquivos',
  jobs: 'api:/jobs',
  demo: 'api:/demo',
} as const;

export const IDS_COPILOTO = {
  turno: 'copiloto:turno',
  registrarOportunidade: 'copiloto:tool:registrar_oportunidade',
  analisarVaga: 'copiloto:tool:analisar_vaga',
  gerarCurriculo: 'copiloto:tool:gerar_curriculo',
  statusGeracao: 'copiloto:tool:status_geracao',
  confirmacao: 'copiloto:confirmacao',
} as const;

export const IDS_AI_SERVICE = {
  copiloto: 'ai-service:copiloto',
  classificacao: 'ai-service:classificacao',
  keywords: 'ai-service:keywords',
  analiseAts: 'ai-service:analise-ats',
  geracao: 'ai-service:geracao',
  score: 'ai-service:score',
  verificacao: 'ai-service:verificacao',
  juiz: 'ai-service:juiz',
  rag: 'ai-service:rag',
  renderizacao: 'ai-service:renderizacao',
} as const;

export const IDS_DOC_SERVICE = {
  docx: 'doc-service:docx',
  pdf: 'doc-service:pdf',
} as const;

export const IDS_RABBITMQ = {
  exchangeJobs: 'rabbitmq:exchange:prdal.jobs',
  exchangeEventos: 'rabbitmq:exchange:prdal.eventos',
  exchangeJobsDlx: 'rabbitmq:exchange:prdal.jobs.dlx',
  exchangeDemoSinais: 'rabbitmq:exchange:prdal.demo.sinais',
  filaJobs: 'rabbitmq:fila:prdal.jobs',
  filaJobsDlq: 'rabbitmq:fila:prdal.jobs.dlq',
  filaEventosConversa: 'rabbitmq:fila:prdal.eventos.conversa',
  filaEventosWebhook: 'rabbitmq:fila:prdal.eventos.webhook',
} as const;

export const TIPOS_JOB = [
  'gerar_curriculo',
  'extrair_keywords',
  'importar_lote',
  'reindexar_contexto',
  'empacotar_curriculo',
  'exportar_dados',
  'excluir_conta',
  'sincronizar_lembrete',
] as const;

export type TipoJob = (typeof TIPOS_JOB)[number];

export const IDS_WORKER = {
  outbox: 'worker:outbox',
  consumidorConversa: 'worker:consumidor:conversa',
  consumidorWebhook: 'worker:consumidor:webhook',
} as const;

export function idExecutor(tipo: string): string {
  return `worker:executor:${tipo}`;
}

export const IDS_BATCH = {
  reprocessarKeywords: 'batch:reprocessar-keywords',
  migrarArquivosS3: 'batch:migrar-arquivos-s3',
} as const;

export const IDS_LEMBRETE = { envio: 'lembrete:envio' } as const;

export const ETAPAS_ATS: string[] = [IDS_AI_SERVICE.analiseAts, IDS_AI_SERVICE.geracao, IDS_AI_SERVICE.score];

type DefinicaoSub = [id: string, rotulo: string, icone: string, animacao?: AnimacaoIcone];

const SUB_NOS: Record<IdAglomerado, DefinicaoSub[]> = {
  web: [
    [IDS_WEB.login, 'login', 'LogIn'],
    [IDS_WEB.perfil, 'perfil', 'UserRound'],
    [IDS_WEB.oportunidades, 'oportunidades', 'Briefcase'],
    [IDS_WEB.copiloto, 'copiloto', 'MessageSquare'],
    [IDS_WEB.curriculos, 'currículos', 'FileText'],
    [IDS_WEB.download, 'download', 'Download'],
  ],
  api: [
    [IDS_API.auth, '/auth', 'KeyRound'],
    [IDS_API.perfil, '/perfil', 'UserRound'],
    [IDS_API.oportunidades, '/oportunidades', 'Briefcase'],
    [IDS_API.copiloto, '/copiloto', 'MessageSquare'],
    [IDS_API.curriculos, '/curriculos', 'FileText'],
    [IDS_API.pipelineAts, '/pipeline-ats', 'Workflow'],
    [IDS_API.arquivos, '/arquivos', 'Paperclip'],
    [IDS_API.jobs, '/jobs', 'ListChecks'],
    [IDS_API.demo, '/demo', 'Radio'],
  ],
  copiloto: [
    [IDS_COPILOTO.turno, 'turno', 'Repeat'],
    [IDS_COPILOTO.registrarOportunidade, 'registrar_oportunidade', 'Wrench'],
    [IDS_COPILOTO.analisarVaga, 'analisar_vaga', 'Wrench'],
    [IDS_COPILOTO.gerarCurriculo, 'gerar_curriculo', 'Wrench'],
    [IDS_COPILOTO.statusGeracao, 'status_geracao', 'Wrench'],
    [IDS_COPILOTO.confirmacao, 'confirmação', 'CircleCheck'],
  ],
  'ai-service': [
    [IDS_AI_SERVICE.copiloto, 'copiloto', 'Bot'],
    [IDS_AI_SERVICE.classificacao, 'classificação', 'Tags'],
    [IDS_AI_SERVICE.keywords, 'keywords', 'Hash'],
    [IDS_AI_SERVICE.analiseAts, 'análise ATS', 'ScanSearch'],
    [IDS_AI_SERVICE.geracao, 'geração', 'PenLine'],
    [IDS_AI_SERVICE.score, 'score', 'Gauge'],
    [IDS_AI_SERVICE.verificacao, 'verificação', 'ShieldCheck'],
    [IDS_AI_SERVICE.juiz, 'juiz', 'Scale'],
    [IDS_AI_SERVICE.rag, 'RAG', 'BookOpen'],
    [IDS_AI_SERVICE.renderizacao, 'renderização', 'Brush'],
  ],
  llm: [],
  'doc-service': [
    [IDS_DOC_SERVICE.docx, 'DOCX', 'FileType'],
    [IDS_DOC_SERVICE.pdf, 'PDF', 'FileDown'],
  ],
  rabbitmq: [
    [IDS_RABBITMQ.exchangeJobs, 'prdal.jobs', 'Shuffle'],
    [IDS_RABBITMQ.exchangeEventos, 'prdal.eventos', 'Shuffle'],
    [IDS_RABBITMQ.exchangeJobsDlx, 'prdal.jobs.dlx', 'Shuffle'],
    [IDS_RABBITMQ.exchangeDemoSinais, 'prdal.demo.sinais', 'Radio'],
    [IDS_RABBITMQ.filaJobs, 'fila prdal.jobs', 'Mail', 'mover'],
    [IDS_RABBITMQ.filaJobsDlq, 'fila prdal.jobs.dlq', 'MailWarning', 'mover'],
    [IDS_RABBITMQ.filaEventosConversa, 'fila prdal.eventos.conversa', 'Mail', 'mover'],
    [IDS_RABBITMQ.filaEventosWebhook, 'fila prdal.eventos.webhook', 'Mail', 'mover'],
  ],
  worker: [
    ...TIPOS_JOB.map((tipo): DefinicaoSub => [idExecutor(tipo), tipo, 'Cog', 'girar']),
    [IDS_WORKER.outbox, 'outbox', 'Send'],
    [IDS_WORKER.consumidorConversa, 'consumidor conversa', 'Inbox'],
    [IDS_WORKER.consumidorWebhook, 'consumidor webhook', 'Webhook'],
  ],
  batch: [
    [IDS_BATCH.reprocessarKeywords, 'reprocessar-keywords', 'RefreshCw', 'girar'],
    [IDS_BATCH.migrarArquivosS3, 'migrar-arquivos-s3', 'FolderSync', 'girar'],
  ],
  lembrete: [[IDS_LEMBRETE.envio, 'envio de lembrete', 'Send']],
  postgres: [],
  armazenamento: [],
};

const PREFIXO_FILA = 'rabbitmq:fila:';

function montarNos(): NoTopologia[] {
  return AGLOMERADOS.flatMap((aglomerado) => [
    {
      id: aglomerado.id,
      rotulo: aglomerado.rotulo,
      aglomerado: aglomerado.id,
      icone: aglomerado.icone,
      central: true,
      animacao: aglomerado.animacao,
    },
    ...SUB_NOS[aglomerado.id].map(([id, rotulo, icone, animacao]) => ({
      id,
      rotulo,
      aglomerado: aglomerado.id,
      icone,
      central: false,
      animacao,
      fila: id.startsWith(PREFIXO_FILA) ? id.slice(PREFIXO_FILA.length) : undefined,
    })),
  ]);
}

export const NOS: NoTopologia[] = montarNos();

export const IDS = new Set(NOS.map((no) => no.id));

const ARESTAS_ENTRE_SERVICOS: ArestaTopologia[] = [
  { origem: 'web', destino: 'api' },
  { origem: IDS_WEB.login, destino: IDS_API.auth },
  { origem: IDS_WEB.perfil, destino: IDS_API.perfil },
  { origem: IDS_WEB.oportunidades, destino: IDS_API.oportunidades },
  { origem: IDS_WEB.copiloto, destino: IDS_API.copiloto },
  { origem: IDS_WEB.curriculos, destino: IDS_API.curriculos },
  { origem: IDS_WEB.download, destino: IDS_API.arquivos },
  { origem: IDS_API.copiloto, destino: IDS_COPILOTO.turno },
  { origem: IDS_COPILOTO.turno, destino: IDS_AI_SERVICE.copiloto },
  { origem: IDS_COPILOTO.turno, destino: IDS_COPILOTO.registrarOportunidade },
  { origem: IDS_COPILOTO.turno, destino: IDS_COPILOTO.analisarVaga },
  { origem: IDS_COPILOTO.turno, destino: IDS_COPILOTO.gerarCurriculo },
  { origem: IDS_COPILOTO.turno, destino: IDS_COPILOTO.statusGeracao },
  { origem: IDS_COPILOTO.turno, destino: IDS_COPILOTO.confirmacao },
  { origem: IDS_COPILOTO.analisarVaga, destino: IDS_AI_SERVICE.analiseAts },
  { origem: IDS_COPILOTO.gerarCurriculo, destino: IDS_RABBITMQ.exchangeJobs },
  { origem: IDS_COPILOTO.registrarOportunidade, destino: 'postgres' },
  { origem: IDS_COPILOTO.statusGeracao, destino: 'postgres' },
  { origem: 'api', destino: 'ai-service' },
  { origem: 'api', destino: 'doc-service' },
  { origem: 'api', destino: 'postgres' },
  { origem: IDS_API.auth, destino: 'postgres' },
  { origem: IDS_API.perfil, destino: 'postgres' },
  { origem: IDS_API.oportunidades, destino: 'postgres' },
  { origem: IDS_API.oportunidades, destino: IDS_AI_SERVICE.classificacao },
  { origem: IDS_API.pipelineAts, destino: IDS_AI_SERVICE.analiseAts },
  { origem: IDS_API.curriculos, destino: IDS_RABBITMQ.exchangeJobs },
  { origem: IDS_API.jobs, destino: 'postgres' },
  { origem: IDS_API.arquivos, destino: 'armazenamento' },
  { origem: IDS_API.demo, destino: IDS_RABBITMQ.exchangeDemoSinais },
  { origem: IDS_RABBITMQ.exchangeJobs, destino: IDS_RABBITMQ.filaJobs },
  { origem: IDS_RABBITMQ.filaJobs, destino: IDS_RABBITMQ.exchangeJobsDlx },
  { origem: IDS_RABBITMQ.exchangeJobsDlx, destino: IDS_RABBITMQ.filaJobsDlq },
  { origem: IDS_RABBITMQ.exchangeEventos, destino: IDS_RABBITMQ.filaEventosConversa },
  { origem: IDS_RABBITMQ.exchangeEventos, destino: IDS_RABBITMQ.filaEventosWebhook },
  { origem: IDS_RABBITMQ.filaEventosConversa, destino: IDS_WORKER.consumidorConversa },
  { origem: IDS_RABBITMQ.filaEventosWebhook, destino: IDS_WORKER.consumidorWebhook },
  ...TIPOS_JOB.map((tipo) => ({ origem: IDS_RABBITMQ.filaJobs, destino: idExecutor(tipo) })),
  { origem: idExecutor('gerar_curriculo'), destino: IDS_AI_SERVICE.rag },
  { origem: idExecutor('gerar_curriculo'), destino: IDS_AI_SERVICE.analiseAts },
  { origem: idExecutor('gerar_curriculo'), destino: IDS_AI_SERVICE.geracao },
  { origem: idExecutor('gerar_curriculo'), destino: IDS_AI_SERVICE.score },
  { origem: idExecutor('gerar_curriculo'), destino: IDS_DOC_SERVICE.pdf },
  { origem: idExecutor('gerar_curriculo'), destino: IDS_DOC_SERVICE.docx },
  { origem: idExecutor('gerar_curriculo'), destino: 'postgres' },
  { origem: idExecutor('extrair_keywords'), destino: IDS_AI_SERVICE.keywords },
  { origem: idExecutor('empacotar_curriculo'), destino: 'armazenamento' },
  { origem: idExecutor('sincronizar_lembrete'), destino: IDS_LEMBRETE.envio },
  { origem: IDS_WORKER.outbox, destino: 'postgres' },
  { origem: IDS_WORKER.outbox, destino: IDS_RABBITMQ.exchangeEventos },
  { origem: IDS_WORKER.consumidorConversa, destino: 'postgres' },
  { origem: IDS_AI_SERVICE.analiseAts, destino: IDS_AI_SERVICE.geracao },
  { origem: IDS_AI_SERVICE.geracao, destino: IDS_AI_SERVICE.score },
  { origem: IDS_AI_SERVICE.geracao, destino: IDS_AI_SERVICE.verificacao },
  { origem: IDS_AI_SERVICE.verificacao, destino: IDS_AI_SERVICE.juiz },
  { origem: IDS_AI_SERVICE.renderizacao, destino: IDS_DOC_SERVICE.pdf },
  { origem: IDS_AI_SERVICE.copiloto, destino: 'llm' },
  { origem: IDS_AI_SERVICE.classificacao, destino: 'llm' },
  { origem: IDS_AI_SERVICE.analiseAts, destino: 'llm' },
  { origem: IDS_AI_SERVICE.geracao, destino: 'llm' },
  { origem: IDS_AI_SERVICE.juiz, destino: 'llm' },
  { origem: IDS_DOC_SERVICE.pdf, destino: 'armazenamento' },
  { origem: IDS_DOC_SERVICE.docx, destino: 'armazenamento' },
  { origem: IDS_BATCH.reprocessarKeywords, destino: IDS_AI_SERVICE.keywords },
  { origem: IDS_BATCH.reprocessarKeywords, destino: 'postgres' },
  { origem: IDS_BATCH.migrarArquivosS3, destino: 'armazenamento' },
  { origem: IDS_BATCH.migrarArquivosS3, destino: 'postgres' },
  { origem: IDS_LEMBRETE.envio, destino: 'postgres' },
];

function arestasInternas(): ArestaTopologia[] {
  return NOS.filter((no) => !no.central).map((no) => ({ origem: no.aglomerado, destino: no.id }));
}

export const ARESTAS: ArestaTopologia[] = [...arestasInternas(), ...ARESTAS_ENTRE_SERVICOS];

export function chaveAresta(origem: string, destino: string): string {
  return `${origem}->${destino}`;
}

export function aglomeradoDe(id: string): IdAglomerado | undefined {
  const central = id.split(':')[0];
  return AGLOMERADOS.some((aglomerado) => aglomerado.id === central) ? (central as IdAglomerado) : undefined;
}
