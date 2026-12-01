import { brilho, type EstadoTela, type JobNaTela } from './estado-tela.ts';
import {
  COR_ERRO,
  COR_ICONE_ACESO,
  COR_ICONE_APAGADO,
  COR_NO,
  COR_NO_BORDA,
  COR_ROTULO,
  CORES_ESTADO,
  CORES_SINAL,
  comAlfa,
} from './cores.ts';
import { iconePronto, imagemIcone } from './icones.ts';
import type { NoTopologia } from './topologia.ts';

export type NoGrafo = NoTopologia & { x?: number; y?: number; z?: number; fx?: number; fy?: number };

export type ContextoDesenho = {
  estado: EstadoTela;
  agora: number;
  duracaoMs: number;
  movimentoReduzido: boolean;
  mostrarRotulos: boolean;
  opacidade: (no: NoGrafo) => number;
};

export const RAIO_CENTRAL = 9;
export const RAIO_SUB = 5;
const RAIO_FILA_MAXIMO_EXTRA = 9;
const FATOR_FILA = 1.6;
const ESCALA_ROTULO_SUB = 1.4;
const NOME_DLQ = 'prdal.jobs.dlq';

export function raioDoNo(no: NoTopologia, estado: EstadoTela): number {
  if (no.central) return RAIO_CENTRAL;
  if (!no.fila) return RAIO_SUB;
  const mensagens = estado.sistema.filas[no.fila]?.mensagens ?? 0;
  return RAIO_SUB + Math.min(RAIO_FILA_MAXIMO_EXTRA, Math.sqrt(mensagens) * FATOR_FILA);
}

export function corBaseDoNo(no: NoTopologia, estado: EstadoTela): string {
  if (no.fila === NOME_DLQ && (estado.sistema.filas[NOME_DLQ]?.mensagens ?? 0) > 0) return COR_ERRO;
  return COR_NO;
}

export function desenharNo(no: NoGrafo, contexto: CanvasRenderingContext2D, escala: number, desenho: ContextoDesenho) {
  const { estado, agora, duracaoMs, movimentoReduzido } = desenho;
  const x = no.x ?? 0;
  const y = no.y ?? 0;
  const raio = raioDoNo(no, estado);
  const aceso = estado.acesos[no.id];
  const intensidade = aceso ? brilho(aceso.em, agora, duracaoMs) : 0;
  const estadoServico = no.central ? estado.sistema.servicos[no.id] : undefined;
  const fora = estadoServico === 'fora' || estadoServico === 'adormecido';

  contexto.save();
  contexto.globalAlpha = desenho.opacidade(no) * (fora && intensidade === 0 ? 0.45 : 1);

  if (intensidade > 0 && aceso) {
    const cor = CORES_SINAL[aceso.cor];
    contexto.shadowColor = cor;
    contexto.shadowBlur = 24 * intensidade;
    contexto.beginPath();
    contexto.arc(x, y, raio + 3 * intensidade, 0, 2 * Math.PI);
    contexto.fillStyle = comAlfa(cor, 0.35 * intensidade);
    contexto.fill();
    contexto.shadowBlur = 0;
  }

  contexto.beginPath();
  contexto.arc(x, y, raio, 0, 2 * Math.PI);
  contexto.fillStyle = corBaseDoNo(no, estado);
  contexto.fill();
  contexto.lineWidth = (no.central ? 1.6 : 1) / Math.max(1, escala * 0.6);
  contexto.strokeStyle = intensidade > 0 && aceso ? comAlfa(CORES_SINAL[aceso.cor], 0.4 + 0.6 * intensidade) : COR_NO_BORDA;
  contexto.stroke();

  desenharIcone(no, contexto, x, y, raio, intensidade, agora, movimentoReduzido);
  if (estadoServico) desenharSeloEstado(contexto, x, y, raio, estadoServico, agora, movimentoReduzido);
  desenharEtapaAts(no, contexto, x, y, raio, estado);
  if (no.id === 'llm' && estado.tokensAtuais > 0 && agora - estado.tokensEm < duracaoMs) {
    desenharTexto(contexto, `${estado.tokensAtuais} tokens`, x, y - raio - 4, 4, CORES_SINAL.llm);
  }
  if (no.fila) desenharProfundidade(no, contexto, x, y, raio, estado);
  if (desenho.mostrarRotulos && (no.central || escala > ESCALA_ROTULO_SUB)) {
    desenharTexto(contexto, no.rotulo, x, y + raio + (no.central ? 7 : 5), no.central ? 4.2 : 3, COR_ROTULO);
  }
  contexto.restore();
}

export function pintarAreaDoNo(no: NoGrafo, cor: string, contexto: CanvasRenderingContext2D, estado: EstadoTela) {
  contexto.beginPath();
  contexto.arc(no.x ?? 0, no.y ?? 0, raioDoNo(no, estado) + 2, 0, 2 * Math.PI);
  contexto.fillStyle = cor;
  contexto.fill();
}

export function desenharCadeado(contexto: CanvasRenderingContext2D, x: number, y: number) {
  contexto.save();
  contexto.beginPath();
  contexto.arc(x, y, 5, 0, 2 * Math.PI);
  contexto.fillStyle = '#1f0a0a';
  contexto.fill();
  contexto.strokeStyle = COR_ERRO;
  contexto.lineWidth = 0.8;
  contexto.stroke();
  desenharImagem(contexto, 'Lock', COR_ERRO, x, y, 6);
  contexto.restore();
}

export function desenharJobs(
  contexto: CanvasRenderingContext2D,
  jobs: JobNaTela[],
  posicao: (id: string) => { x: number; y: number } | null,
  agora: number,
  movimentoReduzido: boolean,
) {
  const porExecutor = new Map<string, JobNaTela[]>();
  for (const item of jobs) porExecutor.set(item.executor, [...(porExecutor.get(item.executor) ?? []), item]);
  for (const [executor, lista] of porExecutor) {
    const centro = posicao(executor);
    if (!centro) continue;
    lista.forEach((item, indice) => desenharJob(contexto, item, centro.x + 11, centro.y - 6 + indice * 9, agora, movimentoReduzido));
  }
}

export function desenharParticulaLivre(contexto: CanvasRenderingContext2D, x: number, y: number, cor: string) {
  contexto.beginPath();
  contexto.arc(x, y, 1.8, 0, 2 * Math.PI);
  contexto.fillStyle = cor;
  contexto.shadowColor = cor;
  contexto.shadowBlur = 6;
  contexto.fill();
  contexto.shadowBlur = 0;
}

function desenharJob(
  contexto: CanvasRenderingContext2D,
  { job }: JobNaTela,
  x: number,
  y: number,
  agora: number,
  movimentoReduzido: boolean,
) {
  const visual = {
    na_fila: { icone: 'Clock', cor: '#f59e0b' },
    executando: { icone: 'Cog', cor: '#38bdf8' },
    concluido: { icone: 'CircleCheck', cor: '#22c55e' },
    falhou: { icone: 'CircleAlert', cor: COR_ERRO },
  }[job.estado];
  contexto.save();
  contexto.beginPath();
  contexto.arc(x, y, 3.6, 0, 2 * Math.PI);
  contexto.fillStyle = '#0f172a';
  contexto.fill();
  contexto.strokeStyle = visual.cor;
  contexto.lineWidth = 0.6;
  contexto.stroke();
  const giro = job.estado === 'executando' && !movimentoReduzido ? (agora / 400) % (2 * Math.PI) : 0;
  desenharImagem(contexto, visual.icone, visual.cor, x, y, 4.4, giro);
  if (job.totalEtapas && job.etapa) {
    const largura = 14;
    contexto.fillStyle = '#1e293b';
    contexto.fillRect(x + 5, y - 0.8, largura, 1.6);
    contexto.fillStyle = visual.cor;
    contexto.fillRect(x + 5, y - 0.8, (largura * job.etapa) / job.totalEtapas, 1.6);
    desenharTexto(contexto, `${job.etapa}/${job.totalEtapas}`, x + 5 + largura / 2, y + 1.6, 2.4, COR_ROTULO);
  }
  contexto.restore();
}

function desenharIcone(
  no: NoTopologia,
  contexto: CanvasRenderingContext2D,
  x: number,
  y: number,
  raio: number,
  intensidade: number,
  agora: number,
  movimentoReduzido: boolean,
) {
  const animar = intensidade > 0 && !movimentoReduzido && no.animacao;
  let giro = 0;
  let escala = 1;
  let deslocamento = 0;
  let alfa = 1;
  if (animar === 'girar') giro = (agora / 500) % (2 * Math.PI);
  if (animar === 'pulsar') escala = 1 + 0.18 * Math.sin(agora / 140);
  if (animar === 'mover') deslocamento = raio * 0.18 * Math.sin(agora / 120);
  if (animar === 'piscar') alfa = 0.55 + 0.45 * Math.abs(Math.sin(agora / 160));
  const cor = intensidade > 0 ? COR_ICONE_ACESO : COR_ICONE_APAGADO;
  contexto.save();
  contexto.globalAlpha *= alfa;
  desenharImagem(contexto, no.icone, cor, x + deslocamento, y, raio * 1.15 * escala, giro);
  contexto.restore();
}

function desenharSeloEstado(
  contexto: CanvasRenderingContext2D,
  x: number,
  y: number,
  raio: number,
  estado: keyof typeof CORES_ESTADO,
  agora: number,
  movimentoReduzido: boolean,
) {
  const cor = CORES_ESTADO[estado];
  if (estado === 'subindo') {
    const pulso = movimentoReduzido ? 0.5 : 0.5 + 0.5 * Math.sin(agora / 200);
    contexto.beginPath();
    contexto.arc(x, y, raio + 2 + 2 * pulso, 0, 2 * Math.PI);
    contexto.strokeStyle = comAlfa(cor, 0.3 + 0.5 * pulso);
    contexto.lineWidth = 0.8;
    contexto.stroke();
  }
  const seloX = x + raio * 0.75;
  const seloY = y - raio * 0.75;
  contexto.beginPath();
  contexto.arc(seloX, seloY, 2.8, 0, 2 * Math.PI);
  contexto.fillStyle = '#0b0f14';
  contexto.fill();
  const icone = { subindo: 'LoaderCircle', pronto: 'CircleCheck', degradado: 'CircleAlert', fora: 'Power', adormecido: 'Moon' }[estado];
  const giro = estado === 'subindo' && !movimentoReduzido ? (agora / 180) % (2 * Math.PI) : 0;
  desenharImagem(contexto, icone, cor, seloX, seloY, 4.4, giro);
}

function desenharEtapaAts(no: NoTopologia, contexto: CanvasRenderingContext2D, x: number, y: number, raio: number, estado: EstadoTela) {
  const etapa = estado.etapasAts[no.id];
  if (!etapa) return;
  const seloX = x - raio * 0.9;
  const seloY = y - raio * 0.9;
  contexto.beginPath();
  contexto.arc(seloX, seloY, 2.6, 0, 2 * Math.PI);
  contexto.fillStyle = CORES_SINAL.llm;
  contexto.fill();
  desenharTexto(contexto, String(etapa.ordem), seloX, seloY - 1.4, 3, '#0b0f14');
}

function desenharProfundidade(no: NoTopologia, contexto: CanvasRenderingContext2D, x: number, y: number, raio: number, estado: EstadoTela) {
  const mensagens = no.fila ? estado.sistema.filas[no.fila]?.mensagens ?? 0 : 0;
  if (mensagens <= 0) return;
  desenharTexto(contexto, String(mensagens), x + raio + 3, y - 1.5, 3, no.fila === NOME_DLQ ? COR_ERRO : '#f59e0b');
}

function desenharImagem(contexto: CanvasRenderingContext2D, nome: string, cor: string, x: number, y: number, tamanho: number, giro = 0) {
  const imagem = imagemIcone(nome, cor);
  if (!iconePronto(imagem)) return;
  contexto.save();
  contexto.translate(x, y);
  if (giro) contexto.rotate(giro);
  contexto.drawImage(imagem, -tamanho / 2, -tamanho / 2, tamanho, tamanho);
  contexto.restore();
}

function desenharTexto(contexto: CanvasRenderingContext2D, texto: string, x: number, y: number, tamanho: number, cor: string) {
  contexto.font = `${tamanho}px "Inter Variable", sans-serif`;
  contexto.textAlign = 'center';
  contexto.textBaseline = 'top';
  contexto.fillStyle = cor;
  contexto.fillText(texto, x, y);
}
