// O dia do Achado no painel do pai: a peça, cada pergunta com o que ele fez, a placa e as voltas.
// Tudo vem do documento do dia (services/achado/record.ts); nada aqui gera ou troca o dia dele.
import React, { useState } from 'react';
import { CheckCircle, Clock } from 'lucide-react';
import { FINDS } from '../../data/achados';
import { visitOf } from '../../services/achado/museum';
import { revOf, type AchadoDay } from '../../services/achado/record';
import { SKILLS } from '../../services/answers/skills';

const FROM: Record<string, string> = { achado: '', volta: 'erro antigo', sonda: 'um degrau acima' };
const PLACE: Record<string, string> = { sitio: 'Sítio', observatorio: 'Observatório', ruinas: 'Ruínas', invencoes: 'Oficina', misturas: 'Laboratório', fogueira: 'Fogueira' };
const secs = (ms: number): string => `${Math.round(ms / 1000)} s`;

const AchadoDayCard: React.FC<{ label: string; date: string; day: AchadoDay; resumeLog?: { question: number }[] }> = ({ label, date, day, resumeLog }) => {
  const [open, setOpen] = useState(false);
  const base = FINDS.find((f) => f.id === day.find);
  const find = base && visitOf(base, day.visit ?? 0);
  const fixed = find && day.rev && revOf(find) !== day.rev;
  const total = day.plan.length || 8;
  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-5" data-testid="achado-dia">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">{label} · {date.split('-').reverse().join('/')}</p>
          <h3 className="text-lg font-bold text-gray-900">Achado: {find?.name ?? day.name ?? day.find}{day.angle ? ` · ${day.angle}` : ''}</h3>
          <p className="text-sm text-gray-500">{find ? PLACE[find.place] : ''} · {total} perguntas{day.guess !== undefined && find ? ` · palpite: ${find.mystery.options[day.guess]?.text ?? '—'}${day.guess === find.mystery.right ? ' (certo)' : ''}` : ''}</p>
        </div>
        {day.completed ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-3 py-1 text-sm font-semibold text-green-800" title="certas de primeira">
            <CheckCircle className="w-4 h-4" /> {day.score}/{day.totalQuestions}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-800">
            <Clock className="w-4 h-4" /> {day.items.length >= total ? 'parou na placa' : `parou na ${day.items.length + 1}ª`}
          </span>
        )}
      </div>

      <div className="mb-3 rounded-xl bg-gray-50 p-3 text-sm">
        {day.completed && <p className="text-gray-600">+{day.xpEarned} XP · +{day.goldEarned} gold · {(day.seconds ?? 0) < 60 ? 'menos de 1 min' : `${Math.round((day.seconds ?? 0) / 60)} min`}</p>}
        {day.plaqueAsk && <p className="mt-2 font-semibold text-gray-800">Placa: {day.plaqueAsk}</p>}
        <p className="mt-1 text-gray-700 italic">{day.reflection ? `"${day.reflection}"` : 'Ainda não escreveu.'}</p>
        {(day.resumes ?? 0) > 0 && (
          <p className="mt-2 text-amber-700">
            Saiu e voltou {day.resumes} {day.resumes === 1 ? 'vez' : 'vezes'}
            {resumeLog?.length ? ` (${resumeLog.map((r) => (r.question > total ? 'na placa' : `na ${r.question}ª pergunta`)).join(', ')})` : ''}. O que já tinha respondido ficou valendo, inclusive erro.
          </p>
        )}
        {fixed && <p className="mt-2 text-gray-500">O texto deste achado foi corrigido depois deste dia.</p>}
      </div>

      {open && (
        <ol className="mb-3 list-decimal pl-5 space-y-2 text-sm text-gray-800">
          {day.steps.map((s, i) => {
            const it = day.items[i];
            const skill = SKILLS[s.skill];
            return (
              <li key={i}>
                <span>{it?.q ?? s.q}</span>
                <span className="block text-xs text-gray-500">
                  {skill ? skill.rule : s.skill} · dificuldade {s.d}{FROM[s.from] ? ` · ${FROM[s.from]}` : ''}
                </span>
                {it ? (
                  <span className={`block text-xs font-semibold ${it.ok ? 'text-green-700' : 'text-amber-700'}`}>
                    {it.ok ? `Certa de primeira (${secs(it.ms)})` : `Errou e consertou: marcou "${it.opts[it.pick] ?? '—'}" (${secs(it.ms)})`}
                    {it.trap ? <span className="block font-normal text-gray-600">{it.trap}</span> : null}
                  </span>
                ) : <span className="block text-xs text-gray-400">Ainda não respondeu.</span>}
              </li>
            );
          })}
        </ol>
      )}
      <button type="button" onClick={() => setOpen(!open)} className="px-4 py-2 rounded-xl bg-gray-100 text-gray-700 font-semibold hover:bg-gray-200">
        {open ? 'Esconder' : 'Ver as perguntas'}
      </button>
    </div>
  );
};

export default AchadoDayCard;
