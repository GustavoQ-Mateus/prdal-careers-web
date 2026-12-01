export type Forcas = { centro: number; repulsao: number; forcaArestas: number; distanciaArestas: number };

export type ConfiguracaoTela = {
  forcas: Forcas;
  mostrarRotulos: boolean;
  fixarAoSoltar: boolean;
  duracaoAcesoMs: number;
};

export const FORCAS_PADRAO: Forcas = { centro: 0.04, repulsao: 60, forcaArestas: 0.6, distanciaArestas: 30 };

type Controle = { chave: keyof Forcas; rotulo: string; minimo: number; maximo: number; passo: number };

const CONTROLES: Controle[] = [
  { chave: 'centro', rotulo: 'Força de centro', minimo: 0, maximo: 0.3, passo: 0.01 },
  { chave: 'repulsao', rotulo: 'Repulsão', minimo: 0, maximo: 300, passo: 5 },
  { chave: 'forcaArestas', rotulo: 'Força das arestas', minimo: 0, maximo: 1, passo: 0.05 },
  { chave: 'distanciaArestas', rotulo: 'Distância das arestas', minimo: 5, maximo: 150, passo: 1 },
];

type Props = { configuracao: ConfiguracaoTela; aoMudar: (configuracao: ConfiguracaoTela) => void };

export function PainelForcas({ configuracao, aoMudar }: Props) {
  const { forcas } = configuracao;
  return (
    <details className="w-64 rounded-lg border border-slate-800 bg-slate-950/90 text-sm text-slate-200" open>
      <summary className="cursor-pointer select-none px-3 py-2 font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-400">
        Forças e exibição
      </summary>
      <div className="flex flex-col gap-3 px-3 pb-3">
        {CONTROLES.map((controle) => (
          <label key={controle.chave} className="flex flex-col gap-1">
            <span className="flex justify-between text-xs text-slate-400">
              {controle.rotulo}
              <span className="tabular-nums text-slate-200">{forcas[controle.chave]}</span>
            </span>
            <input
              type="range"
              min={controle.minimo}
              max={controle.maximo}
              step={controle.passo}
              value={forcas[controle.chave]}
              onChange={(evento) =>
                aoMudar({ ...configuracao, forcas: { ...forcas, [controle.chave]: Number(evento.target.value) } })
              }
              className="accent-sky-400"
            />
          </label>
        ))}
        <label className="flex flex-col gap-1">
          <span className="flex justify-between text-xs text-slate-400">
            Tempo aceso
            <span className="tabular-nums text-slate-200">{configuracao.duracaoAcesoMs / 1000} s</span>
          </span>
          <input
            type="range"
            min={1000}
            max={30000}
            step={1000}
            value={configuracao.duracaoAcesoMs}
            onChange={(evento) => aoMudar({ ...configuracao, duracaoAcesoMs: Number(evento.target.value) })}
            className="accent-sky-400"
          />
        </label>
        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={configuracao.mostrarRotulos}
            onChange={(evento) => aoMudar({ ...configuracao, mostrarRotulos: evento.target.checked })}
          />
          Mostrar rótulos
        </label>
        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={configuracao.fixarAoSoltar}
            onChange={(evento) => aoMudar({ ...configuracao, fixarAoSoltar: evento.target.checked })}
          />
          Fixar o nó ao soltar
        </label>
        <button
          type="button"
          onClick={() => aoMudar({ ...configuracao, forcas: FORCAS_PADRAO })}
          className="rounded border border-slate-700 px-2 py-1 text-xs hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-400"
        >
          Restaurar forças
        </button>
      </div>
    </details>
  );
}
