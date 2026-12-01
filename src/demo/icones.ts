import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  BellRing,
  BookOpen,
  Bot,
  Brain,
  Briefcase,
  Brush,
  Circle,
  CircleCheck,
  CircleAlert,
  Clock,
  Cog,
  Database,
  Download,
  FileDown,
  FileText,
  FileType,
  FolderSync,
  Gauge,
  Globe,
  HardDrive,
  Hash,
  Inbox,
  KeyRound,
  Layers,
  ListChecks,
  LoaderCircle,
  Lock,
  LogIn,
  Mail,
  MailWarning,
  MessageSquare,
  Moon,
  Paperclip,
  PenLine,
  Power,
  Rabbit,
  Radio,
  RefreshCw,
  Repeat,
  Scale,
  ScanSearch,
  Send,
  Server,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Tags,
  UserRound,
  Webhook,
  Workflow,
  Wrench,
  type LucideIcon,
} from 'lucide-react';

const ICONES: Record<string, LucideIcon> = {
  BellRing,
  BookOpen,
  Bot,
  Brain,
  Briefcase,
  Brush,
  CircleCheck,
  CircleAlert,
  Clock,
  Cog,
  Database,
  Download,
  FileDown,
  FileText,
  FileType,
  FolderSync,
  Gauge,
  Globe,
  HardDrive,
  Hash,
  Inbox,
  KeyRound,
  Layers,
  ListChecks,
  LoaderCircle,
  Lock,
  LogIn,
  Mail,
  MailWarning,
  MessageSquare,
  Moon,
  Paperclip,
  PenLine,
  Power,
  Rabbit,
  Radio,
  RefreshCw,
  Repeat,
  Scale,
  ScanSearch,
  Send,
  Server,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Tags,
  UserRound,
  Webhook,
  Workflow,
  Wrench,
};

const TAMANHO_ICONE = 64;
const cache = new Map<string, HTMLImageElement>();

export function componenteIcone(nome: string): LucideIcon {
  return ICONES[nome] ?? Circle;
}

export function imagemIcone(nome: string, cor: string): HTMLImageElement {
  const chave = `${nome}|${cor}`;
  const existente = cache.get(chave);
  if (existente) return existente;
  const svg = renderToStaticMarkup(
    createElement(componenteIcone(nome), { color: cor, size: TAMANHO_ICONE, strokeWidth: 2 }),
  );
  const imagem = new Image(TAMANHO_ICONE, TAMANHO_ICONE);
  imagem.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  cache.set(chave, imagem);
  return imagem;
}

export function iconePronto(imagem: HTMLImageElement): boolean {
  return imagem.complete && imagem.naturalWidth > 0;
}
