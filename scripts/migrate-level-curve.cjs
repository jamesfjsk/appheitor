// Uso: node scripts/migrate-level-curve.cjs --uid <uid> [--apply]
// Curva nova de 08/12/2026 (src/utils/levelSystem.ts): 10 * (L - 1) * (L + 2), teto 100.
// A antiga era 5 * (L - 1) * (L + 10), teto 40. Sem migrar, quem tinha XP na curva antiga CAI de nível
// (o Heitor iria do 40 para o 30). Este script leva o XP para a mesma posição na curva nova:
//   XP novo = XP do nível atual na curva nova + o que ele tinha acima desse nível na antiga,
//   sem passar do próximo nível (fica com a barra quase cheia e sobe na próxima conquista).
// RODAR ANTES DE PUBLICAR A CURVA NOVA: na curva antiga o XP maior continua dando o mesmo nível (teto 40).
// Sem --apply é só leitura. Com --apply grava progress.{totalXP, level} e uma linha em xpAdjustments.
const { connect, parseArgs } = require('./lib/firestore-rest.cjs');

const oldXP = (L) => (L <= 1 ? 0 : 5 * (Math.min(40, L) - 1) * (Math.min(40, L) + 10));
const oldLevel = (xp) => { let L = 1; while (L < 40 && xp >= oldXP(L + 1)) L++; return L; };
const newXP = (L) => (L <= 1 ? 0 : 10 * (Math.min(100, L) - 1) * (Math.min(100, L) + 2));
const newLevel = (xp) => { let L = 1; while (L < 100 && xp >= newXP(L + 1)) L++; return L; };

(async () => {
  const args = parseArgs();
  const uid = args.uid;
  if (!uid || typeof uid !== 'string') throw new Error('Passe --uid <uid do filho>');
  const api = await connect();
  const row = await api.get(`progress/${uid}`);
  if (!row) throw new Error(`progress/${uid} não existe`);
  // Uma vez por conta: rodar de novo leria o XP já migrado como curva antiga e daria XP a mais.
  const done = (await api.queryAll('xpAdjustments', 'userId', uid)).filter((d) => d.data && d.data.source === 'level_curve_migration');
  if (done.length) {
    console.log(`uid ${uid}: já migrado em ${done[0].data.createdAt} (${done[0].data.before} → ${done[0].data.after} XP). Nada a fazer.`);
    return;
  }
  const xp = Number(row.data.totalXP) || 0;
  const level = oldLevel(xp);
  const over = xp - oldXP(level);
  const step = newXP(level + 1) - newXP(level);
  const target = newXP(level) + Math.min(over, Math.max(0, step - 1));
  console.log(`uid ${uid}`);
  console.log(`  hoje: ${xp} XP = nível ${level} na curva antiga (${over} XP acima do nível)`);
  console.log(`  sem migrar, na curva nova: nível ${newLevel(xp)}`);
  if (target <= xp) {
    console.log(`  nada a fazer: ${xp} XP já dá nível ${newLevel(xp)} na curva nova (>= ${level})`);
    return;
  }
  console.log(`  depois: ${target} XP = nível ${newLevel(target)} na curva nova (+${target - xp} XP; faltam ${newXP(newLevel(target) + 1) - target} para o próximo)`);
  if (!args.apply) {
    console.log('  dry-run: rode com --apply para gravar');
    return;
  }
  // Date (não texto): vira Timestamp no Firestore. Texto aqui quebrou o login em 08/12 (o app chama .toDate()).
  const now = new Date();
  await api.patch(`progress/${uid}`, { totalXP: target, level: newLevel(target), updatedAt: now }, ['totalXP', 'level', 'updatedAt']);
  await api.create('xpAdjustments', {
    userId: uid,
    amount: target - xp,
    reason: `Curva de nível nova (teto 100): mantém o nível ${level} da curva antiga`,
    source: 'level_curve_migration',
    before: xp,
    after: target,
    createdAt: now,
  });
  console.log('  gravado');
})().catch((e) => { console.error(e); process.exit(1); });
