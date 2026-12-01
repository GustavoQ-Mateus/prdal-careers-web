import { Color, Group, Mesh, MeshBasicMaterial, SphereGeometry, Sprite, SpriteMaterial, Texture, CanvasTexture } from 'three';
import { brilho, type EstadoTela } from './estado-tela.ts';
import { COR_ERRO, COR_NO_BORDA, COR_ROTULO, CORES_ESTADO, CORES_SINAL } from './cores.ts';
import { imagemIcone } from './icones.ts';
import { raioDoNo, type NoGrafo } from './desenho-2d.ts';

type Objeto3D = { esfera: MeshBasicMaterial; icone: SpriteMaterial; spriteIcone: Sprite; grupo: Group; rotulo: Sprite };

const objetos = new Map<string, Objeto3D>();
const ESCALA_ICONE = 1.3;

function texturaDaImagem(imagem: HTMLImageElement): Texture {
  const textura = new Texture(imagem);
  if (imagem.complete) textura.needsUpdate = true;
  else imagem.addEventListener('load', () => (textura.needsUpdate = true), { once: true });
  return textura;
}

function spriteDeTexto(texto: string): Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 48;
  const contexto = canvas.getContext('2d');
  if (contexto) {
    contexto.font = '28px "Inter Variable", sans-serif';
    contexto.textAlign = 'center';
    contexto.fillStyle = COR_ROTULO;
    contexto.fillText(texto, 128, 34);
  }
  const sprite = new Sprite(new SpriteMaterial({ map: new CanvasTexture(canvas), transparent: true, depthWrite: false }));
  sprite.scale.set(24, 4.5, 1);
  return sprite;
}

export function criarObjetoNo(no: NoGrafo, estado: EstadoTela): Group {
  const raio = raioDoNo(no, estado);
  const esfera = new MeshBasicMaterial({ color: COR_NO_BORDA, transparent: true, opacity: 0.85 });
  const grupo = new Group();
  grupo.add(new Mesh(new SphereGeometry(raio, 20, 20), esfera));
  const icone = new SpriteMaterial({ map: texturaDaImagem(imagemIcone(no.icone, '#ffffff')), transparent: true, depthTest: false });
  const spriteIcone = new Sprite(icone);
  spriteIcone.scale.set(raio * ESCALA_ICONE, raio * ESCALA_ICONE, 1);
  grupo.add(spriteIcone);
  const rotulo = spriteDeTexto(no.rotulo);
  rotulo.position.set(0, -raio - 4, 0);
  rotulo.visible = no.central;
  grupo.add(rotulo);
  objetos.set(no.id, { esfera, icone, spriteIcone, grupo, rotulo });
  return grupo;
}

export function atualizarObjetos3D(
  nos: NoGrafo[],
  estado: EstadoTela,
  agora: number,
  duracaoMs: number,
  movimentoReduzido: boolean,
  mostrarRotulos: boolean,
  opacidade: (no: NoGrafo) => number,
) {
  for (const no of nos) {
    const objeto = objetos.get(no.id);
    if (!objeto) continue;
    const aceso = estado.acesos[no.id];
    const intensidade = aceso ? brilho(aceso.em, agora, duracaoMs) : 0;
    const estadoServico = no.central ? estado.sistema.servicos[no.id] : undefined;
    const dlqCheia = no.fila === 'prdal.jobs.dlq' && (estado.sistema.filas[no.fila]?.mensagens ?? 0) > 0;
    const base = dlqCheia ? COR_ERRO : estadoServico ? CORES_ESTADO[estadoServico] : COR_NO_BORDA;
    const cor = new Color(base);
    if (aceso && intensidade > 0) cor.lerp(new Color(CORES_SINAL[aceso.cor]), intensidade);
    objeto.esfera.color = cor;
    const alfa = opacidade(no);
    objeto.esfera.opacity = (0.35 + 0.6 * Math.max(intensidade, 0.4)) * alfa;
    objeto.icone.opacity = (0.55 + 0.45 * intensidade) * alfa;
    objeto.rotulo.visible = mostrarRotulos && no.central;
    const animar = intensidade > 0 && !movimentoReduzido ? no.animacao : undefined;
    objeto.icone.rotation = animar === 'girar' ? (agora / 500) % (2 * Math.PI) : 0;
    const pulso = animar === 'pulsar' ? 1 + 0.18 * Math.sin(agora / 140) : 1;
    const escala = 1 + 0.35 * intensidade;
    objeto.grupo.scale.set(escala * pulso, escala * pulso, escala * pulso);
  }
}

export function limparObjetos3D() {
  objetos.clear();
}
