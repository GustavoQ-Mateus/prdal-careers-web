import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ForceGraph2D, { type ForceGraphMethods as Metodos2D } from 'react-force-graph-2d';
import ForceGraph3D, { type ForceGraphMethods as Metodos3D } from 'react-force-graph-3d';
import { brilho, calcularMetricas, caminhoDaCorrelacao, filtrarTrilha, DURACAO_ACESO_PADRAO_MS } from './estado-tela.ts';
import { COR_ARESTA, COR_FUNDO, CORES_SINAL, ROTULOS_TIPO, comAlfa } from './cores.ts';
import { corDoSinal } from './estado-tela.ts';
import {
  desenharCadeado,
  desenharJobs,
  desenharNo,
  desenharParticulaLivre,
  pintarAreaDoNo,
  type ContextoDesenho,
  type NoGrafo,
} from './desenho-2d.ts';
import { atualizarObjetos3D, criarObjetoNo, limparObjetos3D } from './desenho-3d.ts';
import { baloesDoNo, mapaVizinhos, montarDadosGrafo, type ArestaGrafo } from './grafo-dados.ts';
import { FORCAS_PADRAO, PainelForcas, type ConfiguracaoTela, type Forcas } from './PainelForcas';
import { PainelNumeros } from './PainelNumeros';
import { Trilha } from './Trilha';
import { PainelAlternavel } from './PainelAlternavel';
import { List, ListTree, SlidersHorizontal } from 'lucide-react';
import { useGrafoVivo, type Velocidade } from './useGrafoVivo';
import { useMovimentoReduzido } from './useMovimentoReduzido';
import type { FonteSinais, Sinal } from './sinais.ts';
import { chaveAresta } from './topologia.ts';

type Modo = '2d' | '3d';
type ParticulaLivre = { origem: string; destino: string; inicio: number; cor: string };

const DUPLO_CLIQUE_MS = 350;
const ZOOM_AO_CENTRALIZAR = 3;
const DURACAO_CAMERA_MS = 700;
const DURACAO_PARTICULA_LIVRE_MS = 700;
const OPACIDADE_APAGADA = 0.12;

function forcaGravidade(intensidade: number) {
  let nos: NoGrafo[] = [];
  const forca = (alfa: number) => {
    for (const no of nos) {
      const atual = no as NoGrafo & { vx?: number; vy?: number; vz?: number };
      atual.vx = (atual.vx ?? 0) - (no.x ?? 0) * intensidade * alfa;
      atual.vy = (atual.vy ?? 0) - (no.y ?? 0) * intensidade * alfa;
      if (atual.vz !== undefined) atual.vz -= (no.z ?? 0) * intensidade * alfa;
    }
  };
  forca.initialize = (lista: NoGrafo[]) => {
    nos = lista;
  };
  return forca;
}

function useTamanhoJanela() {
  const [tamanho, setTamanho] = useState({ largura: window.innerWidth, altura: window.innerHeight });
  useEffect(() => {
    const aoMudar = () => setTamanho({ largura: window.innerWidth, altura: window.innerHeight });
    window.addEventListener('resize', aoMudar);
    return () => window.removeEventListener('resize', aoMudar);
  }, []);
  return tamanho;
}

export function TelaGrafo({ fonte, simulado }: { fonte: FonteSinais; simulado: boolean }) {
  const dados = useMemo(montarDadosGrafo, []);
  const vizinhos = useMemo(mapaVizinhos, []);
  const nosPorId = useMemo(() => new Map(dados.nodes.map((no) => [no.id, no])), [dados]);
  const arestasPorChave = useMemo(() => new Map(dados.links.map((aresta) => [aresta.chave, aresta])), [dados]);
  const { largura, altura } = useTamanhoJanela();
  const movimentoReduzido = useMovimentoReduzido();
  const modo = '2d' as Modo;
  const [configuracao, setConfiguracao] = useState<ConfiguracaoTela>({
    forcas: FORCAS_PADRAO,
    mostrarRotulos: true,
    fixarAoSoltar: false,
    duracaoAcesoMs: DURACAO_ACESO_PADRAO_MS,
  });
  const [correlacao, setCorrelacao] = useState<string | null>(null);
  const grafo2dRef = useRef<Metodos2D<NoGrafo, ArestaGrafo>>();
  const grafo3dRef = useRef<Metodos3D<NoGrafo, ArestaGrafo>>();
  const hoverRef = useRef<string | null>(null);
  const [velocidade, setVelocidade] = useState<Velocidade>('normal');
  const [inicioRepeticao, setInicioRepeticao] = useState<string | null>(null);
  const caminhoRef = useRef<{ nos: Set<string>; arestas: Set<string> } | null>(null);
  const particulasLivresRef = useRef<ParticulaLivre[]>([]);
  const ultimoCliqueRef = useRef<{ id: string | null; em: number }>({ id: null, em: 0 });
  const configuracaoRef = useRef(configuracao);
  const movimentoRef = useRef(movimentoReduzido);
  configuracaoRef.current = configuracao;
  movimentoRef.current = movimentoReduzido;

  const aoSinalVisual = useCallback(
    (sinal: Sinal) => {
      if (movimentoRef.current) return;
      const cor = CORES_SINAL[corDoSinal(sinal)];
      const aresta = arestasPorChave.get(chaveAresta(sinal.origem, sinal.destino));
      const grafo = grafo2dRef.current ?? grafo3dRef.current;
      if (aresta && grafo) {
        aresta.corParticula = cor;
        grafo.emitParticle(aresta);
        return;
      }
      particulasLivresRef.current.push({ origem: sinal.origem, destino: sinal.destino, inicio: performance.now(), cor });
    },
    [arestasPorChave],
  );

  const { estadoRef, instantaneo, conexao, pausado, alternarPausa, limpar, reproduzir, pararReproducao, reproduzindo } = useGrafoVivo(
    fonte,
    configuracao.duracaoAcesoMs,
    aoSinalVisual,
  );

  useEffect(() => {
    caminhoRef.current = correlacao ? caminhoDaCorrelacao(instantaneo.trilha, correlacao) : null;
  }, [correlacao, instantaneo.trilha]);

  const opacidade = useCallback(
    (no: NoGrafo) => {
      const caminho = caminhoRef.current;
      if (caminho) return caminho.nos.has(no.id) ? 1 : OPACIDADE_APAGADA;
      const foco = hoverRef.current;
      if (!foco) return 1;
      return foco === no.id || vizinhos.get(foco)?.has(no.id) ? 1 : OPACIDADE_APAGADA;
    },
    [vizinhos],
  );

  const contextoDesenho = useCallback(
    (): ContextoDesenho => ({
      estado: estadoRef.current,
      agora: performance.now(),
      duracaoMs: configuracaoRef.current.duracaoAcesoMs,
      movimentoReduzido: movimentoRef.current,
      mostrarRotulos: configuracaoRef.current.mostrarRotulos,
      opacidade,
    }),
    [estadoRef, opacidade],
  );

  useEffect(() => aplicarForcas(grafo2dRef.current ?? grafo3dRef.current, configuracao.forcas), [configuracao.forcas, modo]);

  useEffect(() => {
    if (modo !== '3d') return;
    let quadro = 0;
    const passo = () => {
      const contexto = contextoDesenho();
      atualizarObjetos3D(dados.nodes, contexto.estado, contexto.agora, contexto.duracaoMs, contexto.movimentoReduzido, contexto.mostrarRotulos, opacidade);
      quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
    return () => {
      cancelAnimationFrame(quadro);
      limparObjetos3D();
    };
  }, [modo, dados, contextoDesenho, opacidade]);

  const corDaAresta = useCallback(
    (aresta: ArestaGrafo) => {
      const caminho = caminhoRef.current;
      if (caminho) return caminho.arestas.has(aresta.chave) ? '#e2e8f0' : 'rgba(148, 163, 184, 0.04)';
      const acesa = estadoRef.current.arestasAcesas[aresta.chave];
      if (!acesa) return COR_ARESTA;
      const intensidade = brilho(acesa.em, performance.now(), configuracaoRef.current.duracaoAcesoMs);
      return intensidade > 0 ? comAlfa(CORES_SINAL[acesa.cor], 0.2 + 0.7 * intensidade) : COR_ARESTA;
    },
    [estadoRef],
  );

  const aoClicarNo = useCallback((no: NoGrafo) => {
    const agora = performance.now();
    const duplo = ultimoCliqueRef.current.id === no.id && agora - ultimoCliqueRef.current.em < DUPLO_CLIQUE_MS;
    ultimoCliqueRef.current = { id: no.id, em: agora };
    if (!duplo) return;
    if (grafo2dRef.current) {
      grafo2dRef.current.centerAt(no.x, no.y, DURACAO_CAMERA_MS);
      grafo2dRef.current.zoom(ZOOM_AO_CENTRALIZAR, DURACAO_CAMERA_MS);
      return;
    }
    const distancia = 80;
    const { x = 0, y = 0, z = 0 } = no;
    const fator = 1 + distancia / Math.max(1, Math.hypot(x, y, z));
    grafo3dRef.current?.cameraPosition({ x: x * fator, y: y * fator, z: z * fator }, { x, y, z }, DURACAO_CAMERA_MS);
  }, []);

  const aoClicarFundo = useCallback(() => {
    const agora = performance.now();
    const duplo = ultimoCliqueRef.current.id === null && agora - ultimoCliqueRef.current.em < DUPLO_CLIQUE_MS;
    ultimoCliqueRef.current = { id: null, em: agora };
    if (duplo) (grafo2dRef.current ?? grafo3dRef.current)?.zoomToFit(DURACAO_CAMERA_MS, 40);
  }, []);

  const aoSoltarNo = useCallback((no: NoGrafo) => {
    if (configuracaoRef.current.fixarAoSoltar) {
      no.fx = no.x;
      no.fy = no.y;
      return;
    }
    no.fx = undefined;
    no.fy = undefined;
  }, []);

  const aoDesenharQuadro = useCallback(
    (contexto: CanvasRenderingContext2D) => {
      const agora = performance.now();
      const estado = estadoRef.current;
      const posicao = (id: string) => {
        const no = nosPorId.get(id);
        return no?.x === undefined || no.y === undefined ? null : { x: no.x, y: no.y };
      };
      for (const [chave, situacao] of Object.entries(estado.sistema.circuitos)) {
        if (situacao !== 'aberto') continue;
        const [origem, destino] = chave.split('->');
        const de = posicao(origem);
        const para = posicao(destino);
        if (de && para) desenharCadeado(contexto, (de.x + para.x) / 2, (de.y + para.y) / 2);
      }
      desenharJobs(contexto, Object.values(estado.jobs), posicao, agora, movimentoRef.current);
      particulasLivresRef.current = particulasLivresRef.current.filter((particula) => {
        const progresso = (agora - particula.inicio) / DURACAO_PARTICULA_LIVRE_MS;
        const de = posicao(particula.origem);
        const para = posicao(particula.destino);
        if (progresso >= 1 || !de || !para) return false;
        desenharParticulaLivre(contexto, de.x + (para.x - de.x) * progresso, de.y + (para.y - de.y) * progresso, particula.cor);
        return true;
      });
    },
    [estadoRef, nosPorId],
  );

  const metricas = calcularMetricas(instantaneo, performance.now());
  const trilhaVisivel = filtrarTrilha(instantaneo.trilha, correlacao);
  const propriedadesComuns = {
    graphData: dados,
    width: largura,
    height: altura,
    backgroundColor: COR_FUNDO,
    nodeLabel: (no: NoGrafo) => baloesDoNo(no, estadoRef.current.ultimosPorNo[no.id] ?? []),
    linkColor: corDaAresta,
    linkDirectionalParticleColor: (aresta: ArestaGrafo) => aresta.corParticula ?? '#ffffff',
    linkDirectionalParticleSpeed: 0.025,
    onNodeHover: (no: NoGrafo | null) => {
      hoverRef.current = no?.id ?? null;
    },
    onNodeClick: aoClicarNo,
    onBackgroundClick: aoClicarFundo,
    onNodeDragEnd: aoSoltarNo,
  };

  return (
    <div className="fixed inset-0 overflow-hidden text-slate-100" style={{ backgroundColor: COR_FUNDO }}>
      {modo === '2d' ? (
        <ForceGraph2D<NoGrafo, ArestaGrafo>
          ref={grafo2dRef}
          {...propriedadesComuns}
          autoPauseRedraw={false}
          linkWidth={0.8}
          linkDirectionalParticleWidth={2.5}
          nodeCanvasObject={(no, contexto, escala) => desenharNo(no, contexto, escala, contextoDesenho())}
          nodePointerAreaPaint={(no, cor, contexto) => pintarAreaDoNo(no, cor, contexto, estadoRef.current)}
          onRenderFramePost={aoDesenharQuadro}
        />
      ) : (
        <ForceGraph3D<NoGrafo, ArestaGrafo>
          ref={grafo3dRef}
          {...propriedadesComuns}
          linkOpacity={0.35}
          linkDirectionalParticleWidth={1.6}
          nodeThreeObject={(no: NoGrafo) => criarObjetoNo(no, estadoRef.current)}
        />
      )}

      <header className="absolute inset-x-0 top-0 flex items-center gap-4 border-b border-neutral-800 bg-[#0a0a0a] px-4">
        <p className="shrink-0 text-xs text-slate-400">
          {simulado ? 'Sinais simulados' : rotuloConexao(conexao)}
          {pausado && ' · pausado'}
        </p>
        <div className="mx-auto">
          <PainelNumeros metricas={metricas} movimentoReduzido={movimentoReduzido} />
        </div>
      </header>

      {conexao === 'caiu' && !simulado && (
        <div role="alert" className="absolute left-1/2 top-24 -translate-x-1/2 rounded-lg border border-red-900 bg-red-950/90 px-4 py-2 text-sm text-red-200">
          Sem conexão com os sinais. Entre no sistema nesta origem e recarregue a página.
        </div>
      )}

      <div className="absolute left-4 top-32 max-h-[calc(100vh-10rem)]">
        <PainelAlternavel rotulo="forças" icone={SlidersHorizontal}>
          <div className="max-h-[calc(100vh-12rem)] overflow-y-auto">
            <PainelForcas configuracao={configuracao} aoMudar={setConfiguracao} />
          </div>
        </PainelAlternavel>
      </div>

      <div className="absolute bottom-4 right-4 top-32">
        <PainelAlternavel rotulo="trilha" icone={ListTree} lado="direita">
        <Trilha
          sinais={trilhaVisivel}
          correlacaoSelecionada={correlacao}
          pausado={pausado}
          aoSelecionar={setCorrelacao}
          aoPausar={alternarPausa}
          aoLimpar={() => {
            setCorrelacao(null);
            setInicioRepeticao(null);
            limpar();
          }}
          aoRepetir={() => reproduzir(inicioRepeticao, velocidade)}
          aoParar={pararReproducao}
          reproduzindo={reproduzindo}
          velocidade={velocidade}
          aoMudarVelocidade={setVelocidade}
          inicioRepeticao={inicioRepeticao}
          aoMarcarInicio={setInicioRepeticao}
        />
        </PainelAlternavel>
      </div>

      <div className="absolute bottom-4 left-4 flex flex-col-reverse">
      <PainelAlternavel rotulo="legenda" icone={List}>
      <ul className="flex flex-wrap gap-3 rounded-lg border border-neutral-800 bg-[#0a0a0a] px-3 py-2 text-xs" aria-label="Legenda">
        {(Object.keys(CORES_SINAL) as (keyof typeof CORES_SINAL)[]).map((tipo) => (
          <li key={tipo} className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: CORES_SINAL[tipo] }} aria-hidden />
            {ROTULOS_TIPO[tipo]}
          </li>
        ))}
      </ul>
      </PainelAlternavel>
      </div>
    </div>
  );
}

function rotuloConexao(conexao: string): string {
  if (conexao === 'conectada') return 'Conectado aos sinais';
  if (conexao === 'caiu') return 'Sem conexão';
  return 'Conectando aos sinais';
}

type GrafoComForcas = Pick<Metodos2D<NoGrafo, ArestaGrafo>, 'd3Force' | 'd3ReheatSimulation'>;

function aplicarForcas(grafo: GrafoComForcas | Metodos3D<NoGrafo, ArestaGrafo> | undefined, forcas: Forcas) {
  if (!grafo) return;
  grafo.d3Force('charge')?.strength(-forcas.repulsao);
  grafo
    .d3Force('link')
    ?.distance((aresta: ArestaGrafo) => (aresta.interna ? forcas.distanciaArestas : forcas.distanciaArestas * 2.5))
    .strength((aresta: ArestaGrafo) => (aresta.interna ? forcas.forcaArestas : forcas.forcaArestas * 0.25));
  grafo.d3Force('gravidade', forcaGravidade(forcas.centro));
  grafo.d3ReheatSimulation();
}
