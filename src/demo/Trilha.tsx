import { Pause, Play, Rewind, Square, Trash2 } from 'lucide-react';
import type { Velocidade } from './useGrafoVivo';
import { corDoSinal } from './estado-tela.ts';
import { CORES_SINAL, ROTULOS_TIPO } from './cores.ts';
import type { Sinal } from './sinais.ts';

type Props = {
  sinais: Sinal[];
  correlacaoSelecionada: string | null;
  pausado: boolean;
  aoSelecionar: (correlacaoId: string | null) => void;
  aoPausar: () => void;
  aoLimpar: () => void;
  aoRepetir: () => void;
  aoParar: () => void;
  reproduzindo: boolean;
  velocidade: Velocidade;
  aoMudarVelocidade: (velocidade: Velocidade) => void;
  inicioRepeticao: string | null;
  aoMarcarInicio: (sinalId: string | null) => void;
};

const BOTAO =
  'flex items-center gap-1 rounded border border-slate-700 px-2 py-1 text-xs hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-400';

function hora(iso: string): string {
  const data = new Date(iso);
  return Number.isNaN(data.getTime()) ? '' : data.toLocaleTimeString('pt-BR', { hour12: false });
}

export function Trilha({
  sinais,
  correlacaoSelecionada,
  pausado,
  aoSelecionar,
  aoPausar,
  aoLimpar,
  aoRepetir,
  aoParar,
  reproduzindo,
  velocidade,
  aoMudarVelocidade,
  inicioRepeticao,
  aoMarcarInicio,
}: Props) {
  return (
    <aside className="flex h-full w-80 flex-col rounded-lg border border-neutral-800 bg-[#0a0a0a] text-slate-200" aria-label="Trilha de sinais">
      <div className="flex flex-wrap items-center gap-2 border-b border-neutral-800 p-2">
        <button type="button" className={BOTAO} onClick={aoPausar} aria-pressed={pausado}>
          {pausado ? <Play size={14} aria-hidden /> : <Pause size={14} aria-hidden />}
          {pausado ? 'Retomar' : 'Pausar'}
        </button>
        <button type="button" className={BOTAO} onClick={aoLimpar}>
          <Trash2 size={14} aria-hidden /> Limpar
        </button>
        {reproduzindo ? (
          <button type="button" className={BOTAO} onClick={aoParar}>
            <Square size={14} aria-hidden /> Parar
          </button>
        ) : (
          <button type="button" className={BOTAO} onClick={aoRepetir} disabled={!sinais.length}>
            <Rewind size={14} aria-hidden /> {inicioRepeticao ? 'Reproduzir daqui' : 'Reproduzir'}
          </button>
        )}
        <select
          aria-label="Velocidade da reprodução"
          className="rounded border border-neutral-800 bg-[#0a0a0a] px-1 py-1 text-xs"
          value={velocidade}
          onChange={(evento) => aoMudarVelocidade(evento.target.value as Velocidade)}
        >
          <option value="normal">Normal</option>
          <option value="lenta">Lenta</option>
        </select>
      </div>
      {inicioRepeticao && (
        <div className="flex items-center justify-between border-b border-neutral-800 px-2 py-1 text-xs">
          <span>Reprodução começa no sinal marcado</span>
          <button type="button" className="text-slate-400 underline hover:text-slate-200" onClick={() => aoMarcarInicio(null)}>
            desmarcar
          </button>
        </div>
      )}
      {correlacaoSelecionada && (
        <div className="flex items-center justify-between border-b border-neutral-800 px-2 py-1 text-xs">
          <span className="truncate">
            Operação <code className="text-sky-300">{correlacaoSelecionada}</code>
          </span>
          <button type="button" className="text-slate-400 underline hover:text-slate-200" onClick={() => aoSelecionar(null)}>
            ver todas
          </button>
        </div>
      )}
      <ol className="min-h-0 flex-1 overflow-y-auto text-xs">
        {sinais.length === 0 && <li className="p-3 text-slate-500">Aguardando sinais. Use o sistema em outra aba.</li>}
        {sinais.map((sinal) => {
          const cor = corDoSinal(sinal);
          const marcado = inicioRepeticao === sinal.id;
          return (
            <li
              key={sinal.id}
              className={`border-b border-l-2 border-b-slate-900 px-2 py-1.5 ${marcado ? 'border-l-sky-400 bg-sky-950/60' : 'border-l-transparent'}`}
            >
              <button
                type="button"
                className="flex w-full items-center gap-2 text-left hover:bg-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-400"
                onClick={() => aoMarcarInicio(marcado ? null : sinal.id)}
                aria-pressed={marcado}
                title="Marcar como início da repetição"
              >
                <span className="inline-block h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: CORES_SINAL[cor] }} aria-hidden />
                <span className="w-16 shrink-0 text-slate-400">{ROTULOS_TIPO[cor]}</span>
                <span className="truncate">
                  {sinal.origem} <span className="text-slate-500">→</span> {sinal.destino}
                </span>
              </button>
              <div className="flex items-center gap-2 pl-4 text-slate-400">
                <span className="tabular-nums">{hora(sinal.ocorridoEm)}</span>
                {sinal.rota && <span className="truncate">{sinal.rota}</span>}
                {sinal.status !== undefined && <span className={cor === 'erro' ? 'text-red-400' : ''}>{String(sinal.status)}</span>}
                {sinal.duracaoMs !== undefined && <span className="tabular-nums">{sinal.duracaoMs} ms</span>}
              </div>
              <button
                type="button"
                className="ml-4 truncate text-left text-sky-300/80 hover:text-sky-200 hover:underline"
                onClick={() => aoSelecionar(correlacaoSelecionada === sinal.correlacaoId ? null : sinal.correlacaoId)}
                aria-pressed={correlacaoSelecionada === sinal.correlacaoId}
              >
                {sinal.correlacaoId}
              </button>
            </li>
          );
        })}
      </ol>
    </aside>
  );
}
