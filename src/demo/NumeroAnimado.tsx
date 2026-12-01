import { useEffect, useRef, useState } from 'react';

const DURACAO_TRANSICAO_MS = 450;

export function NumeroAnimado({ valor, casas = 0, movimentoReduzido }: { valor: number; casas?: number; movimentoReduzido: boolean }) {
  const [exibido, setExibido] = useState(valor);
  const anteriorRef = useRef(valor);

  useEffect(() => {
    const inicio = anteriorRef.current;
    anteriorRef.current = valor;
    if (movimentoReduzido || inicio === valor) {
      setExibido(valor);
      return;
    }
    const comeco = performance.now();
    let quadro = 0;
    const passo = (agora: number) => {
      const progresso = Math.min(1, (agora - comeco) / DURACAO_TRANSICAO_MS);
      const suave = 1 - (1 - progresso) ** 3;
      setExibido(inicio + (valor - inicio) * suave);
      if (progresso < 1) quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(quadro);
  }, [valor, movimentoReduzido]);

  return <span className="tabular-nums">{exibido.toFixed(casas)}</span>;
}
