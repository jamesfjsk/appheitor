import { expect, run, test } from '../../english/__tests__/harness';
import { CAREER_REWARDS, ENGENHEIRO } from '../../../config/careers';
import { CREATE_AI, CREATE_AI_GATE, createAiTemplateId, createAiToOpen, parseCreateAiTemplate } from '../../../config/createAi';
import { assignmentReward } from '../../assignments/rewards';

test('CreateAI: quatro lições, uma ideia, demonstração, e não entram nos 14 treinos', () => {
  expect(CREATE_AI).toHaveLength(4);
  expect(ENGENHEIRO.trainings).toHaveLength(14);
  expect(ENGENHEIRO.trainings.some((t) => t.n >= 16)).toBe(false);
  for (const lesson of CREATE_AI) {
    expect(lesson.idea.length > 20).toBe(true);
    expect(lesson.beats.length >= 3).toBe(true);
    expect(lesson.beats.every((b) => b.button.length > 1 && b.say.length > 10 && b.hint.length > 10)).toBe(true);
    expect(lesson.videos.length > 0).toBe(true);
    expect(lesson.worksWhen.length).toBe(1);
    expect(lesson.hints).toHaveLength(5);
    expect(lesson.whenWrong.length > 20).toBe(true);
    expect(lesson.competencies).toEqual(['ia']);
  }
  expect(CREATE_AI[1].deliveryQuestion).toContain('confundiu');
  expect(CREATE_AI[0].deliveryQuestion).toBe(undefined);
  expect(CREATE_AI[0].beats.map((b) => b.button)).toEqual(['New project', 'Connect', 'Record', 'Add action', 'Train model']);
});

test('CreateAI: a porta é o dado; cada lição abre a seguinte', () => {
  expect(CREATE_AI_GATE).toBe(5);
  expect(createAiToOpen([], [])).toEqual([]);
  expect(createAiToOpen([1, 2, 3, 4], [])).toEqual([]);
  expect(createAiToOpen([5], [])).toEqual([1]);
  expect(createAiToOpen([1, 2, 3, 4, 5], [1])).toEqual([1, 2]);
  expect(createAiToOpen([5], [1, 2, 3])).toEqual([1, 2, 3, 4]);
  expect(parseCreateAiTemplate('cai-2')).toBe(2);
  expect(parseCreateAiTemplate('eng-5')).toBe(null);
  expect(parseCreateAiTemplate('cai-9')).toBe(null);
});

test('CreateAI: lição paga XP e 1 redstone, nunca gold', () => {
  const pay = assignmentReward({ kind: 'training', templateId: createAiTemplateId(4), reward: { gold: 80, xp: 1 } }, CAREER_REWARDS);
  expect(pay.gold).toBe(0);
  expect(pay.xp).toBe(30);
  expect(pay.materials).toEqual({ redstone: 1 });
  const first = assignmentReward({ kind: 'training', templateId: 'cai-1', reward: { gold: 10, xp: 999 } }, CAREER_REWARDS);
  expect([first.gold, first.xp]).toEqual([0, 20]);
});

void run();
