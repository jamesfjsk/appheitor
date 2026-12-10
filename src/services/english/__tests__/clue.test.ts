import assert from 'node:assert/strict';
import { ENGLISH_UNITS, UNIT_ORDER } from '../../../config/englishUnits';
import { barTokens, clueOf, diffOf, isPair } from '../clue';
import { oldBarOf } from '../forgeMolds';

let n = 0;
const ok = (name: string, f: () => void): void => { f(); n++; console.log('  ok  ', name); };
const lit = (unit: string, sentence: string, kind: 'gap' | 'typed' = 'gap'): string => {
  const item = kind === 'gap' ? { kind, sentence, options: ['x', 'y'], answer: 0, rule: '' } : { kind, sentence, prompt: '', accepted: ['x'], rule: '' };
  return clueOf(unit, item).map((i) => barTokens(sentence)[i]!.t).join(' ');
};

ok('toda barra de escolher ou escrever acende pelo menos uma palavra, e nunca o buraco', () => {
  for (const unit of UNIT_ORDER) for (let d = 0; d < 12; d++) {
    const item = oldBarOf(unit, d, 5);
    if (isPair(item) || item.kind === 'scramble') continue;
    const at = clueOf(unit, item);
    assert.ok(at.length > 0, `${unit}: ${item.sentence}`);
    assert.ok(at.every((i) => !barTokens(item.sentence)[i]!.gap), `${unit}: ${item.sentence}`);
  }
});
ok('acende a palavra que decide', () => {
  assert.equal(lit('u1', 'The eggs ___ cold.'), 'The eggs');
  assert.equal(lit('u2', 'It is ___ big egg.'), 'big');
  assert.equal(lit('u3', 'I see three ___.'), 'three');
  assert.equal(lit('u3', 'I have ___ cats.'), 'cats.');
  assert.equal(lit('u4', 'There ___ three books on the table.'), 'three books');
  assert.equal(lit('u5', 'I need ___ my homework.'), 'need');
  assert.equal(lit('u8', "Ana doesn't ___ milk."), "doesn't");
  assert.equal(lit('u9', 'Are there ___ apples?'), '?');
  assert.equal(lit('u9', "I don't have ___ water."), "don't");
  assert.equal(lit('u10', 'I am late ___ the bus is slow.', 'typed'), 'the bus is slow.');
});
ok('a lição de cada assunto tem um pedaço errado e um certo', () => {
  for (const unit of UNIT_ORDER) {
    const { wrong, right } = ENGLISH_UNITS[unit]!;
    const d = diffOf(wrong, right);
    const join = (mid: string): string => [d.head, mid, d.tail].filter(Boolean).join(' ');
    assert.equal(join(d.bad), wrong); assert.equal(join(d.good), right);
    assert.ok(d.bad || d.good);
  }
});
console.log(`${n}/${n} casos passaram`);
