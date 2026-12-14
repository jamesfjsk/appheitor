// Estoque do Recado escrito pela fábrica (scripts/recado/fabrica.mts). Um arquivo por lugar e assunto.
// Só entra no jogo o recado com aprovado: true, que é o pai quem dá. Lugar novo: importe o arquivo aqui.
import cozinhaU3 from './cozinha-u3.json';
import cozinhaU5 from './cozinha-u5.json';
import cozinhaU6 from './cozinha-u6.json';
import cozinhaU13 from './cozinha-u13.json';

export interface RecadoGerado {
  id: string;
  lugar: string;
  unit: string;
  level: number;
  tipo: 'bilhete' | 'conversa';
  to: string;
  ask: string;
  voz: string;
  brief: string;
  say: string[];
  ideas: { obj: string; pt: string; keys: string[]; chunk: string; decoys?: string[]; tipo?: 'assunto' | 'livre'; ouvir?: string }[];
  extra: string[];
  aprovado: boolean;
}

export const RECADOS_GERADOS: RecadoGerado[] = [...cozinhaU3, ...cozinhaU5, ...cozinhaU6, ...cozinhaU13] as RecadoGerado[];
