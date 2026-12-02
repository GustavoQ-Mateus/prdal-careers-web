import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ACESO_ATE_APAGAR,
  agendaRepeticao,
  apagarAcesosFixos,
  aplicarEstadoSistema,
  aplicarSinal,
  estadoInicial,
  iluminar,
  podar,
  type EstadoTela,
} from './estado-tela.ts';
import type { Conexao, FonteSinais, Sinal } from './sinais.ts';

const INTERVALO_PAINEIS_MS = 300;
export const PASSO_REPRODUCAO_MS = { normal: 450, lenta: 1_400 } as const;
export type Velocidade = keyof typeof PASSO_REPRODUCAO_MS;

export function useGrafoVivo(fonte: FonteSinais, duracaoMs: number, aoSinalVisual: (sinal: Sinal) => void) {
  const estadoRef = useRef<EstadoTela>(estadoInicial());
  const pausadoRef = useRef(false);
  const visualRef = useRef(aoSinalVisual);
  const repeticaoRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [conexao, setConexao] = useState<Conexao>('conectando');
  const [pausado, setPausado] = useState(false);
  const [reproduzindo, setReproduzindo] = useState(false);
  const [instantaneo, setInstantaneo] = useState<EstadoTela>(estadoRef.current);
  visualRef.current = aoSinalVisual;

  useEffect(() => {
    const parar = fonte.iniciar({
      aoSinal: (sinal) => {
        if (pausadoRef.current) return;
        estadoRef.current = aplicarSinal(estadoRef.current, sinal, performance.now());
        visualRef.current(sinal);
      },
      aoEstado: (sistema) => {
        estadoRef.current = aplicarEstadoSistema(estadoRef.current, sistema);
      },
      aoConexao: setConexao,
    });
    return parar;
  }, [fonte]);

  useEffect(() => {
    const relogio = setInterval(() => {
      estadoRef.current = podar(estadoRef.current, performance.now(), duracaoMs);
      setInstantaneo(estadoRef.current);
    }, INTERVALO_PAINEIS_MS);
    return () => clearInterval(relogio);
  }, [duracaoMs]);

  useEffect(() => () => repeticaoRef.current.forEach(clearTimeout), []);

  const alternarPausa = useCallback(() => {
    pausadoRef.current = !pausadoRef.current;
    setPausado(pausadoRef.current);
  }, []);

  const limpar = useCallback(() => {
    repeticaoRef.current.forEach(clearTimeout);
    setReproduzindo(false);
    estadoRef.current = { ...estadoInicial(), sistema: estadoRef.current.sistema };
    setInstantaneo(estadoRef.current);
  }, []);

  const pararReproducao = useCallback(() => {
    repeticaoRef.current.forEach(clearTimeout);
    repeticaoRef.current = [];
    estadoRef.current = apagarAcesosFixos(estadoRef.current);
    setReproduzindo(false);
  }, []);

  const reproduzir = useCallback((inicioId: string | null, velocidade: Velocidade) => {
    repeticaoRef.current.forEach(clearTimeout);
    estadoRef.current = apagarAcesosFixos(estadoRef.current);
    const passoMs = PASSO_REPRODUCAO_MS[velocidade];
    const agenda = agendaRepeticao(estadoRef.current.trilha, inicioId, passoMs);
    if (!agenda.length) return;
    setReproduzindo(true);
    repeticaoRef.current = agenda.map(({ atrasoMs, sinal }) =>
      setTimeout(() => {
        estadoRef.current = iluminar(estadoRef.current, sinal, ACESO_ATE_APAGAR);
        visualRef.current(sinal);
      }, atrasoMs),
    );
  }, []);

  return { estadoRef, instantaneo, conexao, pausado, alternarPausa, limpar, reproduzir, pararReproducao, reproduzindo };
}
