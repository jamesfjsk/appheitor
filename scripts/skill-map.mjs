// Copia o mapa de habilidades (src/services/answers/skills.ts) para o servidor (functions/src/skillMap.ts),
// que não enxerga o código do jogo. O teste quiz/achadoRegistro avisa quando as duas listas se separam.
// node scripts/skill-map.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const src = readFileSync('src/services/answers/skills.ts', 'utf8');
const rows = [...src.matchAll(/^ {2}([a-z_]+): S\('([a-z]+)', '([^']+)'/gm)].map(([, code, area, rule]) => `  ${code}: ['${area}', ${JSON.stringify(rule)}],`);
writeFileSync('functions/src/skillMap.ts', `// GERADO por scripts/skill-map.mjs a partir de src/services/answers/skills.ts. Não edite à mão.
// Código da habilidade -> [matéria, nome da regra].
export const SKILL_MAP: Record<string, [string, string]> = {
${rows.join('\n')}
};
`);
console.log(rows.length, 'habilidades');
