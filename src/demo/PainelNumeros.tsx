import type { Metricas } from './estado-tela.ts';
import { NumeroAnimado } from './NumeroAnimado';

type Props = { metricas: Metricas; movimentoReduzido: boolean };

function Numero({ rotulo, children, alerta = false }: { rotulo: string; children: React.ReactNode; alerta?: boolean }) {
  return (
    <div className="flex flex-col px-3">
      <span className="text-[10px] uppercase tracking-wider text-slate-400">{rotulo}</span>
      <span className={alerta ? 'text-lg font-semibold text-red-400' : 'text-lg font-semibold text-slate-100'}>{children}</span>
    </div>
  );
}

export function PainelNumeros({ metricas, movimentoReduzido }: Props) {
  const latencias = Object.entries(metricas.latenciaMediaPorServico).sort(([a], [b]) => a.localeCompare(b));
  return (
    <div className="flex flex-wrap items-center gap-y-2 divide-x divide-slate-800 rounded-lg border border-slate-800 bg-slate-950/85 py-2">
      <Numero rotulo="req/s">
        <NumeroAnimado valor={metricas.requisicoesPorSegundo} casas={1} movimentoReduzido={movimentoReduzido} />
      </Numero>
      <Numero rotulo="mensagens em trânsito">
        <NumeroAnimado valor={metricas.mensagensEmTransito} movimentoReduzido={movimentoReduzido} />
      </Numero>
      <Numero rotulo="jobs em execução">
        <NumeroAnimado valor={metricas.jobsEmExecucao} movimentoReduzido={movimentoReduzido} />
      </Numero>
      <Numero rotulo="chamadas à LLM">
        <NumeroAnimado valor={metricas.chamadasLlm} movimentoReduzido={movimentoReduzido} />
      </Numero>
      <Numero rotulo="tokens da sessão">
        <NumeroAnimado valor={metricas.tokensSessao} movimentoReduzido={movimentoReduzido} />
      </Numero>
      <Numero rotulo="circuitos abertos" alerta={metricas.circuitosAbertos > 0}>
        <NumeroAnimado valor={metricas.circuitosAbertos} movimentoReduzido={movimentoReduzido} />
      </Numero>
      <div className="flex flex-col px-3">
        <span className="text-[10px] uppercase tracking-wider text-slate-400">latência média</span>
        <span className="flex max-w-md flex-wrap gap-x-3 text-xs text-slate-300">
          {latencias.length === 0 && <span className="text-slate-500">sem chamadas ainda</span>}
          {latencias.map(([servico, media]) => (
            <span key={servico}>
              {servico} <span className="tabular-nums text-slate-100">{media} ms</span>
            </span>
          ))}
        </span>
      </div>
    </div>
  );
}
