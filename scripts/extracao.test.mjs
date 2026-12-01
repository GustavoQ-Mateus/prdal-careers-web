import assert from 'node:assert/strict';
import test from 'node:test';
import { extracaoEmAndamento, textoExtracao, vagaProntaParaGerar } from '../src/lib/extracao.ts';

test('indicador acompanha o estado da leitura da vaga em texto humano', () => {
  assert.equal(textoExtracao({ keywordsStatus: 'PENDENTE', keywordsExtracao: 'PENDENTE' }), 'Lendo a vaga para encontrar as palavras-chave');
  assert.equal(textoExtracao({ keywordsStatus: 'PENDENTE', keywordsExtracao: 'EXTRAINDO' }), 'Lendo a vaga para encontrar as palavras-chave');
  assert.equal(textoExtracao({ keywordsStatus: 'VALIDAS', keywordsExtracao: 'PRONTAS' }), null);
  assert.equal(textoExtracao({ keywordsStatus: 'PENDENTE' }), 'As palavras-chave da vaga ainda não estão prontas');
});

test('falha na leitura da vaga nunca mostra o erro do servidor', () => {
  const texto = textoExtracao({ keywordsStatus: 'PENDENTE', keywordsExtracao: 'ERRO', keywordsErro: 'ai-service respondeu 503' });

  assert.equal(texto, 'Não conseguimos ler as palavras-chave da vaga');
});

test('gerar so fica liberado com as palavras-chave prontas', () => {
  assert.equal(vagaProntaParaGerar({ keywordsStatus: 'PENDENTE', keywordsExtracao: 'PENDENTE' }), false);
  assert.equal(vagaProntaParaGerar({ keywordsStatus: 'PENDENTE', keywordsExtracao: 'ERRO' }), false);
  assert.equal(vagaProntaParaGerar({ keywordsStatus: 'VALIDAS', keywordsExtracao: 'PRONTAS' }), true);
});

test('so atualiza sozinho enquanto o job nao terminou', () => {
  assert.equal(extracaoEmAndamento({ keywordsStatus: 'PENDENTE', keywordsExtracao: 'PENDENTE' }), true);
  assert.equal(extracaoEmAndamento({ keywordsStatus: 'PENDENTE', keywordsExtracao: 'EXTRAINDO' }), true);
  assert.equal(extracaoEmAndamento({ keywordsStatus: 'PENDENTE', keywordsExtracao: 'ERRO' }), false);
  assert.equal(extracaoEmAndamento({ keywordsStatus: 'VALIDAS', keywordsExtracao: 'PRONTAS' }), false);
});
