import { AMONITE } from './amonite';
import { ASTROLABIO } from './astrolabio';
import { CERRADO } from './cerrado';
import { CRUZEIRO } from './cruzeiro';
import { ECLIPSE } from './eclipse';
import { ESCARAVELHO } from './escaravelho';
import { ESPADA } from './espada';
import { ESTACAO } from './estacao';
import { ETNA } from './etna';
import { FORMIGUEIRO } from './formigueiro';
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
import type { Find } from './types';

/** A ordem em que entram: um dia no sítio, o outro no observatório, sem assunto parecido em dias vizinhos. */
export const FINDS: Find[] = [
  TREX, SATURNO, FORMIGUEIRO, LUA, MARAJO, ETNA, PREGUICA, ESTACAO, CERRADO, NEBULOSA,
  ESCARAVELHO, ECLIPSE, MOSAICO, MARTE, ESPADA, HALLEY, AMONITE, JUPITER, ASTROLABIO, CRUZEIRO,
];
export const findById = (id: string | null): Find | null => FINDS.find((f) => f.id === id) ?? null;
