import { useEffect, useRef, useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import {
  baixarArquivo,
  gerarCvOportunidade,
  getContextoStatus,
  getCurriculo,
  getGeracao,
  type ContextoStatus,
  type Curriculo,
  type Keyword,
  type StatusGeracaoCurriculo,
} from './api';
import { Breakdown, ScoreNum } from './components/Score';
import { Markdown } from './components/Markdown';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { destinoErroConta } from './avisosConta';
import { textoDoErro } from './textos-usuario';

const PASSOS = [
  { titulo: 'Analisar', descricao: 'Vaga e contexto' },
  { titulo: 'Gerar', descricao: 'Seu perfil, notas e documentos' },
  { titulo: 'Revisar', descricao: 'Score e exportação' },
] as const;

function passoDeStatus(status: StatusGeracaoCurriculo): number {
  if (status === 'GERANDO') return 1;
  if (status === 'VALIDANDO' || status === 'CONCLUIDA') return 2;
  return 0;
}

type Falha = { titulo: string; detalhe?: string; consentimento?: boolean };

export function GeracaoWizard({
  open,
  onOpenChange,
  oportunidadeId,
  titulo,
  empresa,
  keywords,
  vagaPronta,
  onConcluida,
  onAbrirCurriculo,
  onAbrirConta,
}: {
  open: boolean;
  onOpenChange: (aberto: boolean) => void;
  oportunidadeId: string;
  titulo: string;
  empresa: string;
  keywords: Keyword[];
  vagaPronta: boolean;
  onConcluida: () => void;
  onAbrirCurriculo: (curriculoId: string) => void;
  onAbrirConta: () => void;
}) {
  const [passo, setPasso] = useState(0);
  const [status, setStatus] = useState<StatusGeracaoCurriculo | null>(null);
  const [jobId, setJobId] = useState<string | null>(null);
  const [erro, setErro] = useState<Falha | null>(null);
  const [curriculo, setCurriculo] = useState<Curriculo | null>(null);
  const [contexto, setContexto] = useState<ContextoStatus | null>(null);
  const [contextoFalha, setContextoFalha] = useState<Falha | null>(null);

  useEffect(() => {
    if (!open) return;
    setPasso(0);
    setStatus(null);
    setJobId(null);
    setErro(null);
    setCurriculo(null);
    setContexto(null);
    setContextoFalha(null);
    getContextoStatus()
      .then(setContexto)
      .catch((err) =>
        setContextoFalha({
          titulo: 'Não foi possível recuperar o contexto agora',
          detalhe: textoDoErro(err),
        }),
      );
  }, [open]);

  useEffect(() => {
    if (!jobId) return;
    const timer = setInterval(async () => {
      try {
        const g = await getGeracao(jobId);
        if (g.status !== 'ERRO') {
          setStatus(g.status);
          setPasso(passoDeStatus(g.status));
        }
        if (g.status === 'CONCLUIDA' && g.curriculoId) {
          clearInterval(timer);
          setJobId(null);
          try {
            const cv = await getCurriculo(g.curriculoId);
            setCurriculo(cv);
          } catch (err) {
            setErro({
              titulo: 'Não foi possível abrir o currículo gerado',
              detalhe: textoDoErro(err),
            });
          }
          onConcluida();
        }
        if (g.status === 'ERRO') {
          clearInterval(timer);
          setJobId(null);
          setErro({ titulo: 'A geração falhou', detalhe: 'Tente gerar de novo em instantes.' });
        }
      } catch (err) {
        clearInterval(timer);
        setJobId(null);
        setErro({ titulo: 'A geração falhou', detalhe: textoDoErro(err) });
      }
    }, 1200);
    return () => clearInterval(timer);
  }, [jobId]);

  const gerando = !!jobId;

  async function baixar(url: string, nome: string) {
    setErro(null);
    try {
      await baixarArquivo(url, nome);
    } catch (err) {
      console.error('[geracao] falha ao baixar', err);
      setErro({ titulo: 'Não foi possível baixar o currículo', detalhe: textoDoErro(err) });
    }
  }

  async function iniciar() {
    setErro(null);
    try {
      const { jobId: novo } = await gerarCvOportunidade(oportunidadeId);
      setJobId(novo);
      setStatus('PENDENTE');
      setPasso(0);
    } catch (err) {
      setErro(destinoErroConta(err, 'geracao') === 'consentimento'
        ? { titulo: 'Aceite o envio de dados na sua conta para gerar currículos.', consentimento: true }
        : { titulo: 'A geração falhou', detalhe: textoDoErro(err) });
    }
  }

  const ragIndisponivel =
    !!contextoFalha || contexto?.disponivel === false || (contexto?.documentos ?? 0) === 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl gap-5">
        <DialogHeader>
          <DialogTitle>Geração de currículo ATS</DialogTitle>
          <DialogDescription>
            {titulo} · {empresa}
          </DialogDescription>
        </DialogHeader>

        <ol className="flex items-center gap-2" aria-label="Progresso da geração">
          {PASSOS.map((p, i) => {
            const estado: 'feito' | 'atual' | 'erro' | 'pendente' =
              !!erro && i === passo && !curriculo
                ? 'erro'
                : curriculo || i < passo
                  ? 'feito'
                  : i === passo
                    ? 'atual'
                    : 'pendente';
            const feito = estado === 'feito';
            return (
              <li key={p.titulo} className="flex flex-1 items-center gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className={cn(
                      'flex size-7 shrink-0 items-center justify-center rounded-full border text-[13px] font-semibold tabular-nums',
                      estado === 'erro'
                        ? 'border-score-bad text-score-bad'
                        : feito
                          ? 'border-accent bg-accent text-accent-fg'
                          : estado === 'atual'
                            ? 'border-accent text-accent'
                            : 'border-line-strong text-faint',
                    )}
                  >
                    {feito ? <Check className="size-4" /> : i + 1}
                  </span>
                  <div className="hidden sm:block">
                    <div
                      className={cn(
                        'text-[13px] font-medium',
                        estado === 'atual' || feito ? 'text-ink' : 'text-muted',
                      )}
                    >
                      {p.titulo}
                    </div>
                    <div className="text-[12px] text-faint">{p.descricao}</div>
                  </div>
                </div>
                {i < PASSOS.length - 1 && (
                  <div className={cn('h-px flex-1', feito ? 'bg-accent' : 'bg-line')} />
                )}
              </li>
            );
          })}
        </ol>

        <div className="max-h-[62vh] overflow-y-auto">
          {erro && (
            <div
              className="mb-4 rounded-control border border-score-bad/40 bg-ground px-3 py-2 text-score-bad"
              role="alert"
            >
              <p className="text-[13px] font-medium">{erro.titulo}</p>
              {erro.detalhe && (
                <p className="mt-0.5 break-words text-[12px] text-score-bad/70">{erro.detalhe}</p>
              )}
              {erro.consentimento && <button type="button" className="mt-2 text-[13px] font-medium text-accent hover:underline" onClick={() => { onOpenChange(false); onAbrirConta(); }}>Ir para Conta</button>}
            </div>
          )}

          {!curriculo && passo === 0 && (
            <div className="flex flex-col gap-4">
              <p className="text-[14px] text-ink-2">
                A geração analisa a vaga, recupera o contexto do RAG e combina Perfil e notas para
                produzir a versão tailored e medir o score determinístico.
              </p>

              {keywords.length > 0 && (
                <div className="flex flex-col gap-1.5">
                  <span className="text-label uppercase text-muted">Keywords da vaga</span>
                  <div className="flex flex-wrap gap-1.5">
                    {keywords.slice(0, 16).map((k) => (
                      <Badge key={k.termo} variant="neutral">
                        {k.termo}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <span className="text-label uppercase text-muted">Seus documentos</span>
                {ragIndisponivel ? (
                  <div className="rounded-control border border-score-warn/40 bg-ground px-3 py-2 text-score-warn">
                    <p className="text-[13px]">
                      {contextoFalha?.titulo ??
                        'Você ainda não enviou documentos. A geração segue com o seu perfil e as notas.'}
                    </p>
                    {contextoFalha?.detalhe && (
                      <p className="mt-0.5 break-words text-[12px] text-score-warn/70">
                        {contextoFalha.detalhe}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-[13px] text-muted">
                    {contexto?.documentos} documentos seus disponíveis para a geração.
                  </p>
                )}
              </div>

              <div>
                {!vagaPronta && (
                  <p className="mb-2 text-[13px] text-muted" role="status">
                    Ainda estamos lendo a vaga. A geração fica disponível em alguns instantes.
                  </p>
                )}
                <Button onClick={() => void iniciar()} disabled={gerando || !vagaPronta}>
                  {gerando ? (
                    <>
                      <Loader2 className="animate-spin" /> Analisando
                    </>
                  ) : (
                    'Iniciar geração'
                  )}
                </Button>
              </div>
            </div>
          )}

          {!curriculo && passo === 1 && (
            <div className="flex flex-col items-center gap-3 py-10 text-center" role="status">
              <Loader2 className="size-5 animate-spin text-accent" />
              <p className="text-[14px] text-ink-2">Montando o seu currículo com o seu perfil, notas e documentos...</p>
            </div>
          )}

          {!curriculo && passo === 2 && status === 'VALIDANDO' && (
            <div className="flex flex-col items-center gap-3 py-10 text-center" role="status">
              <Loader2 className="size-5 animate-spin text-accent" />
              <p className="text-[14px] text-ink-2">Validando o score ATS...</p>
            </div>
          )}

          {curriculo && (
            <div className="flex flex-col gap-5">
              <div className="grid gap-5 sm:grid-cols-[220px_minmax(0,1fr)]">
                <div className="flex flex-col gap-4 rounded-card border border-line bg-ground p-4">
                  <div className="flex items-baseline gap-2">
                    <span className="text-[40px] font-bold leading-none">
                      <ScoreNum valor={curriculo.score} />
                    </span>
                    <span className="text-label uppercase text-muted">/ 100</span>
                  </div>
                  <Breakdown breakdown={curriculo.breakdown} />
                </div>
                <div className="rounded-card border border-line bg-ground p-5">
                  <Markdown source={curriculo.markdown} />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {curriculo.downloadDocxUrl ? (
                  <Button
                    variant="secondary"
                    onClick={() => void baixar(curriculo.downloadDocxUrl!, `${curriculo.rotulo}.docx`)}
                  >
                    Baixar .docx
                  </Button>
                ) : (
                  <span className="text-[13px] text-faint">.docx indisponível</span>
                )}
                {curriculo.downloadPdfUrl ? (
                  <Button
                    variant="secondary"
                    onClick={() => void baixar(curriculo.downloadPdfUrl!, `${curriculo.rotulo}.pdf`)}
                  >
                    Baixar .pdf
                  </Button>
                ) : (
                  <span className="text-[13px] text-faint">.pdf indisponível</span>
                )}
                <div className="ml-auto flex gap-2">
                  <Button variant="ghost" onClick={() => void iniciar()} disabled={gerando || !vagaPronta}>
                    Gerar nova versão
                  </Button>
                  <Button onClick={() => onAbrirCurriculo(curriculo.id)}>Abrir currículo</Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
