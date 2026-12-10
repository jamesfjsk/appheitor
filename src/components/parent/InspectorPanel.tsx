// Painel do pai: os casos do Inspetor da Vila (docs/LABORATORIO.md).
// O pai dá duas notas, o tamanho do problema e a força da explicação. O gold cai no envelope de sábado.
import React, { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';
import { BONUS_CAP, EXPLAIN_LABEL, IMPACT_LABEL, INSPECTOR_RANKS, KIND, KINDS, REPEATS, ROUND_GOLD, ROUNDS, SALARY_CASES, SHIPPED_GOLD, type CaseKind } from '../../config/inspetor';
import {
  approveCase, askAboutCase, hireInspector, keepCase, openCaseForChild, pauseInspector, shipCase, subscribeCases, subscribeInspector, type InspectorState,
} from '../../services/casesService';
import {
  approvedIn, asksOf, caseGold, casesToWork, clueCounts, cluesOf, countCases, envelopeGold, goldOf, nextInspectorRank, paydayFor, rankDef, roundOf, settleCase, strength, weekOf,
  type CaseStatus, type Grade, type VillageCase,
} from '../../services/village/cases';
import { getTodayBrazil } from '../../utils/clock';
import { useShot } from '../hero/lab/Polaroid';

const CARD = 'bg-white rounded-2xl border border-gray-200 p-6';
const FIELD = 'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900';
const MAIN = 'min-h-[44px] rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50';
const SIDE = 'min-h-[44px] rounded-xl border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50';
const STATUS: Record<CaseStatus, string> = { enviado: 'Para você analisar', pergunta: 'Esperando a resposta dele', aprovado: 'Aprovado, falta entrar no jogo', entrou: 'Entrou no jogo', guardado: 'Guardado' };
const ORDER: CaseStatus[] = ['enviado', 'pergunta', 'aprovado', 'entrou', 'guardado'];
const br = (d: string): string => d.split('-').reverse().slice(0, 2).join('/');

/** O primeiro caso sugerido: o atalho da prova, como trabalho de investigação e sem bronca. */
const FIRST = {
  kind: 'atalho' as CaseKind,
  clue: 'Na prova, a resposta certa ficava quase sempre no mesmo lugar. Dava para acertar sem ler.',
  ask: 'Já foi corrigido. Você tinha percebido? Como descobriu? E como evitar isso em outra parte do jogo?',
};

const Shot: React.FC<{ c: VillageCase }> = ({ c }) => {
  const src = useShot(c);
  if (!c.where) return null;
  return (
    <figure>
      {src && (
        <a href={src} target="_blank" rel="noopener noreferrer" className="relative block overflow-hidden rounded-lg border border-gray-200" aria-label="Abrir a foto inteira">
          <img src={src} alt={`Tela ${c.where.place}`} className="block w-full" />
          <span className="pointer-events-none absolute h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-red-500 shadow-[0_0_0_2px_#fff]" style={{ left: `${c.where.x * 100}%`, top: `${c.where.y * 100}%` }} />
        </a>
      )}
      <figcaption className="mt-1 text-xs text-gray-600">{c.where.place}, tela {c.where.screen}</figcaption>
    </figure>
  );
};

const Scale: React.FC<{ title: string; labels: readonly string[]; value: Grade; hint?: Grade; onPick: (g: Grade) => void }> = ({ title, labels, value, hint, onPick }) => (
  <fieldset>
    <legend className="mb-1 text-sm font-semibold text-gray-900">{title}</legend>
    <div className="grid gap-2 sm:grid-cols-3">
      {([1, 2, 3] as Grade[]).map((g) => (
        <button
          key={g} type="button" aria-pressed={value === g} onClick={() => onPick(g)}
          className={`min-h-[44px] rounded-lg border px-3 py-2 text-left text-sm ${value === g ? 'border-blue-600 bg-blue-50 font-semibold text-blue-800' : 'border-gray-300 text-gray-700 hover:bg-gray-50'}`}
        >
          {labels[g]}{hint === g && <span className="block text-xs font-normal text-gray-600">sugestão do sistema</span>}
        </button>
      ))}
    </div>
  </fieldset>
);

const CaseCard: React.FC<{ uid: string; c: VillageCase; all: VillageCase[]; state: InspectorState | null; openNow: boolean }> = ({ uid, c, all, state, openNow }) => {
  const [open, setOpen] = useState(openNow);
  const guess = Math.max(1, strength(c)) as Grade;
  const [impact, setImpact] = useState<Grade>(2);
  const [explain, setExplain] = useState<Grade>(guess);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => setExplain(guess), [guess]);

  const run = (fn: () => Promise<unknown>, ok: string): void => {
    setBusy(true);
    void fn()
      .then((rose) => { toast.success(typeof rose === 'string' ? `${ok} Ele virou ${rankDef(rose as InspectorState['rank']).name}.` : ok); setText(''); })
      .catch((e: unknown) => toast.error(e instanceof Error ? e.message : 'Não deu certo.'))
      .finally(() => setBusy(false));
  };
  const gold = caseGold(c.kind, impact, explain);
  const toJudge = c.status === 'enviado' || c.status === 'pergunta';
  const after = all.map((x) => (x.id === c.id ? { ...x, status: 'aprovado' as const, review: { impact, explain, gold: 0, at: '', payday: '' } } : x));
  const pay = state && toJudge ? settleCase(state.envelopes, c, after, gold, state.rank, false, getTodayBrazil()) : null;
  const fits = (pay?.added ?? 0) + (pay?.round ?? 0);
  const round = ROUNDS.find((r) => r.id === c.round);

  return (
    <li className="py-3">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-[44px] w-full items-center gap-3 text-left">
        <img src={KIND[c.kind].icon} alt="" className="h-9 w-9 object-contain" style={{ imageRendering: 'pixelated' }} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-gray-900">{c.clues.viu}</span>
          <span className="block text-xs text-gray-600">{round ? <b className="text-amber-800">Ronda: {round.title}</b> : KIND[c.kind].label}{c.where ? `, ${c.where.place}` : ''}, {br(c.createdOn)}{c.review ? `, ${goldOf(c)} gold` : ''}</span>
        </span>
        <span aria-hidden className="text-gray-500">{open ? '−' : '+'}</span>
      </button>

      {open && (
        <div className={c.where ? 'mt-3 grid gap-5 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]' : 'mt-3 max-w-2xl md:pl-12'}>
          {c.where && <div className="space-y-3">
            <Shot c={c} />
            {c.where?.errors?.length ? (
              <details className="text-xs text-gray-700"><summary className="cursor-pointer font-semibold">Erros que o sistema viu</summary><ul className="mt-1 list-disc space-y-1 pl-4">{c.where.errors.map((e, i) => <li key={i} className="break-words">{e}</li>)}</ul></details>
            ) : null}
          </div>}
          <div className="space-y-4">
            <dl className="space-y-2">
              {cluesOf(c).map((k) => (c.clues[k] ? (
                <div key={k}>
                  <dt className="text-xs font-semibold text-gray-600">{asksOf(c)[k]}</dt>
                  <dd className="whitespace-pre-wrap break-words text-sm text-gray-900">{c.clues[k]}{!clueCounts(c.clues[k]) && <span className="text-gray-600"> (curto demais para contar)</span>}</dd>
                </div>
              ) : null))}
              {c.repeats && <div><dt className="text-xs font-semibold text-gray-600">Acontece</dt><dd className="text-sm text-gray-900">{REPEATS.find((r) => r.id === c.repeats)?.label}</dd></div>}
              {c.talk?.map((t, i) => (
                <div key={i}><dt className="text-xs font-semibold text-blue-700">Você: {t.q}</dt><dd className="whitespace-pre-wrap text-sm text-gray-900">{t.a ?? 'Ainda sem resposta.'}</dd></div>
              ))}
            </dl>

            {toJudge && (
              <>
                <Scale title="Tamanho do problema" labels={IMPACT_LABEL} value={impact} onPick={setImpact} />
                <Scale title="Força da explicação" labels={EXPLAIN_LABEL} value={explain} hint={guess} onPick={setExplain} />
              </>
            )}
            {(toJudge || c.status === 'aprovado') && (
              <label className="block text-sm font-semibold text-gray-900">
                {toJudge ? 'Recado para ele, ou a sua pergunta' : 'O que mudou por causa dele'}
                <textarea className={`${FIELD} mt-1 font-normal`} rows={2} maxLength={300} value={text} onChange={(e) => setText(e.target.value)} />
              </label>
            )}
            {toJudge && (
              <div className="flex flex-wrap gap-2">
                <button type="button" className={MAIN} disabled={busy || !state} onClick={() => run(() => approveCase(uid, c, all, impact, explain, text), 'Aprovado. O gold foi para o envelope.')}>Aprovar por {fits} gold</button>
                <button type="button" className={SIDE} disabled={busy || text.trim().length < 5 || c.status === 'pergunta'} onClick={() => run(() => askAboutCase(c, text), 'Pergunta enviada.')}>Perguntar</button>
                <button type="button" className={SIDE} disabled={busy || text.trim().length < 5} onClick={() => run(() => keepCase(c, text), 'Guardado, com o seu motivo.')}>Guardar sem mudar</button>
                {pay && pay.added < gold && <p className="w-full text-xs text-gray-600">O caso valeria {gold}, mas o extra da semana tem limite de {BONUS_CAP}.</p>}
                {pay && pay.round > 0 && <p className="w-full text-xs text-gray-600">Inclui {pay.round} da ronda da semana.</p>}
                {pay && pay.salary > 0 && <p className="w-full text-xs font-semibold text-green-800">Com este, ele completa {SALARY_CASES} casos na semana e ganha também o salário de {pay.salary} gold.</p>}
                {pay && weekOf(c) <= getTodayBrazil() && <p className="w-full text-xs text-gray-600">Ele mandou na semana paga em {br(weekOf(c))}. Conta para aquela semana.</p>}
                {text.trim().length < 5 && <p className="w-full text-xs text-gray-600">Para perguntar ou guardar, escreva no recado.</p>}
              </div>
            )}
            {c.status === 'aprovado' && (
              <button type="button" className={MAIN} disabled={busy || !state} onClick={() => run(() => shipCase(uid, c, all, text), 'Ele vai ver a cena quando abrir o Laboratório.')}>Já está no jogo (+{SHIPPED_GOLD} gold)</button>
            )}
            {(c.review?.note || c.kept) && <p className="text-sm text-gray-700">Seu recado: {c.review?.note ?? c.kept}</p>}
            {c.shipped?.note && <p className="text-sm text-gray-700">O que mudou: {c.shipped.note}</p>}
          </div>
        </div>
      )}
    </li>
  );
};

const NewCase: React.FC<{ uid: string; first: boolean }> = ({ uid, first }) => {
  const [kind, setKind] = useState<CaseKind>(FIRST.kind);
  const [clue, setClue] = useState(first ? FIRST.clue : '');
  const [ask, setAsk] = useState(first ? FIRST.ask : '');
  const [busy, setBusy] = useState(false);
  const send = (): void => {
    setBusy(true);
    void openCaseForChild(uid, kind, clue, ask)
      .then(() => { toast.success('O caso está no mural dele.'); setClue(''); setAsk(''); })
      .catch((e: unknown) => toast.error(e instanceof Error ? e.message : 'Não deu certo.'))
      .finally(() => setBusy(false));
  };
  return (
    <details className={CARD} open={first}>
      <summary className="cursor-pointer text-lg font-bold text-gray-900">Passar um caso para ele investigar</summary>
      <div className="mt-3 space-y-3">
        {first && <p className="text-sm text-gray-600">Sugestão de primeiro caso: o atalho da prova. Mude o texto como quiser.</p>}
        <select aria-label="Tipo do caso" className={FIELD} value={kind} onChange={(e) => setKind(e.target.value as CaseKind)}>{KINDS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}</select>
        <label className="block text-sm font-semibold text-gray-900">O que aconteceu<textarea className={`${FIELD} mt-1 font-normal`} rows={2} maxLength={300} value={clue} onChange={(e) => setClue(e.target.value)} /></label>
        <label className="block text-sm font-semibold text-gray-900">A sua pergunta<textarea className={`${FIELD} mt-1 font-normal`} rows={3} maxLength={300} value={ask} onChange={(e) => setAsk(e.target.value)} /></label>
        <button type="button" className={MAIN} disabled={busy || clue.trim().length < 8 || ask.trim().length < 5} onClick={send}>Pôr no mural</button>
      </div>
    </details>
  );
};

const InspectorPanel: React.FC = () => {
  const { childUid } = useAuth();
  const [state, setState] = useState<InspectorState | null | undefined>(undefined);
  const [cases, setCases] = useState<VillageCase[] | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const today = getTodayBrazil();
  useEffect(() => {
    if (!childUid) return undefined;
    const a = subscribeInspector(childUid, setState);
    const b = subscribeCases(childUid, setCases);
    return () => { a(); b(); };
  }, [childUid]);
  const groups = useMemo(() => ORDER.map((s) => ({ s, list: (cases ?? []).filter((c) => c.status === s).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)) })).filter((g) => g.list.length), [cases]);

  if (!childUid) return <p className="text-sm text-gray-600">Sem criança ligada a este painel.</p>;
  if (state === undefined || !cases) return <p className="text-sm text-gray-600">Carregando…</p>;

  const run = (fn: () => Promise<unknown>, ok: string): void => {
    setBusy(true);
    void fn().then(() => toast.success(ok)).catch((e: unknown) => toast.error(e instanceof Error ? e.message : 'Não deu certo.')).finally(() => setBusy(false));
  };
  const n = countCases(cases);
  const next = state ? nextInspectorRank(state.rank) : null;
  const env = state?.envelopes[paydayFor(today)];
  const work = casesToWork(cases);

  return (
    <div className="space-y-6">
      {!state ? (
        <section className={`${CARD} space-y-3`}>
          <h3 className="text-lg font-bold text-gray-900">Inspetor da Vila</h3>
          <p className="max-w-prose text-sm text-gray-700">
            O trabalho de quem faz o jogo melhorar. Ele ganha uma lupa, marca na tela o que quebrou, cansa ou confunde, e explica. Você analisa aqui.
            Com {SALARY_CASES} casos aprovados na semana, ele recebe o salário no sábado. Cada caso soma um extra, e a ronda da semana soma {ROUND_GOLD}. Vale o dia em que ele mandou, não o dia em que você aprovou.
          </p>
          <button type="button" className={MAIN} disabled={busy} onClick={() => run(() => hireInspector(childUid, today), 'Contratado. O contrato espera a assinatura dele no Laboratório.')}>{cases.length ? 'Voltar a contratar' : 'Contratar'}</button>
          <table className="w-full max-w-lg text-left text-sm text-gray-800">
            <thead><tr className="text-xs text-gray-600"><th className="py-1 font-semibold">Título</th><th className="font-semibold">Salário por semana</th><th className="font-semibold">Casos aprovados</th></tr></thead>
            <tbody>{INSPECTOR_RANKS.map((r) => <tr key={r.id} className="border-t border-gray-100"><td className="py-1">{r.name}</td><td>{r.salary} gold</td><td>{r.need.approved}</td></tr>)}</tbody>
          </table>
        </section>
      ) : (
        <section className={CARD}>
          <div className="flex flex-wrap items-center gap-4">
            <img src={rankDef(state.rank).badge} alt="" className="h-14 w-14 object-contain" style={{ imageRendering: 'pixelated' }} />
            <div className="min-w-0 flex-1">
              <h3 className="text-lg font-bold text-gray-900">{rankDef(state.rank).name}</h3>
              <p className="text-sm text-gray-700">Salário de {rankDef(state.rank).salary} gold: {Math.min(SALARY_CASES, approvedIn(cases, paydayFor(today)))} de {SALARY_CASES} casos aprovados nesta semana. {env ? `O envelope de ${br(paydayFor(today))} está com ${envelopeGold(env)} gold.` : `O envelope de ${br(paydayFor(today))} está vazio.`}</p>
              {next && <p className="text-sm text-gray-700">Para {next.name}: {n.approved} de {next.need.approved} aprovados, {n.explained} de {next.need.explained} bem explicados{next.need.shipped ? `, ${n.shipped} de ${next.need.shipped} no jogo` : ''}.</p>}
              <p className="text-sm text-gray-700">Ronda desta semana: {roundOf(today).ask}</p>
            </div>
            <button type="button" className={SIDE} disabled={busy} onClick={() => run(() => pauseInspector(childUid), 'Em pausa. Os casos e o título ficam guardados.')}>Pausar</button>
          </div>
        </section>
      )}

      {groups.map(({ s, list }) => (
        <section key={s} className={CARD}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-bold text-gray-900">{STATUS[s]} <span className="font-normal text-gray-600">{list.length}</span></h3>
            {s === 'aprovado' && <button type="button" className={SIDE} onClick={() => run(() => navigator.clipboard.writeText(work), 'Lista copiada. É só colar para quem for consertar.')}>Copiar a lista de conserto</button>}
          </div>
          <ul className="divide-y divide-gray-100">{list.map((c, i) => <CaseCard key={c.id} uid={childUid} c={c} all={cases} state={state} openNow={s === 'enviado' && i === 0} />)}</ul>
        </section>
      ))}

      {state && <NewCase key={cases.length ? 'mais' : 'primeiro'} uid={childUid} first={!cases.length} />}
    </div>
  );
};

export default InspectorPanel;
