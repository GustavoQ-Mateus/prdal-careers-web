export type ContextoErro = 'geral' | 'login' | 'registro';

export const TEXTO_ERRO_GENERICO = 'Algo não saiu como esperado. Tente de novo em instantes.';
export const TEXTO_SEM_CONEXAO = 'Não conseguimos falar com o PRDAL agora. Confira sua internet e tente de novo.';
export const TEXTO_ANDAMENTO_GENERICO = 'Trabalhando no seu pedido';
export const TEXTO_CAMPO_GENERICO = 'Informação';

export const TEXTOS_ERRO: Record<string, string> = {
  requisicao_invalida: 'Algumas informações não estão certas. Confira e tente de novo.',
  dados_invalidos: 'Algumas informações não estão certas. Confira e tente de novo.',
  nao_autenticado: 'Sua sessão terminou. Entre de novo para continuar.',
  acesso_negado: 'Você não tem acesso a isso. Se achar que é um engano, entre de novo.',
  nao_encontrado: 'Não encontramos o que você procurava. Ele pode ter sido removido.',
  conflito: 'Isso mudou enquanto você trabalhava. Atualize a página e tente de novo.',
  corpo_grande_demais: 'O arquivo ou texto é grande demais. Tente algo menor.',
  limite_de_requisicoes: 'Muitas tentativas seguidas. Aguarde um pouco e tente de novo.',
  erro_interno: TEXTO_ERRO_GENERICO,
  dependencia_falhou: 'Uma parte do PRDAL não respondeu. Tente de novo em instantes.',
  servico_indisponivel: 'O PRDAL está reiniciando. Tente de novo em instantes.',
  tempo_esgotado: 'Isso demorou mais que o normal. Tente de novo.',
  csrf_invalido: 'Sua sessão precisa ser renovada. Atualize a página e tente de novo.',
  origem_recusada: 'Não foi possível concluir por segurança. Atualize a página e tente de novo.',
  consentimento_pendente: 'Para usar o copiloto, aceite o envio de dados na sua conta.',
  senha_incorreta: 'Senha incorreta. Tente novamente.',
  turno_em_andamento: 'Ainda estou terminando a resposta anterior. Tente de novo em instantes.',
  ai_service_indisponivel: 'A análise e a montagem de currículos estão indisponíveis por um momento. Tente de novo em instantes.',
  oportunidade_nao_encontrada: 'Não encontramos essa vaga. Ela pode ter sido arquivada ou removida. Abra a lista de oportunidades e escolha outra.',
  palavras_chave_pendentes: 'Não encontramos palavras-chave nesta vaga. Edite a descrição, colando o texto completo da vaga, e salve para lermos de novo.',
  doc_service_indisponivel: 'Não conseguimos preparar o arquivo agora. Tente baixar de novo em instantes.',
  sem_conexao: TEXTO_SEM_CONEXAO,
};

const TEXTOS_ERRO_LOGIN: Record<string, string> = {
  nao_autenticado: 'E-mail ou senha incorretos.',
  requisicao_invalida: 'E-mail ou senha incorretos.',
  dados_invalidos: 'Confira o e-mail e a senha.',
  conflito: 'Já existe uma conta com esse e-mail. Entre com ela.',
};

const TEXTOS_ERRO_REGISTRO: Record<string, string> = {
  dados_invalidos: 'Confira o e-mail e use uma senha com pelo menos 10 caracteres.',
  requisicao_invalida: 'Confira o e-mail e use uma senha com pelo menos 10 caracteres.',
  conflito: 'Já existe uma conta com esse e-mail. Entre com ela.',
};

const CODIGO_POR_STATUS: Record<number, string> = {
  400: 'requisicao_invalida',
  401: 'nao_autenticado',
  403: 'acesso_negado',
  404: 'nao_encontrado',
  409: 'conflito',
  413: 'corpo_grande_demais',
  429: 'limite_de_requisicoes',
  500: 'erro_interno',
  502: 'dependencia_falhou',
  503: 'servico_indisponivel',
  504: 'tempo_esgotado',
};

export const TEXTOS_ERRO_COPILOTO: Record<string, string> = {
  turno_em_andamento: 'Ainda estou terminando a resposta anterior, já te respondo. Sua mensagem continua no campo abaixo.',
  ai_service_indisponivel: 'O copiloto está se preparando. Sua mensagem continua no campo abaixo, envie de novo em instantes.',
  cota: 'Você usou todo o limite do copiloto por agora. Tente de novo mais tarde.',
  orquestracao: 'A resposta foi interrompida antes de terminar. Tente de novo para continuar.',
  servidor: 'O PRDAL está reiniciando. Tente de novo em instantes.',
  conexao: 'A conexão caiu no meio da resposta. Tente de novo.',
  interno: 'O copiloto não conseguiu responder agora. Tente de novo.',
  'ai-service': 'O copiloto está fora do ar por um momento. Tente de novo em instantes.',
  consentimento: TEXTOS_ERRO.consentimento_pendente,
};

export const ANDAMENTO_POR_TOOL: Record<string, string> = {
  listar_oportunidades: 'Olhando suas oportunidades',
  buscar_oportunidade: 'Abrindo a oportunidade',
  abrir_workspace: 'Abrindo a oportunidade',
  ler_timeline: 'Lendo o histórico da vaga',
  listar_acoes: 'Vendo seus próximos passos',
  ler_perfil: 'Lendo o seu perfil',
  listar_curriculos: 'Olhando seus currículos',
  buscar_curriculo: 'Abrindo o currículo',
  status_geracao: 'Acompanhando o seu currículo',
  listar_banco_vagas: 'Olhando o banco de vagas',
  ler_agenda: 'Olhando sua agenda',
  registrar_oportunidade: 'Salvando a oportunidade',
  ativar_entrada: 'Ativando a vaga',
  ativar_banco_vaga: 'Ativando a vaga',
  analisar_ats: 'Analisando a vaga',
  analisar_vaga: 'Analisando a vaga',
  gerar_curriculo: 'Montando o seu currículo',
  editar_curriculo: 'Ajustando o currículo',
  definir_proximo_passo: 'Definindo o próximo passo',
  concluir_passo: 'Marcando o passo como feito',
  mover_estagio: 'Atualizando a etapa da candidatura',
  registrar_candidatura: 'Registrando a candidatura',
  atualizar_candidatura: 'Atualizando a candidatura',
  registrar_nota: 'Anotando no histórico',
  redigir_mensagem_recrutador: 'Escrevendo a mensagem ao recrutador',
  redigir_respostas_formulario: 'Escrevendo as respostas do formulário',
};

const ACAO_POR_TOOL: Record<string, string> = {
  listar_oportunidades: 'ver suas oportunidades',
  buscar_oportunidade: 'abrir a oportunidade',
  abrir_workspace: 'abrir a oportunidade',
  ler_timeline: 'ler o histórico da vaga',
  listar_acoes: 'ver seus próximos passos',
  ler_perfil: 'ler o seu perfil',
  listar_curriculos: 'ver seus currículos',
  buscar_curriculo: 'abrir o currículo',
  status_geracao: 'acompanhar o seu currículo',
  listar_banco_vagas: 'ver o banco de vagas',
  ler_agenda: 'ver sua agenda',
  registrar_oportunidade: 'salvar a oportunidade',
  ativar_entrada: 'ativar a vaga',
  ativar_banco_vaga: 'ativar a vaga',
  analisar_ats: 'analisar a vaga',
  analisar_vaga: 'analisar a vaga',
  gerar_curriculo: 'montar o seu currículo',
  editar_curriculo: 'ajustar o currículo',
  definir_proximo_passo: 'definir o próximo passo',
  concluir_passo: 'marcar o passo como feito',
  mover_estagio: 'atualizar a etapa da candidatura',
  registrar_candidatura: 'registrar a candidatura',
  atualizar_candidatura: 'atualizar a candidatura',
  registrar_nota: 'anotar no histórico',
  redigir_mensagem_recrutador: 'escrever a mensagem ao recrutador',
  redigir_respostas_formulario: 'escrever as respostas do formulário',
};

export const ROTULOS_CAMPO: Record<string, string> = {
  titulo: 'Título da vaga',
  empresa: 'Empresa',
  descricao: 'Descrição da vaga',
  url: 'Link da vaga',
  link: 'Link da vaga',
  local: 'Local',
  nota: 'Anotação',
  texto: 'Texto',
  mensagem: 'Mensagem',
  destino: 'Para quem',
  titulo_curriculo: 'Nome do currículo',
  rotulo: 'Nome do currículo',
  observacao: 'Observação',
  instrucoes: 'Instruções',
  descricao_acao: 'O que fazer',
  data: 'Data',
  quando: 'Quando',
  estagio: 'Etapa',
  status: 'Situação',
  cargo: 'Cargo',
  recrutador: 'Recrutador',
  canal: 'Canal',
};

export const TEXTO_RESULTADO_PARCIAL = 'Terminei, mas uma parte não ficou completa. Revise o resultado antes de usar.';

type Aviso = (mensagem: string, detalhe: Record<string, unknown>) => void;

let avisar: Aviso = (mensagem, detalhe) => console.warn(`[textos] ${mensagem}`, detalhe);

export function trocarAviso(novo: Aviso): void {
  avisar = novo;
}

export function textoDoCodigo(codigo: string | undefined, contexto: ContextoErro = 'geral'): string {
  if (!codigo) return TEXTO_ERRO_GENERICO;
  const especifico = contexto === 'login' ? TEXTOS_ERRO_LOGIN[codigo] : contexto === 'registro' ? TEXTOS_ERRO_REGISTRO[codigo] : undefined;
  const texto = especifico ?? TEXTOS_ERRO[codigo];
  if (texto) return texto;
  avisar('codigo de erro sem traducao', { codigo });
  return TEXTO_ERRO_GENERICO;
}

export function codigoDoErro(erro: unknown): string | undefined {
  if (!erro || typeof erro !== 'object') return undefined;
  const { codigo, status, name, message } = erro as { codigo?: unknown; status?: unknown; name?: unknown; message?: unknown };
  if (typeof codigo === 'string' && codigo) return codigo;
  if (typeof status === 'number') return CODIGO_POR_STATUS[status] ?? (status >= 500 ? 'erro_interno' : 'requisicao_invalida');
  const texto = typeof message === 'string' ? message.toLowerCase() : '';
  if (name === 'TypeError' && /fetch|network|load failed/.test(texto)) return 'sem_conexao';
  if (texto.includes('sessão expirada')) return 'nao_autenticado';
  return undefined;
}

export function textoDoErro(erro: unknown, contexto: ContextoErro = 'geral'): string {
  const codigo = codigoDoErro(erro);
  if (!codigo) {
    avisar('erro sem codigo', { erro: erro instanceof Error ? erro.message : String(erro) });
    return TEXTO_ERRO_GENERICO;
  }
  return textoDoCodigo(codigo, contexto);
}

export function textoErroCopiloto(codigo: string | undefined, escopo: string | undefined): string {
  if (codigo && TEXTOS_ERRO_COPILOTO[codigo]) return TEXTOS_ERRO_COPILOTO[codigo];
  if (codigo && TEXTOS_ERRO[codigo]) return TEXTOS_ERRO[codigo];
  if (escopo && TEXTOS_ERRO_COPILOTO[escopo]) return TEXTOS_ERRO_COPILOTO[escopo];
  avisar('erro do copiloto sem traducao', { codigo, escopo });
  return TEXTOS_ERRO_COPILOTO.interno;
}

export function textoAndamento(tool: string): string {
  const texto = ANDAMENTO_POR_TOOL[tool];
  if (texto) return texto;
  avisar('passo sem traducao', { tool });
  return TEXTO_ANDAMENTO_GENERICO;
}

export function textoFalhaPasso(tool: string): string {
  const acao = ACAO_POR_TOOL[tool];
  if (!acao) avisar('passo sem traducao', { tool });
  return `Não consegui ${acao ?? 'concluir este passo'}. Tente de novo.`;
}

export function rotuloCampo(campo: string): string {
  const rotulo = ROTULOS_CAMPO[campo];
  if (rotulo) return rotulo;
  avisar('campo sem traducao', { campo });
  return TEXTO_CAMPO_GENERICO;
}
