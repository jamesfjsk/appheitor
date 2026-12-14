import { AMONITE } from './amonite';
import { CATORZEBIS } from './catorzebis';
import { ASTROLABIO } from './astrolabio';
import { CERRADO } from './cerrado';
import { CRUZEIRO } from './cruzeiro';
import { ECLIPSE } from './eclipse';
import { ESCARAVELHO } from './escaravelho';
import { ESPADA } from './espada';
import { ESTACAO } from './estacao';
import { ETNA } from './etna';
import { FAROL } from './farol';
import { FORMIGUEIRO } from './formigueiro';
import { GEODO } from './geodo';
import { HALLEY } from './halley';
import { JUPITER } from './jupiter';
import { LUA } from './lua';
import { MARAJO } from './marajo';
import { MARTE } from './marte';
import { MOSAICO } from './mosaico';
import { NEBULOSA } from './nebulosa';
import { PREGUICA } from './preguica';
import { SATURNO } from './saturno';
import { TREX } from './trex';
import { TROIA } from './troia';
import type { Find, Visit } from './types';
import aprovados from './aprovados.json';

/**
 * A ordem dentro de cada lugar, sem assunto parecido em dias vizinhos. Os lugares se revezam (pickFind, em
 * services/achado/museum.ts): os quatro novos entram logo, sem esperar os 20 primeiros.
 */
const HAND: Find[] = [
  TREX, SATURNO, FORMIGUEIRO, LUA, MARAJO, ETNA, PREGUICA, ESTACAO, CERRADO, NEBULOSA,
  ESCARAVELHO, ECLIPSE, MOSAICO, MARTE, ESPADA, HALLEY, AMONITE, JUPITER, ASTROLABIO, CRUZEIRO,
  FAROL, CATORZEBIS, GEODO, TROIA,
];
/**
 * Da fábrica (scripts/achado/fabrica.mts) entra só o que o pai aprovou (scripts/achado/aprova.mts): achados novos
 * no fim da lista, e visitas novas depois das escritas à mão de cada achado. O estoque nem é importado.
 */
const OK = aprovados as unknown as { visitas: Array<{ find: string; visit: Visit }>; achados: Find[] };
export const FINDS: Find[] = [...HAND, ...OK.achados].map((f) => {
  const mais = OK.visitas.filter((v) => v.find === f.id).map((v) => v.visit);
  return mais.length ? { ...f, visits: [...(f.visits ?? []), ...mais] } : f;
});
export const findById = (id: string | null): Find | null => FINDS.find((f) => f.id === id) ?? null;
