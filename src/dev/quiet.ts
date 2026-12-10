// Com o teste do Laboratório ligado, avisos e números da Vila ficam quietos: nada sai deste navegador.
import { ackNotice as ack, saveNotice as save } from '../services/villageService';
import { bumpVillage as bump } from '../services/village/statsBump';
import { labOn } from './mode';

const unless = <A extends unknown[], R>(f: (...a: A) => Promise<R>) => async (...a: A): Promise<R | undefined> => (labOn() ? undefined : f(...a));
export const ackNotice = unless(ack), saveNotice = unless(save), bumpVillage = unless(bump);
