import React, { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { useVillage } from '../../../contexts/VillageContext';
import { useData } from '../../../contexts/DataContext';
import { useAuth } from '../../../contexts/AuthContext';
import { useSound } from '../../../contexts/SoundContext';
import { GAME_ACHIEVEMENTS } from '../../../data/achievements';
import { TIER_LABEL, currentOf, progressOf, rewardLine, stepOf, visibleAchievements } from '../../../services/village/achievements';
import { claimTrophy, seeAchievements } from '../../../services/villageService';
import { getLearning } from '../../../services/learningService';
import type { GameAchievement, LearningDoc, NpcId } from '../../../types/village';
import { FRIEND_TIER_NAME } from '../../../types/village';
import { isoWeekOf, weekRangeLabel, weekdayOf } from '../../../utils/clock';
import { useClock } from '../../../contexts/ClockContext';
import { NPC_QUESTS } from '../../../data/npcQuests';
import { getLevelFromXP } from '../../../utils/levelSystem';
import { liveBuildingLevel } from '../../../services/village/repair';
import { itemFrame } from '../../../config/items';
import type { ItemRarity } from '../../../types/items';
import { NPC_LABEL } from '../../../config/village';
import { buildLine, VILLAGE_LINES } from '../../../data/villageLines';
import ChildSheet from './ChildSheet';
import IconTabs from '../../hud/IconTabs';

type Tab = 'conquistas' | 'vida' | 'recordes' | 'trofeus' | 'mapa' | 'historias';

const TAB_ICON: Record<Tab, string> = {
  vida: '/assets/ui/hud/seal-heart.png',
  conquistas: '/assets/ui/hud/tab-conquistas.png',
  recordes: '/assets/ui/hud/tab-recordes.png',
  trofeus: '/assets/ui/hud/tab-trofeus.png',
  mapa: '/assets/english/ui/map.webp',
  historias: '/assets/english/ui/book.webp',
};
const TABS: Array<[Tab, string, number]> = [
  ['vida', 'Vida real', 0],
  ['conquistas', 'Conquistas', 0],
  ['recordes', 'Recordes', 2],
  ['trofeus', 'Troféus', 2],
  ['mapa', 'Mapa', 3],
  ['historias', 'Histórias', 3],
];

/** Decisão 38: "Vida real" = o que ele faz fora do jogo (rotina, prova e livros, agenda, Baú); "Conquistas" = o jogo. */
const CATS_VIDA: Array<[string, string]> = [
  ['rotina', 'Rotina'],
  ['biblioteca', 'Biblioteca'],
  ['agenda', 'Agenda'],
  ['bau', 'Baú'],
];
const CAT_ICON: Record<string, string> = {
  rotina: '/assets/english/ui/sun.webp',
  biblioteca: '/assets/english/ui/book.webp',
  agenda: '/assets/english/ui/clock.webp',
  bau: '/assets/english/ui/chest.webp',
  mina: '/assets/english/ui/pickaxe.webp',
  ferraria: '/assets/ui/hud/tab-forjar.png',
  obras: '/assets/ui/hud/tab-obras.png',
  banco: '/assets/english/ui/gold.webp',
  amizade: '/assets/ui/hud/seal-heart.png',
  temporada: '/assets/english/ui/trophy.webp',
  segredos: '/assets/english/ui/creeper.webp',
};
const CATS_JOGO: Array<[string, string]> = [
  ['mina', 'Mina'],
  ['ferraria', 'Ferraria'],
  ['obras', 'Obras'],
  ['banco', 'Banco'],
  ['amizade', 'Amizade'],
  ['temporada', 'Temporada'],
];

const PIXEL: Record<string, string> = {
  map: '/assets/english/ui/map.webp',
  torch: '/assets/english/ui/torch.webp',
  sun: '/assets/english/ui/sun.webp',
  clock: '/assets/english/ui/clock.webp',
  forge: '/assets/english/ui/crafting.webp',
  home: '/assets/char/doll/hero-face.png',
  pickaxe: '/assets/english/ui/pickaxe.webp',
  helmet: '/assets/english/ui/base/i_helmet.webp',
  book: '/assets/english/ui/book.webp',
  chest: '/assets/english/ui/chest.webp',
  star: '/assets/english/ui/star.webp',
  trophy: '/assets/english/ui/trophy.webp',
  gold: '/assets/english/ui/gold.webp',
  heart: '/assets/english/ui/star.webp',
  emerald: '/assets/english/ui/emerald.webp',
  diamond: '/assets/english/ui/diamond.webp',
  moon: '/assets/english/ui/moon.webp',
  crown: '/assets/english/ui/trophy.webp',
};

const TIER_FRAME: Record<GameAchievement['tier'], ItemRarity> = {
  bronze: 'incomum',
  prata: 'raro',
  ouro: 'epico',
  exclusiva: 'lendario',
};

function achIcon(icon: string): string {
  return PIXEL[icon] || '/assets/english/ui/star.webp';
}

function shortDay(iso: string): string {
  const d = iso.slice(0, 10).split('-');
  if (d.length < 3) return '';
  return `${d[2]}/${d[1]}`;
}

function lockLine(need: number): string {
  if (need <= 1) return 'A Torre ainda não subiu.';
  if (need === 2) return buildLine('torre', 2);
  return 'Mapa e histórias. Quando a Torre crescer mais.';
}

const Torre: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { village, buildings } = useVillage();
  const { progress } = useData();
  const { childUid } = useAuth();
  const { playClick, playError } = useSound();
  const { today, hour } = useClock();
  const [tab, setTab] = useState<Tab>('vida');
  const [catVida, setCatVida] = useState('rotina');
  const [catJogo, setCatJogo] = useState('mina');
  const [learning, setLearning] = useState<LearningDoc | null>(null);
  const week = isoWeekOf(today);
  const close = () => {
    if (childUid) void seeAchievements(childUid).catch(() => undefined);
    onClose();
  };

  useEffect(() => {
    if (!childUid) return;
    void getLearning(childUid).then(setLearning).catch(() => setLearning(null));
  }, [childUid]);

  const minerLevel = getLevelFromXP(progress.totalXP || 0);
  const torreLevel = liveBuildingLevel(buildings, village.cracks, 'torre');
  const forgeLevel = Number(buildings?.fornalha) || 0;
  const ctx = useMemo(() => ({
    buildings,
    gear: village.gear,
    npcTiers: Object.fromEntries(Object.entries(village.npcs).map(([id, n]) => [id, n.tier])),
    owned: village.owned,
    level: minerLevel,
  }), [buildings, village.gear, village.npcs, village.owned, minerLevel]);

  const visible = visibleAchievements(village.achievementsUnlocked);
  const shownTab =
    torreLevel < 2 && (tab === 'recordes' || tab === 'trofeus' || tab === 'mapa' || tab === 'historias') ? 'vida' :
    torreLevel < 3 && (tab === 'mapa' || tab === 'historias') ? 'vida' :
    tab;
  const achTab = shownTab === 'vida' || shownTab === 'conquistas';
  const secretsOpen = GAME_ACHIEVEMENTS.some((a) => a.category === 'segredos' && village.achievementsUnlocked[a.id]);
  const cats: Array<[string, string]> = shownTab === 'vida'
    ? CATS_VIDA
    : (secretsOpen ? [...CATS_JOGO, ['segredos', 'Segredos'] as [string, string]] : CATS_JOGO);
  const catIds = new Set(cats.map(([id]) => id));
  const cat = shownTab === 'vida' ? catVida : catJogo;
  const setCat = shownTab === 'vida' ? setCatVida : setCatJogo;
  const bag = { stats: village.stats, ...ctx };
  const next = visible
    .filter((a) => catIds.has(a.category) && !village.achievementsUnlocked[a.id])
    .map((a) => ({ a, cur: currentOf(a, bag) }))
    .filter((x) => x.cur > 0 && x.cur < x.a.target)
    .sort((x, y) => (y.cur / y.a.target) - (x.cur / x.a.target))
    .slice(0, 3)
    .map((x) => x.a);
  const inCat = visible
    .filter((a) => a.category === cat)
    .slice()
    .sort((a, b) => {
      const newA = village.newAchievements.includes(a.id) ? 0 : 1;
      const newB = village.newAchievements.includes(b.id) ? 0 : 1;
      if (newA !== newB) return newA - newB;
      const unA = village.achievementsUnlocked[a.id] ? 0 : 1;
      const unB = village.achievementsUnlocked[b.id] ? 0 : 1;
      if (unA !== unB) return unA - unB;
      const pa = progressOf(village.stats, a, ctx);
      const pb = progressOf(village.stats, b, ctx);
      return (pb.current / pb.target) - (pa.current / pa.target);
    });
  const trophyNight = (weekdayOf(today) === 6 && hour >= 18) || weekdayOf(today) === 0;
  const look = VILLAGE_LINES.olheiro.find((l) => l.id === 'o3')?.text || buildLine('torre', Math.max(1, torreLevel));
  const intro = shownTab === 'vida'
    ? 'O que você faz de verdade: missões, prova, livros, agenda e o Baú. Estas pagam gold.'
    : look;

  return (
    <ChildSheet
      onClose={close}
      wide="lg"
      title={(
        <span className="flex items-center gap-2 min-w-0">
          <img src="/assets/english/ui/base/b_torre.webp" alt="" className="w-8 h-8 mc-pixel" draggable={false} />
          Torre
        </span>
      )}
      tabs={(
        <IconTabs
          className="px-3 pt-1"
          value={shownTab}
          onChange={(id) => {
            const need = TABS.find(([t]) => t === id)?.[2] ?? 0;
            if (torreLevel < need) {
              playError();
              toast(lockLine(need), { id: 'tower-lock' });
              return;
            }
            setTab(id);
          }}
          tabs={TABS.map(([id, label, need]) => ({ id, label, icon: TAB_ICON[id], locked: torreLevel < need, hint: torreLevel < need ? lockLine(need) : undefined }))}
        />
      )}
    >
      <div className="p-3 space-y-2">
        {achTab && (
          <>
            <p className="text-sm">{intro}</p>
            {next.length > 0 && (
              <div className="mc-inv p-1" data-testid="torre-quase-la">
                <p className="mc-lbl px-1">Quase lá</p>
                {next.map((a) => {
                  const p = progressOf(village.stats, a, ctx);
                  const pct = Math.min(100, Math.round((p.current / p.target) * 100));
                  return (
                    <div key={a.id} className="mc-row rounded px-2 py-1 flex items-center gap-2">
                      <img src={achIcon(a.icon)} alt="" className="w-6 h-6 mc-pixel shrink-0" draggable={false} />
                      <p className="text-sm font-bold truncate min-w-0 flex-1">{a.title}</p>
                      <div className="mc-bar w-28 shrink-0"><div className="mc-bar-fill" style={{ width: `${pct}%` }} /></div>
                      <span className="mc-num shrink-0" style={{ fontSize: 11 }}>{Math.min(p.current, p.target)}/{p.target}</span>
                    </div>
                  );
                })}
              </div>
            )}
            <div data-testid="torre-categorias">
              <IconTabs
                size="sm"
                value={cat}
                onChange={(id) => setCat(id)}
                tabs={cats.map(([id, label]) => {
                  const all = GAME_ACHIEVEMENTS.filter((a) => a.category === id && (!a.hidden || village.achievementsUnlocked[a.id]));
                  const n = all.filter((a) => village.achievementsUnlocked[a.id]).length;
                  const secret = id === 'segredos';
                  return { id, icon: CAT_ICON[id] || PIXEL.map, label: secret ? label : `${label} ${n}/${all.length}`, meter: secret || !all.length ? undefined : n / all.length };
                })}
              />
            </div>
            <div className="mc-inv space-y-1" data-testid="torre-lista">
              {inCat.map((a) => {
                const p = progressOf(village.stats, a, ctx);
                const unlocked = Boolean(village.achievementsUnlocked[a.id]);
                const hidden = Boolean(a.hidden && !unlocked);
                const isNew = village.newAchievements.includes(a.id);
                const frame = itemFrame(TIER_FRAME[a.tier]);
                const cur = Math.min(p.current, p.target);
                const pct = Math.min(100, Math.round((cur / p.target) * 100));
                const when = unlocked ? shortDay(village.achievementsUnlocked[a.id]) : '';
                const step = stepOf(a);
                return (
                  <div key={a.id} className={`mc-row rounded p-2 flex items-start gap-2 ${unlocked ? 'is-done' : 'is-locked'}`} data-testid={`ach-${a.id}`}>
                    <span className="mc-slot w-12 h-12 p-1 shrink-0 relative" style={{ boxShadow: `inset 0 0 0 2px ${frame.color}` }}>
                      <img
                        src={achIcon(a.icon)}
                        alt=""
                        className="w-8 h-8 mc-pixel"
                        draggable={false}
                        style={unlocked || hidden ? undefined : { filter: 'grayscale(1)', opacity: 0.7 }}
                      />
                      {step != null && !hidden && (
                        <span className="mc-num absolute right-0 bottom-0 px-1 rounded-tl" style={{ fontSize: 10, background: '#17130f', color: frame.color, lineHeight: '14px' }}>{step}</span>
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <p className="text-sm font-bold truncate min-w-0">
                          {hidden ? 'Segredo' : a.title}
                          {isNew ? <span className="mc-warn"> Novo</span> : null}
                        </p>
                        <span className="mc-num shrink-0 px-1 rounded" style={{ fontSize: 10, border: `2px solid ${frame.color}`, color: frame.color, lineHeight: '16px' }}>{TIER_LABEL[a.tier]}</span>
                      </div>
                      <p className="text-sm mc-muted truncate">{hidden ? 'Ainda é segredo. Você descobre jogando.' : a.description}</p>
                      <p className="text-xs mc-muted truncate">{hidden ? '' : `Prêmio: ${rewardLine(a, forgeLevel)}`}</p>
                      {!unlocked && !hidden && (
                        <div className="flex items-center gap-2 mt-1">
                          <div className="mc-bar flex-1"><div className="mc-bar-fill" style={{ width: `${pct}%` }} /></div>
                          <span className="mc-num shrink-0" style={{ fontSize: 11 }}>{cur}/{p.target}</span>
                        </div>
                      )}
                      {unlocked && (
                        <p className="text-xs mc-good">Feita em {when}</p>
                      )}
                    </div>
                  </div>
                );
              })}
              {inCat.length === 0 && <p className="text-sm mc-muted px-2 py-1">Nada aqui ainda.</p>}
            </div>
          </>
        )}
        {shownTab === 'recordes' && (
          <div className="mc-inv space-y-2">
            <p className="text-sm">Numa semana você juntou <span className="mc-num" style={{ fontSize: 12 }}>{village.records.weekGold || 0}</span> gold.</p>
            <p className="text-sm">Tochas seguidas: <span className="mc-num" style={{ fontSize: 12 }}>{village.stats.fullDaysBest || 0}</span>.</p>
            <p className="text-sm">Melhor prova: <span className="mc-num" style={{ fontSize: 12 }}>{village.records.quizBest || 0}</span>.</p>
          </div>
        )}
        {shownTab === 'trofeus' && (
          <div className="space-y-3">
            <p className="text-sm">{weekRangeLabel(week)}</p>
            {village.trophies[week] ? (
              <p className="text-sm mc-good">Troféu desta semana: {village.trophies[week]}</p>
            ) : (
              <button
                type="button"
                className={`mc-btn w-full min-h-[44px] font-bold ${trophyNight ? 'mc-btn-gold' : 'mc-btn-dark'}`}
                onClick={() => {
                  if (!childUid || !trophyNight) {
                    playError();
                    return;
                  }
                  playClick();
                  void claimTrophy(childUid, week).then((t) => toast.success(`Troféu ${t}`)).catch((e) => toast.error(e instanceof Error ? e.message : 'Ainda não'));
                }}
              >
                {trophyNight ? 'Troféu da semana' : 'Volta sábado à noite'}
              </button>
            )}
            {Object.entries(village.trophies).map(([w, t]) => (
              <p key={w} className="text-sm">{weekRangeLabel(w)} · {t}</p>
            ))}
            {Object.keys(village.trophies).length === 0 && (
              <p className="text-sm mc-muted">Ainda não tem troféu nesta prateleira.</p>
            )}
          </div>
        )}
        {shownTab === 'mapa' && (
          <div className="space-y-3">
            {!learning && <p className="text-sm">O Sábio anota as matérias no relatório da semana.</p>}
            {learning && Object.entries(learning.quizAccuracyByCategory).map(([k, v]) => (
              <div key={k}>
                <p className="text-sm">{k} <span className="mc-num" style={{ fontSize: 12 }}>{v}</span>%</p>
                <div className="mc-bar"><div className="mc-bar-fill" style={{ width: `${v}%` }} /></div>
              </div>
            ))}
            {learning && (
              <p className="text-sm">
                Palavras <span className="mc-num" style={{ fontSize: 12 }}>{learning.wordsMastered}</span>
                {' · '}Reflexões <span className="mc-num" style={{ fontSize: 12 }}>{learning.reflections}</span>
                {' · '}Guardou <span className="mc-num" style={{ fontSize: 12 }}>{learning.savingsRatePct}</span>%
              </p>
            )}
          </div>
        )}
        {shownTab === 'historias' && (
          <div className="space-y-2">
            {(Object.keys(village.npcs) as NpcId[]).map((id) => {
              const n = village.npcs[id];
              const q = NPC_QUESTS[id][Math.max(0, n.quest.chapter - 1)];
              const nextQ = NPC_QUESTS[id][n.quest.chapter] || NPC_QUESTS[id][0];
              const name = NPC_LABEL[id] || id;
              return (
                <div key={id} className="mc-card p-3">
                  <p className="text-sm font-bold">{name} · {FRIEND_TIER_NAME[n.tier] || 'Desconhecido'}</p>
                  {n.quest.chapter > 0 && q && <p className="text-sm mc-good">Feito: {q.title}</p>}
                  {nextQ && n.quest.chapter < 5 && (
                    n.tier < nextQ.chapter
                      ? <p className="text-sm">Próximo pedido: falta ser {FRIEND_TIER_NAME[nextQ.chapter] || 'amigo'}.</p>
                      : <p className="text-sm">{nextQ.ask}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </ChildSheet>
  );
};

export default Torre;
