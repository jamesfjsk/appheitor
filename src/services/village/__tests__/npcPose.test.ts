import { expect, run, test } from '../../english/__tests__/harness';
import { NPC_WAVE_MS, npcPose, type NpcPoseInput } from '../npcPose';

const base: NpcPoseInput = { npc: 'comerciante', now: 5000, dx: 0, dy: 0, walking: false, sitting: false, sinceTouch: Infinity, reduced: false, seed: 1 };
/** Quadros que existem em cada linha da folha (design/npcs-2026-12/montar.cjs). */
const FRAMES: Record<string, number[]> = {
  sabio: [3, 8, 9, 8, 8, 8, 0, 8],
  comerciante: [3, 8, 9, 8, 8, 8, 0, 0],
  ferreiro: [3, 8, 9, 8, 8, 8, 9, 0],
  olheiro: [3, 8, 9, 8, 8, 8, 13, 0],
};

test('andar vira para onde vai; oeste é o leste espelhado', () => {
  expect(npcPose({ ...base, walking: true, dx: 10, dy: 2 }).flip).toBe(false);
  expect(npcPose({ ...base, walking: true, dx: 10, dy: 2 }).row).toBe(4);
  expect(npcPose({ ...base, walking: true, dx: -10, dy: 2 }).flip).toBe(true);
  expect(npcPose({ ...base, walking: true, dx: 1, dy: -9 }).row).toBe(5);
  expect(npcPose({ ...base, walking: true, dx: 1, dy: 9 }).row).toBe(3);
});

test('tocou, acena uma vez e volta a respirar; sentado não levanta para acenar', () => {
  expect(npcPose({ ...base, sinceTouch: 0 })).toEqual({ row: 2, col: 0, flip: false });
  expect(npcPose({ ...base, sinceTouch: NPC_WAVE_MS }).row).toBe(1);
  expect(npcPose({ ...base, npc: 'sabio', sitting: true, sinceTouch: 10 }).row).toBe(7);
});

test('movimento reduzido fica no desenho parado', () => {
  expect(npcPose({ ...base, reduced: true, walking: true, dx: 5 })).toEqual({ row: 0, col: 0, flip: false });
  expect(npcPose({ ...base, npc: 'sabio', sitting: true, reduced: true })).toEqual({ row: 7, col: 0, flip: false });
});

test('todo quadro pedido existe na folha', () => {
  for (const npc of Object.keys(FRAMES)) {
    const seen = new Set<number>();
    for (let now = 0; now < 60000; now += 37) {
      for (const over of [{}, { walking: true, dx: 1 }, { walking: true, dy: -1 }, { sinceTouch: now % NPC_WAVE_MS }, ...(npc === 'sabio' ? [{ sitting: true }] : [])]) {
        const p = npcPose({ ...base, npc, now, ...over });
        seen.add(p.row);
        if (p.col < 0 || p.col >= FRAMES[npc][p.row]) throw new Error(`${npc}: linha ${p.row} não tem o quadro ${p.col}`);
      }
    }
    expect(seen.has(6)).toBe(FRAMES[npc][6] > 0);
  }
});

void run();
