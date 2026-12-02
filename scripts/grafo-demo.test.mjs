import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ACESO_ATE_APAGAR,
  agendaRepeticao,
  apagarAcesosFixos,
  iluminar,
  aplicarEstadoSistema,
  aplicarSinal,
  brilho,
  calcularMetricas,
  caminhoDaCorrelacao,
  estadoInicial,
  filtrarTrilha,
  podar,
} from '../src/demo/estado-tela.ts';
import { lerEstado, lerSinal, sinalComErro } from '../src/demo/sinais.ts';
import { ORDEM_CENARIOS, montarCenario } from '../src/demo/simulador.ts';
import { AGLOMERADOS, ARESTAS, IDS, NOS } from '../src/demo/topologia.ts';
import { ehRotaDemoGrafo } from '../src/rotas.ts';

function sinal(parcial) {
  return {
    id: `s-${Math.random()}`,
    ocorridoEm: '2026-12-01T20:00:00.000Z',
    correlacaoId: 'c1',
    origem: 'web:login',
    destino: 'api:/auth',
    tipo: 'http',
    ...parcial,
  };
}

test('brilho começa cheio, apaga suave e zera no fim do tempo aceso', () => {
  const duracao = 10_000;

  const valores = [0, 2_500, 5_000, 7_500, 10_000].map((agora) => brilho(0, agora, duracao));

  assert.equal(valores[0], 1);
  assert.ok(Math.abs(valores[2] - 0.5) < 1e-9);
  assert.ok(valores[1] > valores[2] && valores[2] > valores[3]);
  assert.equal(valores[4], 0);
});

test('sinal acende origem, destino e aresta com a cor do tipo', () => {
  const estado = aplicarSinal(estadoInicial(), sinal({ tipo: 'mensagem' }), 100);

  assert.deepEqual(estado.acesos['web:login'], { em: 100, cor: 'mensagem' });
  assert.deepEqual(estado.acesos['api:/auth'], { em: 100, cor: 'mensagem' });
  assert.equal(estado.arestasAcesas['web:login->api:/auth'].cor, 'mensagem');
  assert.equal(estado.trilha.length, 1);
});

test('status 500, dlq e circuito aberto acendem em vermelho', () => {
  for (const status of [500, 503, 'erro', 'dlq', 'circuito_aberto']) {
    assert.equal(sinalComErro(sinal({ status })), true, String(status));
  }

  assert.equal(sinalComErro(sinal({ status: 200 })), false);
  assert.equal(aplicarSinal(estadoInicial(), sinal({ status: 'dlq' }), 0).acesos['web:login'].cor, 'erro');
});

test('podar apaga o que passou do tempo aceso e mantém o resto', () => {
  const estado = aplicarSinal(aplicarSinal(estadoInicial(), sinal({}), 0), sinal({ origem: 'api', destino: 'postgres' }), 8_000);

  const podado = podar(estado, 10_500, 10_000);

  assert.equal(podado.acesos['web:login'], undefined);
  assert.ok(podado.acesos.postgres);
});

test('job concluído some depois do tempo aceso, job em execução fica', () => {
  let estado = aplicarSinal(estadoInicial(), sinal({ job: { id: 'j1', tipo: 'gerar_curriculo', estado: 'concluido' } }), 0);
  estado = aplicarSinal(estado, sinal({ job: { id: 'j2', tipo: 'gerar_curriculo', estado: 'executando', etapa: 2, totalEtapas: 5 } }), 0);

  const podado = podar(estado, 11_000, 10_000);

  assert.deepEqual(Object.keys(podado.jobs), ['j2']);
  assert.equal(podado.jobs.j2.executor, 'worker:executor:gerar_curriculo');
});

test('filtro por correlacaoId isola os sinais e o caminho da operação', () => {
  const trilha = [
    sinal({ correlacaoId: 'a', origem: 'web:curriculos', destino: 'api:/curriculos' }),
    sinal({ correlacaoId: 'b', origem: 'web:login', destino: 'api:/auth' }),
    sinal({ correlacaoId: 'a', origem: 'api:/curriculos', destino: 'rabbitmq:exchange:prdal.jobs' }),
  ];

  const filtrada = filtrarTrilha(trilha, 'a');
  const caminho = caminhoDaCorrelacao(trilha, 'a');

  assert.equal(filtrada.length, 2);
  assert.equal(filtrarTrilha(trilha, null).length, 3);
  assert.deepEqual([...caminho.nos].sort(), ['api:/curriculos', 'rabbitmq:exchange:prdal.jobs', 'web:curriculos']);
  assert.ok(caminho.arestas.has('web:curriculos->api:/curriculos'));
  assert.equal(caminho.nos.has('web:login'), false);
});

const TRILHA_REPETICAO = [
  sinal({ id: '4', ocorridoEm: 'sem data' }),
  sinal({ id: '3' }),
  sinal({ id: '2' }),
  sinal({ id: '2' }),
  sinal({ id: '1' }),
];

test('reprodução sem início marcado toca todos os sinais, do mais antigo ao mais recente, um por passo', () => {
  const agenda = agendaRepeticao(TRILHA_REPETICAO, null, 500);

  assert.deepEqual(agenda.map((item) => item.sinal.id), ['1', '2', '3', '4']);
  assert.deepEqual(agenda.map((item) => item.atrasoMs), [0, 500, 1_000, 1_500]);
});

test('reprodução com início marcado começa naquele sinal e segue até o mais recente', () => {
  const agenda = agendaRepeticao(TRILHA_REPETICAO, '3', 500);

  assert.deepEqual(agenda.map((item) => item.sinal.id), ['3', '4']);
});

test('tokens acumulados contam uma chamada à LLM e somam só o incremento na sessão', () => {
  let estado = estadoInicial();

  for (const tokens of [10, 25, 40]) {
    estado = aplicarSinal(estado, sinal({ origem: 'ai-service:copiloto', destino: 'llm', tipo: 'llm', tokens }), 0);
  }

  assert.equal(estado.chamadasLlm, 1);
  assert.equal(estado.tokensSessao, 40);
  assert.equal(estado.tokensAtuais, 40);
});

test('etapas do método ATS são numeradas na ordem em que aparecem', () => {
  let estado = estadoInicial();

  for (const destino of ['ai-service:analise-ats', 'ai-service:geracao', 'ai-service:score']) {
    estado = aplicarSinal(estado, sinal({ origem: 'worker:executor:gerar_curriculo', destino }), 0);
  }

  assert.equal(estado.etapasAts['ai-service:analise-ats'].ordem, 1);
  assert.equal(estado.etapasAts['ai-service:geracao'].ordem, 2);
  assert.equal(estado.etapasAts['ai-service:score'].ordem, 3);
});

test('métricas leem filas, circuitos e jobs do estado', () => {
  let estado = aplicarEstadoSistema(estadoInicial(), {
    servicos: {},
    filas: { 'prdal.jobs': { mensagens: 3, consumidores: 1 }, 'prdal.jobs.dlq': { mensagens: 2, consumidores: 0 } },
    circuitos: { 'api->ai-service': 'aberto', 'api->doc-service': 'fechado' },
  });
  estado = aplicarSinal(estado, sinal({ duracaoMs: 100 }), 0);
  estado = aplicarSinal(estado, sinal({ duracaoMs: 300 }), 0);

  const metricas = calcularMetricas(estado, 1_000);

  assert.equal(metricas.mensagensEmTransito, 5);
  assert.equal(metricas.circuitosAbertos, 1);
  assert.equal(metricas.requisicoesPorSegundo, 0.4);
  assert.equal(metricas.latenciaMediaPorServico.api, 200);
});

test('leitura do SSE aceita o contrato e recusa payload inválido', () => {
  assert.equal(lerSinal('{"id":"1"}'), null);
  assert.equal(lerSinal('não é json'), null);
  assert.equal(lerSinal(JSON.stringify(sinal({ tipo: 'outro' }))), null);
  assert.equal(lerSinal(JSON.stringify(sinal({}))).destino, 'api:/auth');
  assert.deepEqual(lerEstado('{"servicos":{"api":"pronto"}}'), { servicos: { api: 'pronto' }, filas: {}, circuitos: {} });
});

test('topologia tem todos os aglomerados, ids únicos e arestas só entre ids conhecidos', () => {
  assert.equal(new Set(NOS.map((no) => no.id)).size, NOS.length);
  for (const aglomerado of AGLOMERADOS) assert.ok(IDS.has(aglomerado.id), aglomerado.id);
  for (const id of ['api:/auth', 'copiloto:tool:gerar_curriculo', 'rabbitmq:fila:prdal.jobs.dlq', 'worker:outbox', 'batch:reprocessar-keywords']) {
    assert.ok(IDS.has(id), id);
  }
  for (const aresta of ARESTAS) {
    assert.ok(IDS.has(aresta.origem) && IDS.has(aresta.destino), `${aresta.origem}->${aresta.destino}`);
  }
});

test('todos os cenários do simulador usam só ids da topologia', () => {
  for (const nome of ORDEM_CENARIOS) {
    for (const passo of montarCenario(nome, '1')) {
      if (!passo.sinal) continue;
      assert.ok(IDS.has(passo.sinal.origem), `${nome}: ${passo.sinal.origem}`);
      assert.ok(IDS.has(passo.sinal.destino), `${nome}: ${passo.sinal.destino}`);
    }
  }
});

test('a rota do grafo só existe com a flag ligada', () => {
  assert.equal(ehRotaDemoGrafo('/demo/integracoes', '1'), true);
  assert.equal(ehRotaDemoGrafo('/demo/integracoes/', '1'), true);
  assert.equal(ehRotaDemoGrafo('/demo/integracoes', undefined), false);
  assert.equal(ehRotaDemoGrafo('/demo/integracoes', '0'), false);
  assert.equal(ehRotaDemoGrafo('/copiloto', '1'), false);
});

test('aceso da reprodução não esmaece com o tempo e some só ao apagar os fixos', () => {
  const vivo = iluminar(estadoInicial(), sinal({ origem: 'web', destino: 'api' }), 0);
  const reproducao = iluminar(vivo, sinal({ origem: 'api', destino: 'worker' }), ACESO_ATE_APAGAR);

  const depois = podar(reproducao, 1_000_000, 1_000);
  const apagado = apagarAcesosFixos(reproducao);

  assert.equal(brilho(depois.acesos.worker.em, 1_000_000, 1_000), 1);
  assert.deepEqual(Object.keys(apagado.acesos), ['web']);
});
