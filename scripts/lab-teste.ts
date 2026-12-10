// Painel Teste, parte do Laboratório: no desenvolvimento, os serviços do Laboratório passam por src/dev/,
// que escolhe entre o banco de verdade e o de mentira. Não roda no build: o site publicado não leva nada disto.
import path from 'node:path';
import type { Plugin } from 'vite';

/** Quem importa, o que importa, e o que recebe no lugar. */
const SWAP: Array<[RegExp, RegExp, string]> = [
  [/\/src\/services\/(casesService|careerService|assignmentsService)\.ts$/, /^firebase\/firestore$/, 'firestore.ts'],
  [/\/src\/services\/(casesService|assignmentsService)\.ts$/, /^firebase\/storage$/, 'storage.ts'],
  [/\/src\/services\/assignmentsService\.ts$/, /\/villageService$/, 'quiet.ts'],
  [/\/src\/services\/careerService\.ts$/, /\/statsBump$/, 'quiet.ts'],
  [/\/src\/components\/hero\/lab\/useInspector\.ts$/, /\/VillageContext$/, 'village.ts'],
];

export function labTeste(root: string): Plugin {
  return {
    name: 'lab-teste',
    apply: 'serve',
    enforce: 'pre',
    resolveId(source, importer) {
      const from = importer?.replace(/\\/g, '/').split('?')[0] ?? '';
      const hit = SWAP.find(([who, what]) => who.test(from) && what.test(source));
      return hit ? path.posix.join(root.replace(/\\/g, '/'), 'src/dev', hit[2]) : null;
    },
  };
}
