import { useState, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

type Props = {
  rotulo: string;
  icone: LucideIcon;
  lado?: 'esquerda' | 'direita';
  children: ReactNode;
};

export function PainelAlternavel({ rotulo, icone: Icone, lado = 'esquerda', children }: Props) {
  const [aberto, setAberto] = useState(false);
  return (
    <div className={`flex h-full flex-col gap-1 ${lado === 'direita' ? 'items-end' : 'items-start'}`}>
      <button
        type="button"
        aria-expanded={aberto}
        aria-label={aberto ? `Esconder ${rotulo}` : `Mostrar ${rotulo}`}
        title={aberto ? `Esconder ${rotulo}` : `Mostrar ${rotulo}`}
        onClick={() => setAberto((valor) => !valor)}
        className={`pointer-events-auto rounded border border-slate-700 bg-[#0a0a0a] p-1.5 text-slate-300 hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-400 ${
          aberto ? 'text-sky-300' : ''
        }`}
      >
        <Icone size={14} aria-hidden />
      </button>
      {aberto && <div className="min-h-0 flex-1">{children}</div>}
    </div>
  );
}
