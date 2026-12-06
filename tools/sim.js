// Runs CPU-vs-CPU battles to smoke-test the engine and get rough balance numbers.
// usage: node tools/sim.js [games]
const { newGame, runCpu, randomTeam } = require('../src/engine');
const { fighters } = require('../src/data');

const N = Number(process.argv[2] || 200);
const wins = {}, games = {};
let turns = 0, draws = 0, pveClears = 0;
const PVE = Math.max(20, Math.floor(N / 10));

for (let g = 0; g < N; g++) {
  const t0 = randomTeam(6), t1 = randomTeam(6, t0.map((t) => t.fid));
  let st = newGame({ mode: 'pvp', names: ['A', 'B'], teams: [t0, t1] });
  st.sides.forEach((s) => { s.isCpu = true; });
  let guard = 0;
  while (st.phase === 'plan' && guard++ < 3000) st = runCpu(st, st.active);
  if (st.phase !== 'over') throw new Error('Game did not finish');
  turns += st.turn;
  if (st.winner === -1) { draws++; continue; }
  for (const [i, t] of [t0, t1].entries()) for (const { fid } of t) {
    games[fid] = (games[fid] || 0) + 1;
    if (st.winner === i) wins[fid] = (wins[fid] || 0) + 1;
  }
}

for (let g = 0; g < PVE; g++) {
  let st = newGame({ mode: 'pve', names: ['P'], teams: [randomTeam(6)], difficulty: 'normal' });
  let guard = 0;
  while (st.phase === 'plan' && guard++ < 3000) st = runCpu(st, st.active);
  if (st.phase !== 'over') throw new Error('PvE did not finish');
  if (st.winner === 0) pveClears++;
}

console.log(`${N} PvP games, avg ${(turns / N).toFixed(1)} turns, ${draws} draws`);
console.log(`PvE (CPU player, normal): cleared ${pveClears}/${PVE}`);
const rows = Object.keys(fighters).map((f) => [fighters[f].name, ((wins[f] || 0) / (games[f] || 1)) * 100, games[f] || 0]).sort((a, b) => b[1] - a[1]);
for (const [n, w, gm] of rows) console.log(`${n.padEnd(12)} ${w.toFixed(0).padStart(3)}%  (${gm})`);
