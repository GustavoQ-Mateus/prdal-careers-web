import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  ANDAMENTO_POR_TOOL,
  ROTULOS_CAMPO,
  TEXTO_ERRO_GENERICO,
  TEXTOS_ERRO,
  TEXTOS_ERRO_COPILOTO,
  codigoDoErro,
  rotuloCampo,
  textoAndamento,
  textoDoCodigo,
  textoDoErro,
  textoErroCopiloto,
  textoFalhaPasso,
  trocarAviso,
} from '../src/textos-usuario.ts';
import { ESTADO_META, ROTULO_TOOL, resumirResultado, rotuloTool } from '../src/copiloto/tipos.ts';
import { ROTULO_GERACAO } from '../src/rotulos.ts';
import { ErroRespostaApi } from '../src/sessao.ts';

const PROIBIDOS = [
  [/\b[a-z]+_[a-z_]+\b/, 'nome de código com sublinhado'],
  [/\b[1-5]\d{2}\b/, 'status HTTP'],
  [/\b(ai-service|doc-service|worker|rabbitmq|postgres|backend|endpoint|api)\b/i, 'nome de serviço'],
  [/\b(prdal\.[a-z.]+|fila|dlq|exchange)\b/i, 'fila ou mensageria'],
  [/\b(json|payload|stack|undefined|null|requestid|callid|jobid|job|tool|llm|rag|sse|http)\b/i, 'termo técnico'],
  [/[{}[\]]/, 'estrutura crua'],
  [/[0-9a-f]{8}-[0-9a-f]{4}-/i, 'id'],
  [/\b(error|exception|econnrefused|failed to fetch)\b/i, 'mensagem crua'],
];

const ARQUIVOS_EXCECAO = new Set(['src/demo']);

function avisosCapturados() {
  const avisos = [];
  trocarAviso((mensagem, detalhe) => avisos.push({ mensagem, detalhe }));
  return avisos;
}

function problemas(texto) {
  return PROIBIDOS.filter(([padrao]) => padrao.test(texto)).map(([, motivo]) => motivo);
}

function todosOsTextos() {
  const ferramentas = [...new Set([...Object.keys(ANDAMENTO_POR_TOOL), ...Object.keys(ROTULO_TOOL)])];
  return [
    ...Object.values(TEXTOS_ERRO),
    ...Object.values(TEXTOS_ERRO_COPILOTO),
    ...Object.values(ANDAMENTO_POR_TOOL),
    ...Object.values(ROTULOS_CAMPO),
    ...Object.values(ROTULO_GERACAO),
    ...Object.values(ROTULO_TOOL),
    ...Object.values(ESTADO_META).flatMap(({ rotulo, ajuda }) => [rotulo, ajuda]),
    ...ferramentas.map(textoFalhaPasso),
    ...ferramentas.map(rotuloTool),
    ...['PENDENTE', 'GERANDO', 'ERRO', 'XYZ'].map((status) => resumirResultado('status_geracao', { status })),
    textoFalhaPasso('ferramenta_desconhecida'),
    textoAndamento('ferramenta_desconhecida'),
    rotuloTool('ferramenta_desconhecida'),
    rotuloCampo('campo_desconhecido'),
    textoDoCodigo('codigo_desconhecido'),
    textoErroCopiloto('codigo_desconhecido', 'escopo_desconhecido'),
  ];
}

test('nenhum texto de erro ou andamento mostra nome de tool, id, status HTTP, serviço ou mensagem crua', () => {
  avisosCapturados();

  const encontrados = todosOsTextos().flatMap((texto) => problemas(texto).map((motivo) => `${motivo}: "${texto}"`));

  assert.deepEqual(encontrados, []);
});

test('erro da api vira frase pelo código, nunca pela mensagem do servidor', () => {
  avisosCapturados();
  const erro = new ErroRespostaApi({ erro: { codigo: 'turno_em_andamento', mensagem: 'TurnoEmAndamentoException at x', requestId: 'r1' } }, 409);

  const texto = textoDoErro(erro);

  assert.equal(texto, TEXTOS_ERRO.turno_em_andamento);
  assert.ok(!texto.includes('Exception'));
});

test('erro sem código usa o status, e status desconhecido cai no genérico do grupo', () => {
  avisosCapturados();

  assert.equal(textoDoErro(new ErroRespostaApi(null, 503)), TEXTOS_ERRO.servico_indisponivel);
  assert.equal(textoDoErro(new ErroRespostaApi(null, 599)), TEXTOS_ERRO.erro_interno);
  assert.equal(textoDoErro(new ErroRespostaApi(null, 418)), TEXTOS_ERRO.requisicao_invalida);
});

test('falha de rede e sessão expirada viram frases humanas', () => {
  avisosCapturados();

  assert.equal(codigoDoErro(new TypeError('Failed to fetch')), 'sem_conexao');
  assert.equal(textoDoErro(new Error('sessão expirada')), TEXTOS_ERRO.nao_autenticado);
});

test('código sem tradução cai na mensagem genérica e gera aviso no log', () => {
  const avisos = avisosCapturados();

  const texto = textoDoErro(new ErroRespostaApi({ erro: { codigo: 'algo_novo', mensagem: 'x' } }, 400));

  assert.equal(texto, TEXTO_ERRO_GENERICO);
  assert.equal(avisos.length, 1);
  assert.equal(avisos[0].detalhe.codigo, 'algo_novo');
});

test('erro solto sem código nunca vaza a mensagem e gera aviso', () => {
  const avisos = avisosCapturados();

  const texto = textoDoErro(new Error('TypeError: cannot read properties of undefined'));

  assert.equal(texto, TEXTO_ERRO_GENERICO);
  assert.equal(avisos.length, 1);
});

test('login e cadastro têm frases próprias para credencial e senha curta', () => {
  avisosCapturados();

  assert.equal(textoDoErro(new ErroRespostaApi({ erro: { codigo: 'nao_autenticado' } }, 401), 'login'), 'E-mail ou senha incorretos.');
  assert.match(textoDoErro(new ErroRespostaApi({ erro: { codigo: 'dados_invalidos' } }, 400), 'registro'), /10 caracteres/);
});

test('erro do copiloto usa o código, depois o escopo, e nunca a mensagem', () => {
  avisosCapturados();

  assert.equal(textoErroCopiloto('consentimento_pendente', 'consentimento'), TEXTOS_ERRO.consentimento_pendente);
  assert.equal(textoErroCopiloto(undefined, 'cota'), TEXTOS_ERRO_COPILOTO.cota);
  assert.equal(textoErroCopiloto(undefined, undefined), TEXTOS_ERRO_COPILOTO.interno);
});

function arquivosTsx(pasta) {
  return readdirSync(pasta).flatMap((nome) => {
    const caminho = path.join(pasta, nome);
    if (statSync(caminho).isDirectory()) return arquivosTsx(caminho);
    return caminho.endsWith('.tsx') ? [caminho] : [];
  });
}

const VAZAMENTOS_NA_TELA = [
  [/\{\s*JSON\.stringify\(/, 'JSON na tela'],
  [/as Error\)\.message/, 'mensagem crua de erro'],
  [/\{[^}]*\.erro\s*\?\?/, 'erro cru do servidor'],
  [/\b(RAG|LLM)\b[^'"`]*['"`<]/, 'sigla técnica em texto'],
  [/retorno t[eé]cnico|Detalhe t[eé]cnico/i, 'detalhe técnico na tela'],
  [/void baixarArquivo\(/, 'download sem tratar a falha'],
];

test('as telas não renderizam JSON, mensagem crua nem detalhe técnico', () => {
  const raiz = path.resolve(import.meta.dirname, '..');
  const achados = arquivosTsx(path.join(raiz, 'src'))
    .filter((arquivo) => ![...ARQUIVOS_EXCECAO].some((excecao) => path.relative(raiz, arquivo).replaceAll('\\', '/').startsWith(excecao)))
    .flatMap((arquivo) =>
      readFileSync(arquivo, 'utf8')
        .split('\n')
        .flatMap((linha, indice) =>
          VAZAMENTOS_NA_TELA.filter(([padrao]) => padrao.test(linha)).map(
            ([, motivo]) => `${path.relative(raiz, arquivo)}:${indice + 1} ${motivo}`,
          ),
        ),
    );

  assert.deepEqual(achados, []);
});

test('servico de IA ou de documentos fora vira frase propria em qualquer tela, e a do copiloto fala do campo', () => {
  avisosCapturados();
  const semIa = new ErroRespostaApi({ erro: { codigo: 'ai_service_indisponivel', mensagem: 'x' } }, 503);
  const semDocumentos = new ErroRespostaApi({ erro: { codigo: 'doc_service_indisponivel', mensagem: 'x' } }, 503);

  assert.equal(textoDoErro(semIa), TEXTOS_ERRO.ai_service_indisponivel);
  assert.match(textoDoErro(semDocumentos), /baixar de novo/);
  assert.match(textoErroCopiloto('ai_service_indisponivel', 'interno'), /campo abaixo/);
  assert.match(textoErroCopiloto('turno_em_andamento', 'turno_em_andamento'), /campo abaixo/);
  assert.doesNotMatch(TEXTOS_ERRO.ai_service_indisponivel, /campo/);
});

test('vaga inexistente e vaga sem palavras-chave dizem o que fazer', () => {
  avisosCapturados();
  const semVaga = new ErroRespostaApi({ erro: { codigo: 'oportunidade_nao_encontrada', mensagem: 'x' } }, 404);
  const semPalavras = new ErroRespostaApi({ erro: { codigo: 'palavras_chave_pendentes', mensagem: 'x' } }, 400);

  assert.match(textoDoErro(semVaga), /escolha outra/);
  assert.match(textoDoErro(semPalavras), /Edite a descrição/);
  assert.match(textoErroCopiloto('oportunidade_nao_encontrada', 'interno'), /escolha outra/);
});
