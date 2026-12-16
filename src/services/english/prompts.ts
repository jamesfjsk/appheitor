// ========================================
// Arena de Inglês: prompts por tipo de contrato e do juiz do Recado (seção 4)
// Os prompts são em inglês (o modelo escreve conteúdo em inglês com traduções em PT).
// Cada prompt traz o cartão do nível, tema, vocabulário conhecido, nomes a evitar,
// semente e o esquema JSON literal que o validador correspondente espera.
// Módulo puro, roda em Node.
// ========================================

import type { ContractType, ForgeItem, ForgeTarget, LetterGenre, MerchantStep, NoteErrorTag, NoteInfo } from '../../types/english';
import { MERCHANT_CATALOGS, RELATION_EN, type MerchantCatalogs } from '../../config/englishBase';
import { FORGE_TAG_TARGETS, NUMBER_WORDS, cardFor, letterWordRange, levelFor, type EnglishLevel } from '../../config/englishLevels';
import type { Beyond } from '../../config/englishUnits';

export interface BuiltPrompt {
  system: string;
  user: string;
  maxTokens: number;
}

export interface PromptInputBase {
  level: number;
  /** Tema do dia em PT (ou themeRequest da Mesa) */
  theme: string;
  /** Lemas que a criança já viu */
  vocabKnown: string[];
  /** Nomes e remetentes dos últimos 7 dias */
  avoidNames: string[];
  seed: number;
  /** Problemas da validação anterior (retentativa cita o token/regra reprovada) */
  retryProblems?: string[];
}

export interface MerchantPromptInput extends PromptInputBase {
  steps: MerchantStep[];
  /** Frases de reserva (offlineSentences), uma por passo */
  sentences: string[];
  items?: { id: string; stock: number }[];
  catalogs?: MerchantCatalogs;
}

export interface LetterPromptInput extends PromptInputBase {
  genre: LetterGenre;
  /** C1 usa o prompt curto. Sem isto, vale o nível do cartão. */
  letterTier?: 1 | 2 | 3;
  /** Padrão da unidade. O passo 2 preenche, quando o banco estiver aprovado. */
  unitPattern?: string;
}

export interface NotePromptInput extends PromptInputBase {
  /** O assunto do dia: o modelo usa, e o que ele tem acima do cartão fica liberado. */
  unit?: { name: string; lesson: string; beyond?: Beyond[] };
}

export interface ForgePromptInput extends PromptInputBase {
  target: ForgeTarget;
  /** Continuidade com a Carta do dia */
  letterNames: string[];
  letterItems: string[];
  /** Itens errados ontem (2 deles voltam com distratores novos) */
  yesterdayMistakes: ForgeItem[];
}

export type AnyPromptInput = MerchantPromptInput | LetterPromptInput | NotePromptInput | ForgePromptInput;

export interface JudgePromptInput {
  level: number;
  brief: string;
  mustInclude: NoteInfo[];
  model: string;
  /** Molde mostrado na tela (null nos estágios sem molde) */
  template: string | null;
  /** Texto escrito pela criança */
  text: string;
}

export const PROMPT_MAX_TOKENS: Record<ContractType | 'judge' | 'explain', number> = {
  merchant: 400,
  letter: 1500,
  note: 700,
  forge: 1800,
  dilema: 220,
  judge: 700,
  explain: 280,
};

/** Quantos itens de cada tipo a Ferraria pede. Ordem não é mais seis frases para montar. */
export function forgeItemMixFor(level: number, kind: ForgeTarget['kind']): { scramble: number; gap: number; typed: number } {
  const lv = levelFor(level).level;
  if (kind === 'order') {
    if (lv === 1) return { scramble: 2, gap: 4, typed: 0 };
    if (lv === 2) return { scramble: 3, gap: 3, typed: 0 };
    return { scramble: 4, gap: 1, typed: 1 };
  }
  if (lv === 1) return { scramble: 0, gap: 4, typed: 2 };
  if (lv === 2) return { scramble: 0, gap: 3, typed: 3 };
  return { scramble: 0, gap: 2, typed: 4 };
}

/** 0 ou 1 acerto na última Ferraria concluída: hoje não é dia de montar frase. Sem nota, não desce. */
export function forgeStepDown(yesterdayScore: number, yesterdayMax: number): boolean {
  return yesterdayMax > 0 && yesterdayScore <= 1;
}

export interface ForgeScorePlan {
  date: string;
  contracts: Record<string, { type?: string; result?: { score?: number; max?: number } | null } | undefined>;
}

/** A Ferraria concluída mais recente, em qualquer plano anterior a `date`. Aberta não conta. */
export function lastForgeScore(plans: ForgeScorePlan[], date: string): { score: number; max: number } {
  const done = plans
    .filter((p) => p.date < date)
    .sort((a, b) => b.date.localeCompare(a.date));
  for (const plan of done) {
    for (const contract of Object.values(plan.contracts)) {
      if (!contract || contract.type !== 'forge' || !contract.result) continue;
      return {
        score: Number(contract.result.score) || 0,
        max: Number(contract.result.max) || 0,
      };
    }
  }
  return { score: 0, max: 0 };
}

export interface ForgeMistakePlan {
  date: string;
  contracts: Record<string, {
    type?: string;
    content?: unknown;
    result?: { details?: Record<string, unknown> } | null;
  } | undefined>;
}

const isForgeItem = (v: unknown): v is ForgeItem => {
  if (!v || typeof v !== 'object') return false;
  const kind = (v as { kind?: unknown }).kind;
  return kind === 'scramble' || kind === 'gap' || kind === 'typed';
};

/**
 * Erros da Ferraria concluída mais recente, antes de `date`.
 * Só entram tipos que o mix do dia ainda pede. Aberta não conta. No máximo 2.
 */
export function yesterdayMistakes(
  plans: ForgeMistakePlan[],
  date: string,
  mix: { scramble: number; gap: number; typed: number },
): ForgeItem[] {
  const done = plans.filter((p) => p.date < date).sort((a, b) => b.date.localeCompare(a.date));
  for (const plan of done) {
    for (const contract of Object.values(plan.contracts)) {
      if (!contract || contract.type !== 'forge' || !contract.result) continue;
      const content = contract.content as { items?: unknown[] } | undefined;
      const items = content?.items ?? [];
      const details = contract.result.details ?? {};
      const raw = details.wrongItems ?? details.missed ?? details.wrong;
      if (!Array.isArray(raw)) return [];
      const out: ForgeItem[] = [];
      for (const entry of raw) {
        const item = typeof entry === 'number' ? items[entry] : entry;
        if (!isForgeItem(item)) continue;
        if ((mix[item.kind] ?? 0) <= 0) continue;
        out.push(item);
      }
      return out.slice(0, 2);
    }
  }
  return [];
}

/**
 * Alvo do dia. `other` não escolhe: cai no rodízio.
 * 0 ou 1 acerto ontem força um alvo `form` do rodízio do nível.
 */
export function forgeTargetFor(input: {
  targets: ForgeTarget[];
  dayIndex: number;
  tag: NoteErrorTag | null;
  yesterdayScore: number;
  yesterdayMax: number;
}): ForgeTarget {
  const targets = input.targets.length ? input.targets : [{ id: 'to_be', label: 'am / is / are', kind: 'form' as const }];
  const form = targets.filter((t) => t.kind === 'form');
  const formPool = form.length ? form : targets;
  if (forgeStepDown(input.yesterdayScore, input.yesterdayMax)) {
    return formPool[((input.dayIndex % formPool.length) + formPool.length) % formPool.length];
  }
  if (input.tag && input.tag !== 'other') return FORGE_TAG_TARGETS[input.tag];
  return targets[((input.dayIndex % targets.length) + targets.length) % targets.length];
}

/** Teto de palavras de um scramble: 5 no nível 1, 7 no 2, 8 no 3. */
export function scrambleWordCap(level: number): number {
  const lv = levelFor(level).level;
  if (lv === 1) return 5;
  if (lv === 2) return 7;
  return 8;
}

export const LETTER_GENRE_HINTS: Record<LetterGenre, string> = {
  letter: 'a short personal letter from a neighbor of the base (greeting, news, a request, sign-off)',
  scout_report: 'a scout report about a player or a place: name, position or location, strengths, one problem, a price in emeralds',
  dialogue: 'a dialogue between two characters, one turn per line (separate the turns with \\n inside the JSON string); each line starts with the speaker name and a colon',
  notice: 'a notice pinned on the village board: rules, an event or a warning, short lines',
  list: 'a list with a title and numbered or bulleted lines (shopping list, plan for the day, team lineup)',
};

const bullet = (items: string[]): string => items.map((s) => `- ${s}`).join('\n');

/** Palavras de pergunta da Carta por nível; "never" cita as formas proibidas que o modelo mais tenta usar */
const LETTER_QUESTION_WORDS: Record<1 | 2 | 3, { allowed: string; never: string }> = {
  1: { allowed: 'what, where, who, which, how many, is/are, do you', never: 'does, did, was, were, will, can\'t' },
  2: { allowed: 'what, where, who, which, why, how many, is/are, do/does, can', never: 'did, was, were, will, must' },
  3: { allowed: 'what, where, who, which, why, how many, is/are, do/does, can, was/were, must', never: 'did, will, would, should' },
};

function levelCard(lv: EnglishLevel, beyond: Beyond[] = []): string {
  const card = cardFor(lv, beyond);
  return [
    `LEVEL CARD (level ${lv.level} of 3)`,
    'Allowed grammar:',
    bullet(card.promptAllowed),
    'Forbidden (never use, not even in questions or options):',
    bullet(card.promptForbidden),
    `Maximum words per sentence: ${lv.maxWords}. Numbers 1-20 are written as words (two, three).`,
  ].join('\n');
}

function commonSystem(lv: EnglishLevel, role: string, beyond: Beyond[] = []): string {
  return [
    `You write English learning content for a 10-year-old Brazilian beginner who plays a Minecraft-style game about building a base. ${role}`,
    'Learner-facing text is simple English inside the level card. Every translation, hint, rule and explanation is in Brazilian Portuguese (pt-BR).',
    'Reply with ONE JSON object only, no markdown, no comments, exactly the keys of the schema.',
    levelCard(lv, beyond),
  ].join('\n\n');
}

function commonUser(input: PromptInputBase): string {
  const known = input.vocabKnown.length ? input.vocabKnown.join(', ') : '(none yet)';
  const avoid = input.avoidNames.length ? input.avoidNames.join(', ') : '(none)';
  const lines = [
    `Theme of the day (in Portuguese, keep the story around it): ${input.theme}`,
    `Known vocabulary: ${known}`,
    'Reuse about 60% of the known vocabulary; introduce at most 6 new words.',
    `Names and senders to avoid (used recently): ${avoid}`,
    `Variation seed: ${input.seed >>> 0}. Use it to vary characters, objects and situations so two days never look alike.`,
  ];
  if (input.retryProblems && input.retryProblems.length) {
    lines.push('The previous answer was rejected by the validator. Fix these problems:', bullet(input.retryProblems));
  }
  return lines.join('\n');
}

// ---------- Comerciante ----------

function merchantPrompt(input: MerchantPromptInput): BuiltPrompt {
  const lv = levelFor(input.level);
  const catalogs = input.catalogs ?? MERCHANT_CATALOGS;
  const stepLines = input.steps.map((s, i) => {
    const item = catalogs.items.find((it) => it.id === s.item);
    const noun = s.qty === 1 ? item?.label ?? s.item : item?.plural ?? `${s.item}s`;
    return `Step ${i + 1}: quantity=${NUMBER_WORDS[s.qty]}, item=${noun}, preposition="${RELATION_EN[s.relation]}", place=${s.spot}. Reference: "${input.sentences[i] ?? ''}"`;
  });
  const system = commonSystem(lv, 'You voice the merchant who gives spoken instructions to place objects in a room.');
  const user = [
    commonUser(input),
    'Rewrite each reference sentence with natural variation (Put / Can you put / First..., then / Please / Now) and translate it.',
    'Hard rules for every sentence:',
    bullet([
      'keep the same quantity (as a word), the same item noun (singular for one, plural for two or three), the same preposition and the same place',
      'one instruction per sentence; never mention another item or another place',
      `at most ${lv.maxWords + 3} words; only simple words: put/place/give, can you, please, first, then, now, the, a, an, and, numbers, item and place names`,
      'no digits, no pronouns for the item (say the noun), no forbidden grammar',
    ]),
    'Steps:',
    stepLines.join('\n'),
    'Schema (arrays have one entry per step, same order):',
    '{ "sentences": ["Put two apples on the table."], "translation": ["Coloque duas maçãs em cima da mesa."] }',
  ].join('\n\n');
  return { system, user, maxTokens: PROMPT_MAX_TOKENS.merchant };
}

// ---------- Carta ----------

function letterPrompt(input: LetterPromptInput): BuiltPrompt {
  const lv = levelFor(input.level);
  const [minW, maxW] = letterWordRange(lv.level, input.genre);
  const [gMin, gMax] = lv.glossarySize;
  // Pede 5 perguntas (as 3 do nível + 2 extras dos mesmos tipos): o validador fica com as 3 primeiras válidas,
  // e o gpt-4.1-mini perde cerca de metade das perguntas nas regras de opções
  const kindList = [...lv.letterQuestionKinds, lv.letterQuestionKinds[1], lv.letterQuestionKinds[2]];
  const kinds = kindList.map((k, i) => `${i + 1}: ${k}`).join(', ');
  const frames =
    lv.level === 1
      ? ' Frames that work at this level: "Where is the ...?", "How many ... are there?", "What color is the ...?", "Who has the ...?", "What is in the ...?", "Is the ... big or small?"'
      : '';
  const decisionExample =
    lv.level === 1
      ? 'Decision question example: "You have three emeralds and you need a fast player. Who do you hire?" (the restriction is inside the question).'
      : 'Decision question: the reader must choose something using two facts from the text.';
  const inference = lv.level === 3 ? 'The inference question asks something the text implies but does not say word by word.' : '';
  // Alvo no meio da faixa: sem isso o modelo entrega textos curtos (29-35 palavras para 40-60)
  const targetWords = Math.round((minW + maxW) / 2);
  const targetSentences = Math.ceil(targetWords / Math.max(4, lv.maxWords - 2));
  const questionWords = LETTER_QUESTION_WORDS[lv.level];
  // Repetida junto da regra do glossário: longe dela o modelo ignora a lista
  const knownInline = input.vocabKnown.length ? input.vocabKnown.slice(0, 80).join(', ') : '(none yet)';
  const system = commonSystem(lv, 'You write a short reading text with questions.');
  const user = [
    commonUser(input),
    `Genre: ${input.genre} = ${LETTER_GENRE_HINTS[input.genre]}. Use a new sender name.`,
    `Story motive: every sentence serves ONE motive. Pick from: a request for help, an invitation, a danger warning, lost and found, the way to a place, news of a game, a list for a task with the reason, or a thank-you. No loose fact. No adjective that does not belong (not "brave cat").`,
    input.unitPattern ? `Use this sentence pattern at least twice: ${input.unitPattern}` : '',
    `Length of "text": ${minW}-${maxW} words. Aim for about ${targetWords} words (around ${targetSentences} short sentences) and count them: a text under ${minW} words is rejected.`,
    `Glossary: the NEW words of the text. ${gMin}-${gMax} entries; each "en" is a word that appears in the text and is NOT in the known vocabulary (a known word is never a glossary entry), written exactly as it appears in the text (if the text says "tools", write "tools", not "tool"); "pt" is the Portuguese meaning.`,
    `New words: on purpose, put ${gMin + 1}-${gMax} theme words the learner has NOT seen into the text (football: goalkeeper, whistle, net, referee, boots; mine: pickaxe, lantern, rope, tunnel, ladder; adjectives: lazy, brave, heavy) and list exactly those in the glossary. Entries that are known or absent are dropped, and fewer than 4 left rejects the whole text. Known words that can NOT be glossary entries: ${knownInline}.`,
    'Write the text so it gives material for wrong answers: mention at least two different numbers, two different places and two different objects or people.',
    `Questions: write ${kindList.length} questions in English (the game keeps the first 3 that pass validation), at most ${lv.maxWords} words per sentence (a question may have two short sentences), kinds in this order: ${kinds}. ${decisionExample} ${inference}`.trim(),
    `Question words: ${questionWords.allowed}. Never ${questionWords.never}.${frames}`,
    'Options: 4 per question. The validator enforces every rule below and discards a question that breaks one:',
    bullet([
      'all 4 in English, same grammatical form and the SAME number of words (count them: four 3-word places, four 1-word numbers...)',
      'at least two WRONG options are words or phrases copied word by word from the text about something else (for "Where is the map?" use places the text gives for other objects; for "How many...?" use other numbers that appear in the text)',
      'the correct option must not be the longest one',
      'no option may contain another option (not "the ball" and "the red ball")',
      '"answer" is the index (0-3) of the correct option',
      '"evidence" is ONE continuous piece copied EXACTLY from the text (same words, same order; never two sentences taken from different places) that proves the answer',
      '"explanation" is one line in Portuguese saying why',
    ]),
    'Example for a text that says "The torch is on the wall. The map is in the chest. The key is under the bed.": question "Where is the map?", options ["on the wall", "in the chest", "under the bed", "on the table"], answer 1: all options have three words and three of them are copied from the text.',
    '"translation" is the full text in Portuguese.',
    'Schema:',
    '{ "genre": "letter", "title": "...", "sender": "...", "text": "...", "glossary": [{ "en": "lazy", "pt": "preguiçoso" }], "questions": [{ "kind": "decision", "question": "...", "options": ["...", "...", "...", "..."], "answer": 0, "evidence": "...", "explanation": "..." }], "translation": "..." }',
  ].join('\n\n');
  return { system, user, maxTokens: PROMPT_MAX_TOKENS.letter };
}

// ---------- Recado ----------

function notePrompt(input: NotePromptInput): BuiltPrompt {
  const lv = levelFor(input.level);
  const [sMin, sMax] = lv.noteSentences;
  const sentences = sMin === sMax ? `${sMin}` : `${sMin}-${sMax}`;
  const system = commonSystem(lv, 'You create a short writing task: the learner writes a real-life note in English from a brief in Portuguese. The note always teaches two things: the English of the level, and one home/school/football habit (homework first, ask politely, help at home, wait, say sorry, tell the truth). Never a mine shopping list (no torches, swords, pickaxes, caves, tunnels).', input.unit?.beyond);
  const user = [
    commonUser(input),
    ...(input.unit ? [`Today's grammar, in Portuguese: "${input.unit.name}". ${input.unit.lesson} The model MUST use this grammar in at least two sentences, and the brief must ask for it naturally.`] : []),
    'The brief is in Portuguese and asks the learner to write a note with exactly 3 pieces of information:',
    bullet(lv.noteInfoKinds.map((k, i) => `info ${i + 1}: ${k}`)),
    'Rules:',
    bullet([
      '"brief": exactly 3 sentences in Portuguese, in the SAME order as the 3 infos. Sentence 1 states only info 1 and contains the exact "pt" text of info 1; sentence 2 only info 2 with its exact "pt"; sentence 3 only info 3 with its exact "pt". No fourth sentence and no extra idea. Never give the English words. The note is to dad, mom, a friend, a teacher, or himself — never to the blacksmith. Example: "Diga ao papai que faço a lição. Diga que é primeiro. Diga que jogo bola."',
      '"mustInclude": the 3 infos in the same order as the brief; "pt" is how a hint would describe it in Portuguese ("faço a lição"); "en" lists 3-5 accepted English variants of the SAME info, each 2-5 words: the first one is the exact phrase copied from the model answer, the others are short wordings a child would type ("my homework", "the homework", "homework first"); for a reason or deal include the connector ("because dinner is first", "for mom")',
      `"model": a correct answer with ${sentences} sentences, each at most ${lv.maxWords} words, that contains WORD BY WORD one "en" variant of each info; the validator checks this literally, so if the model says "because dinner is first" that exact phrase must be one of the variants`,
      '"wordBank": 10-14 English words in base form: every content word of the model (nouns in singular, verbs, adjectives, prepositions) plus 3 distractor content words from home/school/football; no number words (one, two...), no digits, no a/an/the, no pronouns, no capital letters, no mine words (torch, sword, pickaxe, cave, tunnel, miner)',
      lv.level === 3
        ? '"hint": one line in Portuguese describing the structure to use (e.g. "Frase 1: o que está acontecendo agora; frase 2: to + verbo; frase 3: must")'
        : '"hint": empty string ""',
      'no forbidden grammar anywhere, including the model',
    ]),
    'Schema:',
    '{ "brief": "...", "mustInclude": [{ "pt": "faço a lição", "en": ["my homework", "the homework"] }, { "pt": "...", "en": ["..."] }, { "pt": "...", "en": ["..."] }], "wordBank": ["do", "homework", "..."], "model": "I do my homework first. Then I play soccer.", "hint": "" }',
  ].join('\n\n');
  return { system, user, maxTokens: PROMPT_MAX_TOKENS.note };
}

// ---------- Ferraria ----------

function forgeItemSummary(item: ForgeItem): string {
  if (item.kind === 'scramble') return `scramble: "${item.answer}"`;
  if (item.kind === 'gap') return `gap: "${item.sentence}" -> "${item.options[item.answer] ?? ''}"`;
  return `typed: "${item.sentence}" -> "${item.accepted[0] ?? ''}"`;
}

function forgePrompt(input: ForgePromptInput): BuiltPrompt {
  const lv = levelFor(input.level);
  const mix = forgeItemMixFor(lv.level, input.target.kind);
  const mixText = [
    mix.scramble ? `${mix.scramble} "scramble"` : '',
    mix.gap ? `${mix.gap} "gap"` : '',
    mix.typed ? `${mix.typed} "typed"` : '',
  ]
    .filter(Boolean)
    .join(', ');
  const names = input.letterNames.length ? input.letterNames.join(', ') : '(none)';
  const items = input.letterItems.length ? input.letterItems.join(', ') : '(none)';
  const mistakes = input.yesterdayMistakes.slice(0, 2).map(forgeItemSummary);
  const system = commonSystem(lv, 'You create 8 grammar drill items for the blacksmith (the Forge); the game keeps the first 6 valid ones.');
  const user = [
    commonUser(input),
    `Target of the day: ${input.target.label} (kind: ${input.target.kind === 'order' ? 'word ORDER' : 'word FORM'}). Every item drills this target.`,
    `Item mix: ${mixText}, plus 2 spare items of the same kinds: 8 items in total, every sentence different (a repeated or invalid item is dropped and a spare takes its place).`,
    `Continuity: reuse these names and objects from today's letter when natural: names ${names}; objects ${items}.`,
    mistakes.length
      ? `Two of the six items must re-test these mistakes from yesterday with NEW distractors and a slightly different sentence:\n${bullet(mistakes)}`
      : 'There are no mistakes from yesterday.',
    'Rules per kind:',
    bullet([
      `"scramble": "answer" is a correct sentence of 4-${scrambleWordCap(lv.level)} words (count them; "next to" is two words; longer sentences are rejected) with its articles kept ("next to the goal", never "next to goal"); "words" is the same words in lowercase without punctuation (the game shuffles them); never use then, please, first, today or also`,
      '"gap": "sentence" contains exactly one "___"; "options" has 3 different choices of the same kind (e.g. is/are/am); "answer" is the index of the correct one',
      '"typed": "prompt" is one line in Portuguese telling what to type (e.g. "Escreva o plural de torch"); "sentence" contains one "___"; "accepted" lists every correct spelling',
      '"rule": one line in Portuguese explaining the rule, shown when the learner misses',
      'no sentence repeats across items; no forbidden grammar',
    ]),
    'Schema:',
    '{ "target": "...", "items": [ { "kind": "scramble", "words": ["the", "put", "on", "torch", "table", "the"], "answer": "Put the torch on the table.", "rule": "..." }, { "kind": "gap", "sentence": "There ___ two swords.", "options": ["is", "are", "am"], "answer": 1, "rule": "..." }, { "kind": "typed", "prompt": "Escreva o plural de torch", "sentence": "I need two ___.", "accepted": ["torches"], "rule": "..." } ] }',
  ].join('\n\n');
  return { system, user, maxTokens: PROMPT_MAX_TOKENS.forge };
}

function letterPromptC1(input: LetterPromptInput): BuiltPrompt {
  const lv = levelFor(1);
  const motive = input.unitPattern
    ? `Also use this pattern at least twice: ${input.unitPattern}`
    : 'Do not invent a grammar unit. One motive is enough.';
  const known = input.vocabKnown.length ? input.vocabKnown.join(', ') : '(none yet)';
  const avoid = input.avoidNames.length ? input.avoidNames.join(', ') : '(none)';
  const system = commonSystem(lv, 'You write a very short note for a 10-year-old Brazilian beginner. It reads like a real note a child would send, never like a list of things.');
  const user = [
    `Theme of the day (in Portuguese, keep the note around it): ${input.theme}`,
    `Names to avoid (used recently): ${avoid}. Variation seed: ${input.seed >>> 0}.`,
    input.retryProblems && input.retryProblems.length ? `The previous note was rejected. Fix: ${input.retryProblems.join('; ')}` : '',
    `Genre: ${input.genre}. Sender is a new name.`,
    'Motive: one of these, and every sentence serves it: request for help, invitation, danger warning, lost and found, the way to a place, news of a game, a list for a task with the reason, or a thank-you.',
    'At most 3 different objects in the whole note, and each one has a job in the motive. No sentence about a thing that does not help the motive (never "There is a cat next to the fridge" in a note about a fair).',
    motive,
    'Length of "text": about 40 words, in 5 or 6 short sentences, never under 30 or over 50. Count the words before you answer. Simple present. No past tense.',
    `Words he already knows (use one only when it fits the motive; never add a thing just to reuse a word): ${known}`,
    'Questions: 2 questions in Brazilian Portuguese. No English question words (what, where, who, why, how, is, are, do, can).',
    'Each question has 3 options in Brazilian Portuguese, one correct. "answer" is the index 0-2. "evidence" is one sentence copied from the text. "explanation" is one line in Portuguese saying why the tempting option is wrong.',
    'Glossary: 3 to 5 words that appear in the text and are NOT in the known list.',
    'Schema:',
    '{ "genre": "letter", "title": "...", "sender": "...", "text": "...", "glossary": [{ "en": "bag", "pt": "mochila" }], "questions": [{ "kind": "comprehension", "question": "Onde está a mochila?", "options": ["embaixo da cadeira", "na mesa", "na cama"], "answer": 0, "evidence": "My bag is under the chair.", "explanation": "..." }], "translation": "..." }',
  ].filter(Boolean).join('\n\n');
  return { system, user, maxTokens: PROMPT_MAX_TOKENS.letter };
}

function letterPromptC2(input: LetterPromptInput): BuiltPrompt {
  const lv = levelFor(2);
  const motive = input.unitPattern
    ? `Also use this pattern at least twice: ${input.unitPattern}`
    : 'Do not invent a grammar unit. One motive is enough.';
  const known = input.vocabKnown.length ? input.vocabKnown.join(', ') : '(none yet)';
  const avoid = input.avoidNames.length ? input.avoidNames.join(', ') : '(none)';
  const system = commonSystem(lv, 'You write a short note for a 10-year-old Brazilian beginner. It reads like a real note a child would send, never like a list of things.');
  const user = [
    `Theme of the day (in Portuguese, keep the note around it): ${input.theme}`,
    `Names to avoid (used recently): ${avoid}. Variation seed: ${input.seed >>> 0}.`,
    input.retryProblems && input.retryProblems.length ? `The previous note was rejected. Fix: ${input.retryProblems.join('; ')}` : '',
    `Genre: ${input.genre}. Sender is a new name.`,
    'Motive: one of these, and every sentence serves it: request for help, invitation, danger warning, lost and found, the way to a place, news of a game, a list for a task with the reason, or a thank-you.',
    'At most 3 different objects in the whole note, and each one has a job in the motive. No sentence about a thing that does not help the motive.',
    motive,
    'Length of "text": 50 to 70 words, in short sentences. Count the words before you answer. Never under 50 or over 70. Simple present. No past tense.',
    `Words he already knows (use one only when it fits the motive): ${known}`,
    'Questions: 2 questions in Brazilian Portuguese. No English question words (what, where, who, why, how, is, are, do, can). Each question starts with Onde, O que, Quem, Quando, Quantos, Quantas, Qual, Quais, Por que, Como, Para onde, Para que, De onde, Pelo que, Com quem or Em que.',
    'Each question has exactly 3 options in English. Write the text first. Then copy three short phrases that already appear in that text, in the same order and the same words, and use only those as the options. Each option has 1 to 4 words and is the kind of thing the question asks (a place for Onde, a thing for O que, a number for Quantos), never a whole sentence. Use your own new sender name, place and objects: never copy names or phrases from these instructions. Do not invent a phrase. Count the words of the text and stay between 55 and 65. One option is correct. "answer" is the index 0-2. "evidence" is one sentence copied from the text that, alone, shows the right option. "explanation" is one line in Portuguese saying why the tempting option is wrong.',
    'Glossary: 4 to 6 words that appear in the text and are NOT in the known list.',
    'Schema:',
    '{ "genre": "letter", "title": "...", "sender": "...", "text": "...", "glossary": [{ "en": "...", "pt": "..." }], "questions": [{ "kind": "comprehension", "question": "...", "options": ["...", "...", "..."], "answer": 0, "evidence": "...", "explanation": "..." }], "translation": "..." }',
  ].filter(Boolean).join('\n\n');
  return { system, user, maxTokens: PROMPT_MAX_TOKENS.letter };
}

export function buildPrompt(type: 'merchant', input: MerchantPromptInput): BuiltPrompt;
export function buildPrompt(type: 'letter', input: LetterPromptInput): BuiltPrompt;
export function buildPrompt(type: 'note', input: NotePromptInput): BuiltPrompt;
export function buildPrompt(type: 'forge', input: ForgePromptInput): BuiltPrompt;
export function buildPrompt(type: ContractType, input: AnyPromptInput): BuiltPrompt;
export function buildPrompt(type: ContractType, input: AnyPromptInput): BuiltPrompt {
  switch (type) {
    case 'merchant':
      return merchantPrompt(input as MerchantPromptInput);
    case 'letter': {
      const tier = (input as LetterPromptInput).letterTier;
      if (tier === 1) return letterPromptC1(input as LetterPromptInput);
      if (tier === 2) return letterPromptC2(input as LetterPromptInput);
      return letterPrompt(input as LetterPromptInput);
    }
    case 'note':
      return notePrompt(input as NotePromptInput);
    case 'forge':
      return forgePrompt(input as ForgePromptInput);
    case 'dilema':
      throw new Error('O Dilema sai do banco fixo: não tem prompt de geração.');
  }
}

// ---------- Juiz do Recado ----------

export const NOTE_ERROR_TAGS = ['plural', 'article', 'verb', 'spelling', 'word_order', 'preposition', 'other'] as const;

export function buildJudgePrompt(input: JudgePromptInput): BuiltPrompt {
  const lv = levelFor(input.level);
  const system = [
    'You are the Olheiro (the village scout) of the Vila teaching a 10-year-old Brazilian beginner. The recado is a life note (homework, soccer, plate, please) — never a mine shopping list.',
    'Every Portuguese line talks TO him, in the second person ("Você escreveu..."). Never use his name and never talk about him in the third person.',
    'Reply with ONE JSON object only, no markdown.',
    levelCard(lv),
    'Correction rules:',
    bullet([
      'ignore capitalization and punctuation completely',
      lv.level === 1
        ? 'digits instead of number words (2 instead of two) are NOT errors at this level; if you see one, mention the written form in "note" without counting it'
        : 'digits instead of number words count as one "spelling" error',
      'each entry of "errors" is one real mistake: "wrong" is the exact piece of the learner text, "fix" is the corrected piece, "tag" is one of ' + NOTE_ERROR_TAGS.join('/'),
      'use "verb" for a missing or wrong verb, "word_order" for order that changes the meaning, "spelling" for a misspelled English word, "other" only for a Portuguese word or a wrong word that breaks the sentence (it counts as a serious error; never use it for style)',
      '"ideas": one entry per required info, in the same order; "ok" is true when the learner text says that idea in any words and in any order, even with grammar mistakes',
      'a plain translation of the Portuguese brief always counts: if the brief says "olhar o relógio", "look at the clock" is as right as "check the clock". Never mark an idea wrong, and never list an error, only because he used a synonym or another fitting verb',
      'the "accepted" words are the core of each idea: when the core is there, the idea is ok even if he left out an extra detail of the brief (where, when, "without help", "on the top shelf"). A left-out detail is not an error either; you may mention it in "note"',
      '"meaningLost" on an error: true only when a reader would not understand that idea; a missing "to", an article, a plural or a small spelling slip never loses the meaning',
      '"missing": the "pt" of each required info that is absent from the learner text (empty array when all are present)',
      '"corrected": the learner text with the MINIMAL edits that fix the listed errors; keep the learner wording and word order whenever it is acceptable; do not rewrite it as the model',
      '"note": 2 or 3 short Portuguese sentences about the MAIN error in THIS recado. Teach the meaning using the brief. Quote a bit of what he wrote. Give the English of that piece only. Never repeat the full model. Never say "faltou dizer" or "informações". Never praise. Never a generic dictionary line that could fit any recado. Write it in Portuguese; English only inside quotes. Empty string when there are no errors.',
      '"lessons": one object per required info. "pt" matches the info. "say" is one Portuguese sentence: if he got it, confirm the meaning in this recado; if missing or wrong, explain THIS meaning and THIS English. Write it in Portuguese; English only inside quotes. Never copy the model sentence.',
      '"isEnglish": false only when the text is not an attempt to write English (Portuguese, gibberish or empty)',
    ]),
  ].join('\n\n');
  const infos = input.mustInclude.map((m, i) => `info ${i + 1}: ${m.pt} (accepted: ${m.en.join(' | ')})`);
  const user = [
    `Brief given to the learner (Portuguese): ${input.brief}`,
    'Required information:',
    bullet(infos),
    `Model answer (reference only, other correct wordings are fine): ${input.model}`,
    input.template ? `Template shown on screen: ${input.template}` : 'No template was shown.',
    `Learner text:\n"""\n${input.text}\n"""`,
    'Schema:',
    '{ "isEnglish": true, "ideas": [{ "pt": "faço a lição", "ok": true }, { "pt": "primeiro", "ok": true }, { "pt": "jogo bola", "ok": true }], "errors": [{ "wrong": "want play", "fix": "want to play", "tag": "verb", "meaningLost": false }], "corrected": "...", "note": "...", "lessons": [{ "pt": "faço a lição", "say": "..." }] }',
  ].join('\n\n');
  return { system, user, maxTokens: PROMPT_MAX_TOKENS.judge };
}

/** Primeira falta: gera a fala do Olheiro para ESTE recado e ESTE pedaço. */
export function buildExplainPrompt(input: JudgePromptInput & { missing: { pt: string; en: string[] }[] }): BuiltPrompt {
  const first = input.missing[0];
  const system = [
    'You are the Olheiro (the village scout) of the Vila. A 10-year-old Brazilian just missed a recado (a life note in English). Talk to him as "você"; never use his name or the third person.',
    'Reply with ONE JSON object only, no markdown.',
    'Write the spoken correction in Portuguese: 2 or 3 short sentences. Voice of a game NPC, not a dashboard, not a dictionary.',
    bullet([
      'Say what the FIRST missing piece MEANS in THIS recado (use the brief).',
      'Quote a bit of what he wrote and say why that does not carry that meaning.',
      'Give the English of THAT piece only — never the full model sentence.',
      'Never say "faltou dizer", "requisitos", "informações obrigatórias".',
      'Never praise. Never emoji. Never a line that could fit any other recado.',
    ]),
  ].join('\n\n');
  const user = [
    `Brief: ${input.brief}`,
    `Missing pieces: ${input.missing.map((m) => `${m.pt} → ${m.en.join(' / ')}`).join('; ')}`,
    `First piece to teach: ${first ? `${first.pt} → ${first.en.join(' / ')}` : 'none'}`,
    `Model (do not repeat it): ${input.model}`,
    `What he wrote:\n"""\n${input.text}\n"""`,
    'Schema: { "say": "...", "hear": "English clip of the missing piece only" }',
  ].join('\n\n');
  return { system, user, maxTokens: PROMPT_MAX_TOKENS.explain };
}
