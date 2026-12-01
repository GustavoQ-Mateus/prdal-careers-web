import { useCallback, useEffect, useRef, useState } from 'react';
import {
  agendaRepeticao,
  aplicarEstadoSistema,
  aplicarSinal,
  correlacaoMaisRecente,
  estadoInicial,
  iluminar,
  podar,
  type EstadoTela,
} from './estado-tela.ts';
import type { Conexao, FonteSinais, Sinal } from './sinais.ts';

const INTERVALO_PAINEIS_MS = 300;
const FATOR_CAMERA_LENTA = 3;
const INTERVALO_MINIMO_REPETICAO_MS = 450;

export function useGrafoVivo(fonte: FonteSinais, duracaoMs: number, aoSinalVisual: (sinal: Sinal) => void) {
  const estadoRef = useRef<EstadoTela>(estadoInicial());
  const pausadoRef = useRef(false);
  const visualRef = useRef(aoSinalVisual);
  const repeticaoRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [conexao, setConexao] = useState<Conexao>('conectando');
  const [pausado, setPausado] = useState(false);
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
    estadoRef.current = { ...estadoInicial(), sistema: estadoRef.current.sistema };
    setInstantaneo(estadoRef.current);
  }, []);

  const repetirLento = useCallback((correlacaoId: string | null) => {
    const alvo = correlacaoId ?? correlacaoMaisRecente(estadoRef.current.trilha);
    if (!alvo) return;
    repeticaoRef.current.forEach(clearTimeout);
    const agenda = agendaRepeticao(estadoRef.current.trilha, alvo, FATOR_CAMERA_LENTA, INTERVALO_MINIMO_REPETICAO_MS);
    repeticaoRef.current = agenda.map(({ atrasoMs, sinal }) =>
      setTimeout(() => {
        estadoRef.current = iluminar(estadoRef.current, sinal, performance.now());
        visualRef.current(sinal);
      }, atrasoMs),
    );
  }, []);

  return { estadoRef, instantaneo, conexao, pausado, alternarPausa, limpar, repetirLento };
}
