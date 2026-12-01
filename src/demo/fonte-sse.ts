import { lerEstado, lerSinal, type FonteSinais, type OuvintesSinais } from './sinais.ts';

export class FonteSinaisSse implements FonteSinais {
  constructor(private readonly urlBase: string) {}

  iniciar({ aoSinal, aoEstado, aoConexao }: OuvintesSinais): () => void {
    const fonte = new EventSource(`${this.urlBase}/demo/sinais`, { withCredentials: true });
    aoConexao('conectando');
    fonte.onopen = () => aoConexao('conectada');
    fonte.onerror = () => aoConexao(fonte.readyState === EventSource.CLOSED ? 'caiu' : 'conectando');
    fonte.addEventListener('sinal', (evento) => {
      const sinal = lerSinal((evento as MessageEvent<string>).data);
      if (sinal) aoSinal(sinal);
    });
    fonte.addEventListener('estado', (evento) => {
      const estado = lerEstado((evento as MessageEvent<string>).data);
      if (estado) aoEstado(estado);
    });
    return () => fonte.close();
  }
}
