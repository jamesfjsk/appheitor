import { expect, run, test } from '../../english/__tests__/harness';
import { CHAT_MODELS, claudeSchema, outputCap, parseJsonText, strictSchema } from '../../../../functions/src/aiChat';

const esquema = {
  type: 'object',
  properties: {
    nota: { type: 'integer', minimum: 0, maximum: 10 },
    motivo: { type: 'string', maxLength: 200 },
    dica: { type: 'string' },
    lista: { type: 'array', items: { type: 'object', properties: { a: { type: 'string' } }, required: ['a'] } },
    tipo: { anyOf: [{ type: 'string' }, { type: 'number' }] },
  },
  required: ['nota', 'motivo', 'lista'],
};

test('12/12: OpenAI estrita fecha os objetos e deixa o opcional aceitar null', () => {
  const s = strictSchema(esquema) as { additionalProperties: boolean; required: string[]; properties: Record<string, { type?: unknown; anyOf?: unknown[]; items?: { additionalProperties: boolean } }> };
  expect(s.additionalProperties).toBe(false);
  expect(s.required.join()).toBe('nota,motivo,dica,lista,tipo');
  expect(JSON.stringify(s.properties.nota.type)).toBe('"integer"');
  expect(JSON.stringify(s.properties.dica.type)).toBe('["string","null"]');
  expect(s.properties.tipo.anyOf?.length).toBe(3);
  expect(s.properties.lista.items?.additionalProperties).toBe(false);
  // o original não muda
  expect((esquema as { additionalProperties?: boolean }).additionalProperties).toBe(undefined);
});

test('12/12: Anthropic recebe o schema sem as regras que ela recusa', () => {
  const s = claudeSchema(esquema) as { additionalProperties: boolean; properties: Record<string, Record<string, unknown>> };
  expect(s.additionalProperties).toBe(false);
  expect(s.properties.nota.minimum).toBe(undefined);
  expect(String(s.properties.nota.description).includes('maximum: 10')).toBe(true);
  expect(s.properties.motivo.maxLength).toBe(undefined);
  expect((s.properties.lista.items as { additionalProperties: boolean }).additionalProperties).toBe(false);
});

test('12/12: a resposta em texto só vale se for objeto JSON', () => {
  expect((parseJsonText('```json\n{"a":1}\n```') as { a: number }).a).toBe(1);
  expect((parseJsonText('Aqui está: {"a":2} pronto') as { a: number }).a).toBe(2);
  let erro = 0;
  for (const t of ['[1,2]', '42', 'sem nada']) { try { parseJsonText(t); } catch { erro++; } }
  expect(erro).toBe(3);
});

test('12/12: modelos que pensam ganham folga de saída, os antigos não', () => {
  expect(outputCap('gpt-4o-mini', 800)).toBe(800);
  expect(outputCap('claude-opus-5-5', 800)).toBe(12_800);
  expect(outputCap('gpt-5.6-sol', 30_000)).toBe(32_000);
  expect(CHAT_MODELS['claude-haiku-5-5']).toBe('anthropic');
});

void run();
