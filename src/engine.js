// SSBU IF battle engine — server-authoritative.
// A turn: the active player locks in a plan (moves/swap + one action per fighter). Resolution then plays
// as an ordered timeline of steps: all movement first, then each lane 1 → 5 acts (attack, skill or Final Smash).
const { fighters, assists, bosses: BOSSES, HP_SCALE, TYPE_BONUS, formOf } = require('./data');
const { pattern, OFF, DIR } = require('../public/patterns');

const COLS = 5;
const POW = { attack: 100, partner: 90, huge: 260, arrows: 190, all: 140, lane3: 180 };
const METER = { hit: 6, adv: 3, overkill: 5, hurt: 3, brk: 8, combo: 3, max: 300, fs: 100, secondStart: 25 };
const FS_COOLDOWN = 2; // can't Final Smash on back-to-back turns
const ADV = { Attack: 'Grab', Grab: 'Shield', Shield: 'Attack' };
const PVE_GAUGE = 4;

const rnd = () => Math.random();
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const clone = (o) => JSON.parse(JSON.stringify(o));
const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------- setup ----------
// max HP and base stats for a fighter (in a given form) with a Spirit
function calcStats(fid, form, aid, scale) {
  const f = formOf(fid, form);
  const a = assists[aid] || null;
  const tb = a && a.type === f.type ? TYPE_BONUS : 1;
  const add = (k) => (a ? Math.round(a[k] * tb) : 0);
  const sb = a && a.series === f.series;
  const bulk = a && a.effect === 'bulk' ? (sb ? 1.25 : 1.15) : 1;
  return {
    maxHp: Math.round((f.hp + add('hp')) * HP_SCALE * scale * bulk),
    base: {
      patk: (f.patk + add('patk')) * scale, pdef: (f.pdef + add('pdef')) * scale,
      satk: (f.satk + add('satk')) * scale, sdef: (f.sdef + add('sdef')) * scale,
    },
  };
}
function makeUnit(st, fid, aid, side, scale = 1, startForm = null, skin = null) {
  const fd = fighters[fid];
  const form = fd.forms ? (fd.forms[startForm] ? startForm : fd.startForm) : null;
  const f = formOf(fid, form);
  const a = assists[aid] || null;
  const sb = a && a.series === f.series;
  const { maxHp, base } = calcStats(fid, form, aid, scale);
  return {
    uid: 'u' + (++st.uidSeq), fid, form, skin: fd.skins && fd.skins.some((x) => x.id === skin) ? skin : null, scale, aid: a ? aid : null, fx: a ? a.effect : null, side,
    maxHp, hp: maxHp,
    base,
    cd: a && a.effect === 'cd_reduce' && sb ? 0 : f.skill.startCd, fsCd: 0, gauge: 0,
    statuses: {}, mods: [], breakCount: f.break, ko: false,
    guards: [], next: {}, timed: {},
    assistUsed: false, guileReady: true, guileCd: 0, lynUsed: false,
    hylianBlocked: false, metroidOn: null, c4: null, echo: null,
  };
}

function makeSide(st, name, team, side, opts = {}) {
  const units = {}, order = [];
  for (const t of team) {
    const u = makeUnit(st, t.fid, t.aid, side, opts.scale || 1, t.form, t.skin);
    units[u.uid] = u; order.push(u.uid);
  }
  const slots = [null, null, null, null, null];
  const place = opts.placement || [0, 2, 4];
  order.slice(0, 3).forEach((uid, i) => { slots[place[i]] = uid; });
  return { name, slots, bench: order.slice(3), units, meter: 0, swapCd: 0, turnNo: 0, isCpu: !!opts.isCpu, stacks: {}, actions: {} };
}

function validateTeam(team) {
  if (!Array.isArray(team) || team.length < 3 || team.length > 6) return 'Pick 3 to 6 fighters.';
  const seenF = new Set(), seenA = new Set();
  for (const t of team) {
    if (!fighters[t.fid]) return 'Unknown fighter.';
    if (seenF.has(t.fid)) return 'Each fighter can only be picked once.';
    if (t.form && !(fighters[t.fid].forms && fighters[t.fid].forms[t.form])) return 'Unknown starting form.';
    if (t.skin && !(fighters[t.fid].skins || []).some((x) => x.id === t.skin)) return 'Unknown costume.';
    seenF.add(t.fid);
    if (t.aid) {
      if (!assists[t.aid]) return 'Unknown Spirit.';
      if (seenA.has(t.aid)) return 'Each Spirit can only be used once per team.';
      seenA.add(t.aid);
    }
  }
  return null;
}

function randomTeam(n, excludeF = []) {
  const fids = shuffle(Object.keys(fighters).filter((f) => !excludeF.includes(f))).slice(0, n);
  const aids = shuffle(Object.keys(assists));
  return fids.map((fid, i) => {
    const sk = fighters[fid].skins || [];
    return { fid, aid: aids[i], skin: sk.length && Math.random() < 0.35 ? sk[Math.floor(Math.random() * sk.length)].id : null };
  });
}

function newGame({ mode, names, teams, placements, difficulty, rushOrder, rushStart }) {
  const st = {
    mode, turn: 1, active: 0, phase: 'plan', winner: null, uidSeq: 0,
    sides: [], log: [], timeline: [], cur: null, stats: {}, wave: 0, waves: mode === 'pve' ? 3 : 0, difficulty: difficulty || 'normal',
  };
  if (mode === 'pve' && difficulty === 'rush') { // Boss Rush: every boss in a random order; the boss AI gets sharper each fight
    st.rush = true; st.rushOrder = rushOrder || shuffle(Object.keys(BOSSES)); st.levelBoost = rushStart || 0; st.waves = st.rushOrder.length; st.bossesBeaten = 0; // rushOrder/rushStart: test hooks
  }
  CUR = st;
  st.sides.push(makeSide(st, names[0], teams[0], 0, { placement: placements && placements[0] }));
  if (mode === 'pve') {
    st.sides.push(makeSide(st, 'Wave 1', [], 1, { isCpu: true }));
    spawnWave(st);
    st.newWave = false;
    st.active = 0;
  } else {
    st.sides.push(makeSide(st, names[1], teams[1], 1, { placement: placements && placements[1] }));
    st.active = rnd() < 0.5 ? 0 : 1;
    const second = st.sides[1 - st.active];
    second.meter = METER.secondStart;
    step(st, 'info', null, 'Battle start');
    log(st, `${st.sides[st.active].name} goes first. ${second.name} starts with ${METER.secondStart}% Smash Meter.`);
    endStep(st);
    battleStartAssists(st, 0); battleStartAssists(st, 1);
  }
  startTurn(st);
  if (st.cur) endStep(st);
  CUR = null; delete st.spPending;
  return st;
}

function spawnWave(st) {
  st.wave++;
  const bossChance = { normal: 0.5, hard: 0.75 }[st.difficulty] || 0;
  if (st.rush || (st.wave === st.waves && rnd() < bossChance)) return spawnBoss(st, st.rush ? st.rushOrder[st.wave - 1] : pick(Object.keys(BOSSES)));
  const scales = { easy: [0.75, 0.85, 0.95], normal: [0.8, 0.9, 1.0], hard: [0.95, 1.05, 1.15] }[st.difficulty] || [0.8, 0.9, 1.0];
  const scale = scales[st.wave - 1];
  const exclude = Object.values(st.sides[0].units).map((u) => u.fid);
  const team = randomTeam(3, exclude);
  st.sides[1] = makeSide(st, `Wave ${st.wave}`, team, 1, { isCpu: true, scale, placement: shuffle([0, 1, 2, 3, 4]).slice(0, 3) });
  st.newWave = true;
  for (const u of Object.values(st.sides[0].units)) u.echo = null; // multi-turn Final Smashes don't carry into the next wave
  step(st, 'wave', null, `Wave ${st.wave}`);
  log(st, `— Wave ${st.wave} of ${st.waves}: ${team.map((t) => fighters[t.fid].name).join(', ')} —`);
  endStep(st);
  battleStartAssists(st, 0); battleStartAssists(st, 1);
}

function battleStartAssists(st, side) {
  for (const u of allAlive(st, side)) {
    if (hasAssist(u, 'weaken_start')) {
      const foes = allAlive(st, 1 - side).filter((x) => onField(st, x));
      const picks = shuffle(foes).slice(0, bonus(u) ? 2 : 1);
      if (picks.length) {
        step(st, 'assist', u, SN(u));
        picks.forEach((t) => { ['patk', 'pdef', 'satk', 'sdef'].forEach((k) => t.mods.push({ stat: k, mult: 0.8, turns: 3 })); ev(st, { t: 'status', uid: t.uid, s: 'weak' }); });
        log(st, `${SN(u)} weakens ${picks.map(name).join(' and ')}!`);
        endStep(st);
      }
    }
    if (hasAssist(u, 'nightmare')) {
      step(st, 'assist', u, SN(u));
      const m = bonus(u) ? 0.7 : 0.8;
      allAlive(st, 1 - side).forEach((t) => { t.mods.push({ stat: 'patk', mult: m, turns: 2 }, { stat: 'satk', mult: m, turns: 2 }); ev(st, { t: 'status', uid: t.uid, s: 'dark' }); });
      log(st, `${SN(u)} darkens the stage! Enemies deal ${Math.round((1 - m) * 100)}% less damage for 2 turns.`);
      endStep(st);
    }
    if (hasAssist(u, 'shadow')) {
      step(st, 'assist', u, SN(u));
      const n = bonus(u) ? 3 : 2;
      allAlive(st, 1 - side).forEach((t) => { t.cd += n; ev(st, { t: 'status', uid: t.uid, s: 'cd+' + n }); });
      log(st, `${SN(u)} uses Chaos Control! Enemy cooldowns +${n}.`);
      endStep(st);
    }
  }
}

// ---------- timeline ----------
function snapshot(st) {
  return {
    turn: st.turn, active: st.active, wave: st.wave, waves: st.waves, rush: !!st.rush, bossesBeaten: st.bossesBeaten || 0,
    sides: st.sides.map((s) => ({
      name: s.name, boss: s.boss || null, slots: s.slots.slice(), bench: s.bench.slice(), stacks: clone(s.stacks || {}), meter: s.meter, swapCd: s.swapCd, actions: clone(s.actions || {}),
      units: Object.fromEntries(Object.values(s.units).map((u) => [u.uid, {
        uid: u.uid, fid: u.fid, form: u.form, skin: u.skin, aid: u.aid, revealed: !!u.revealed, side: u.side, hp: u.hp, maxHp: u.maxHp, ko: u.ko, statuses: { ...u.statuses },
        breakCount: u.breakCount, cd: u.cd, fsCd: u.fsCd, gauge: u.gauge, timed: clone(u.timed), guards: u.guards.slice(), c4: !!u.c4,
        next: { ...u.next },
        ...(u.boss ? { boss: true, phase: u.phase, intent: u.intent ? { ...u.intent } : null, flying: !!u.flying } : {}),
      }])),
    })),
  };
}
// kind: move | attack | skill | final | combo | effect | assist | turn | wave | info
function step(st, kind, actor, label, extra = {}) {
  const pend = st.spPending; st.spPending = []; // a Spirit named in this step's label belongs to this step
  if (st.cur) endStep(st);
  st.spPending = pend;
  st.cur = { kind, actor: actor ? actor.uid : null, side: actor ? actor.side : null, label: label || '', events: [], logs: [], ...extra };
}
function flushSpirits(st) {
  const p = st.spPending; if (!p || !p.length) return;
  st.spPending = [];
  for (const u of p) spiritEv(st, u);
}
function endStep(st) {
  if (st.cur) flushSpirits(st);
  const c = st.cur; if (!c) return;
  st.cur = null;
  if (!c.events.length && !c.logs.length && !['move', 'turn', 'final'].includes(c.kind)) return;
  c.snap = snapshot(st);
  st.timeline.push(c);
}
function log(st, msg) {
  st.log.push(msg); if (st.log.length > 300) st.log.shift();
  if (!st.cur) step(st, 'info', null, '');
  st.cur.logs.push(msg);
  flushSpirits(st);
}
function ev(st, e) {
  if (!st.cur) step(st, 'info', null, '');
  st.cur.events.push(e);
}

// ---------- helpers ----------
const F = (u) => formOf(u.fid, u.form);
const A = (u) => (u.aid ? assists[u.aid] : null);
const bonus = (u) => { const a = A(u); return !!a && a.series === F(u).series; };
const hasAssist = (u, id) => u.fx === id;
let CUR = null; // state being resolved, so Spirit activations can be announced
function SN(u) {
  if (!u || !u.aid) return 'Spirit';
  if (CUR) (CUR.spPending = CUR.spPending || []).push(u); // announced with the next log line of the current step
  return assists[u.aid].name;
}
function spiritEv(st, u) {
  if (!st.cur) step(st, 'info', null, '');
  u.revealed = true; // the opponent has now seen this Spirit
  if (!st.cur.events.some((e) => e.t === 'spirit' && e.uid === u.uid)) st.cur.events.push({ t: 'spirit', uid: u.uid, aid: u.aid });
  return true;
}
const unitBy = (st, uid) => { for (const s of st.sides) if (s.units[uid]) return s.units[uid]; return null; };
// Team Combo stacks: side.stacks[leaderUid] = [partnerUid, ...]. Partners have no lane of their own.
const leaderOf = (st, u) => { const s = st.sides[u.side]; for (const [b, ps] of Object.entries(s.stacks || {})) if (ps.includes(u.uid)) return s.units[b]; return null; };
const colOf = (st, u) => { const i = st.sides[u.side].slots.indexOf(u.uid); if (i >= 0) return i; const l = leaderOf(st, u); return l ? st.sides[u.side].slots.indexOf(l.uid) : -1; };
const onField = (st, u) => colOf(st, u) >= 0;
function bossAt(st, side, col) {
  const s = st.sides[side];
  if (!s || !s.boss || col < 1 || col > 3) return null;
  const b = s.units[s.boss];
  return b && !b.ko ? b : null;
}
function slotUnits(st, side, col) {
  if (col < 0 || col >= COLS) return [];
  const s = st.sides[side], uid = s.slots[col];
  if (!uid) { const b = bossAt(st, side, col); return b ? [b] : []; }
  return [uid, ...((s.stacks || {})[uid] || [])].map((id) => s.units[id]).filter((u) => u && !u.ko);
}
function at(st, side, col) {
  if (col < 0 || col >= COLS) return null;
  const uid = st.sides[side].slots[col];
  const u = uid ? st.sides[side].units[uid] : null;
  return u && !u.ko ? u : bossAt(st, side, col);
}
const fieldUnits = (st, side) => { const out = []; for (let c = 0; c < COLS; c++) for (const u of slotUnits(st, side, c)) if (!out.includes(u)) out.push(u); return out; };
// percent-of-max-HP effects use a capped base on bosses, so they aren't wiped out by them
const pctHp = (u) => (u.boss ? Math.min(u.maxHp, 1100) : u.maxHp);
const allAlive = (st, side) => Object.values(st.sides[side].units).filter((u) => !u.ko);
const has = (u, s) => (u.statuses[s] || 0) > 0;
const name = (u) => F(u).name;
const addMeter = (st, side, n) => { if (st.mode === 'pve' && side === 1) return; st.sides[side].meter = Math.min(METER.max, st.sides[side].meter + n); };
function stats(st, u) {
  st.stats = st.stats || {};
  return st.stats[u.uid] || (st.stats[u.uid] = { fid: u.fid, skin: u.skin, aid: u.aid, side: u.side, wave: st.wave || 0, dealt: 0, taken: 0, healed: 0, kos: 0, skills: 0, fs: 0 });
}
const healUnit = (st, u, amt) => {
  if (u.ko) return 0;
  const h = Math.min(u.maxHp - u.hp, Math.round(amt));
  u.hp += h;
  if (h > 0) stats(st, u).healed += h;
  if (h > 0) ev(st, { t: 'heal', uid: u.uid, n: h });
  return h;
};
function addStatus(st, u, s, turns) {
  if (u.ko) return;
  if (u.boss && ['stun', 'sleep', 'freeze', 'slowed'].includes(s)) { ev(st, { t: 'status', uid: u.uid, s: 'resist' }); return; }
  if (s === 'stun' && hasAssist(u, 'blackKnight') && bonus(u)) return;
  u.statuses[s] = Math.max(u.statuses[s] || 0, turns);
  ev(st, { t: 'status', uid: u.uid, s });
}
function stat(st, u, key) {
  let v = u.base[key];
  for (const m of u.mods) if (m.stat === key) v *= m.mult;
  if (key === 'satk' && onField(st, u)) {
    const aura = neighbors(st, u).filter((x) => hasAssist(x, 'aura_satk'));
    if (aura.length) v *= aura.some(bonus) ? 1.15 : 1.1;
  }
  if ((key === 'patk' || key === 'pdef') && F(u).series === 'Fire Emblem' && onField(st, u)) {
    const tikis = fieldUnits(st, u.side).filter((x) => hasAssist(x, 'tiki'));
    if (tikis.length) {
      if (key === 'patk') v *= 1.1;
      if (key === 'pdef' && tikis.some(bonus)) v *= 1.1;
    }
  }
  return v;
}
function typeMult(atkType, defType) {
  if ((atkType === 'Light' && defType === 'Dark') || (atkType === 'Dark' && defType === 'Light')) return 1.5;
  if (ADV[atkType] === defType) return 1.5;
  if (ADV[defType] === atkType) return 0.75;
  return 1;
}

// ---------- damage ----------
const gIdx = (u, g) => u.guards.indexOf(g);
function hit(st, att, tgt, o) {
  if (!tgt || tgt.ko) return 0;
  const special = o.dmg === 'Special';
  if (st.cur && !st.cur.targets) st.cur.targets = [];
  if (st.cur && !st.cur.targets.includes(tgt.uid)) st.cur.targets.push(tgt.uid);

  if (!o.final && o.attack && hasAssist(tgt, 'nintendog') && rnd() < (bonus(tgt) ? 0.35 : 0.25)) { log(st, `${SN(tgt)} saves ${name(tgt)} — ${name(att)} misses!`); ev(st, { t: 'miss', uid: tgt.uid }); return 0; }
  if (!o.final && o.attack && hasAssist(tgt, 'disguise') && (tgt.disguise || 0) < (bonus(tgt) ? 2 : 1)) {
    tgt.disguise = (tgt.disguise || 0) + 1;
    log(st, `${SN(tgt)}'s disguise takes the hit for ${name(tgt)}!`); ev(st, { t: 'block', uid: tgt.uid }); return 0;
  }
  if (!o.final && !o.noGuard) {
    if (gIdx(tgt, 'gutcheck') >= 0 && o.attack && !special) {
      tgt.guards.splice(gIdx(tgt, 'gutcheck'), 1);
      log(st, `Gut Check! ${name(tgt)} shrugs it off and counters ${name(att)}!`); ev(st, { t: 'block', uid: tgt.uid });
      hit(st, tgt, att, { power: 130, dmg: 'Phys', noGuard: true, src: F(tgt).type });
      return 0;
    }
    if (gIdx(tgt, 'reflectAny') >= 0 && o.attack) {
      tgt.guards.splice(gIdx(tgt, 'reflectAny'), 1);
      log(st, `Tetrakarn! ${name(tgt)} reflects the attack back at ${name(att)}!`); ev(st, { t: 'reflect', uid: tgt.uid });
      return hit(st, tgt, att, { ...o, noGuard: true, attack: false, statuses: null, dir: null });
    }
    if (tgt.guards.includes('immune')) { log(st, `${name(tgt)} phases through the attack with Dimensional Cape.`); ev(st, { t: 'miss', uid: tgt.uid }); return 0; }
    if (hasAssist(tgt, 'guile') && tgt.guileReady) {
      tgt.guileReady = false; tgt.guileCd = 3;
      log(st, `${SN(tgt)} blocks the hit on ${name(tgt)}!`); ev(st, { t: 'block', uid: tgt.uid });
      if (bonus(tgt)) hit(st, tgt, att, { power: 60, dmg: 'Special', noGuard: true, src: F(tgt).type });
      return 0;
    }
    const gi = (g) => tgt.guards.indexOf(g);
    if (gi('toad') >= 0) {
      tgt.guards.splice(gi('toad'), 1);
      log(st, `Toad takes the hit for ${name(tgt)}!`); ev(st, { t: 'block', uid: tgt.uid });
      healUnit(st, tgt, tgt.maxHp * 0.15); return 0;
    }
    if (gi('dodge') >= 0) {
      tgt.guards.splice(gi('dodge'), 1);
      log(st, `${name(tgt)} dodges with Double Team and counters!`); ev(st, { t: 'miss', uid: tgt.uid });
      hit(st, tgt, att, { power: 100, dmg: F(tgt).dmg, noGuard: true, src: F(tgt).type });
      return 0;
    }
    if (gi('focus') >= 0) {
      tgt.guards.splice(gi('focus'), 1);
      tgt.next.crit = true;
      log(st, `${name(tgt)} absorbs the hit with Focus Attack.`); ev(st, { t: 'block', uid: tgt.uid });
      return 0;
    }
    if (special) {
      const reflect1 = gi('reflect');
      if (reflect1 >= 0 || tgt.guards.includes('nayru')) {
        if (reflect1 >= 0) tgt.guards.splice(reflect1, 1);
        log(st, `${name(tgt)} reflects the attack back at ${name(att)}!`); ev(st, { t: 'reflect', uid: tgt.uid });
        return hit(st, tgt, att, { ...o, noGuard: true, attack: false, statuses: null, dir: null });
      }
      if (tgt.guards.includes('magnet')) {
        const h = healUnit(st, tgt, o.power * 0.8);
        log(st, `PSI Magnet absorbs the attack — ${name(tgt)} heals ${h}.`); return 0;
      }
      if (tgt.timed.hylian > 0 && !tgt.hylianBlocked) {
        tgt.hylianBlocked = true;
        log(st, `${name(tgt)} blocks it with the Hylian Shield.`); ev(st, { t: 'block', uid: tgt.uid });
        return 0;
      }
    }
    if (tgt.guards.includes('witch') && o.attack) {
      addStatus(st, att, 'slowed', 1);
      log(st, `Witch Time! ${name(att)} is Slowed.`);
    }
  }

  if (tgt.flying) { ev(st, { t: 'miss', uid: tgt.uid }); log(st, `${name(tgt)} is out of reach!`); return 0; }
  const atkKey = o.atkStat || (special ? 'satk' : 'patk');
  const A_ = stat(st, att, atkKey);
  let D = stat(st, tgt, special ? 'sdef' : 'pdef');
  if (o.halfDef) D *= 0.5;
  let m = o.mult || 1;
  let tm = typeMult(o.src || F(att).type, F(tgt).type);
  if (o.noDisadv && tm < 1) tm = 1;
  m *= tm;
  if (has(tgt, 'broken')) m *= 1.3;
  if (has(tgt, 'inked')) m *= 1.2;
  if (tgt.timed.tough > 0) m *= 0.6;
  if (!special && hasAssist(tgt, 'blackKnight')) m *= 0.7;
  if (special && tgt.timed.leaf > 0) m *= 0.75;
  if (tgt.timed.wall > 0) m *= tgt.wallCut || 0.7;
  if (tgt.guards.includes('shell')) m *= 0.4;
  if (hasAssist(tgt, 'full_hp') && tgt.hp >= tgt.maxHp && spiritEv(st, tgt)) m *= bonus(tgt) ? 0.6 : 0.7;
  if (special && onField(st, tgt)) { const ls = neighbors(st, tgt).filter((x) => hasAssist(x, 'aura_sdef')); if (ls.length) m *= ls.some(bonus) ? 0.7 : 0.8; }
  if (o.attack && hasAssist(att, 'vs_broken') && has(tgt, 'broken') && spiritEv(st, att)) m *= bonus(att) ? 1.5 : 1.3;
  if (o.attack && onField(st, att)) {
    const lane = slotUnits(st, att.side, colOf(st, att));
    if (lane.length > 1) {
      // Team Combo: x1.1 per fighter in the combo, and another x1.1 when they're all from the same series
      m *= Math.pow(1.1, lane.length);
      if (lane.every((x) => F(x).series === F(lane[0]).series)) m *= 1.1;
      const tu = lane.filter((x) => hasAssist(x, 'team_up')); if (tu.length) m *= tu.some(bonus) ? 1.3 : 1.2;
    }
  }
  if (hasAssist(tgt, 'dillon') && o.attack && tgt.dillonTurn !== st.turn) { tgt.dillonTurn = st.turn; spiritEv(st, tgt); m *= bonus(tgt) ? 0.5 : 0.6; }
  if (o.attack && hasAssist(att, 'goroh') && tgt.hp < tgt.maxHp * 0.5 && spiritEv(st, att)) m *= bonus(att) ? 1.4 : 1.25;
  if (o.attack && hasAssist(att, 'knuckles') && bonus(att)) m *= 1.1;
  const tArt = tgt.timed.art, aArt = att.timed.art;
  if (tArt) m *= tArt.name === 'Buster' ? 1.2 : tArt.name === 'Shield' ? 0.714 : 1;
  if (aArt && o.attack) m *= aArt.name === 'Buster' ? 1.3 : aArt.name === 'Shield' ? 0.8 : 1;
  if (att.timed.arm && att.timed.arm.name === 'Megawatt' && o.attack) m *= 1.4;
  if (special && hasAssist(att, 'phosphora') && bonus(att) && o.attack) m *= 1.1;
  if (att.fid === 'lucario') m *= 1 + Math.floor((1 - att.hp / att.maxHp) * 50) / 100;
  let crit = !!o.crit;
  if (!crit && o.attack) {
    let chance = 0.08;
    if (hasAssist(att, 'lyn') && bonus(att)) chance += 0.1;
    crit = rnd() < chance;
  }
  if (crit) m *= 1.5;
  m *= 0.95 + rnd() * 0.1;

  const dmg = Math.max(1, Math.round(o.power * (A_ / D) * m));
  const before = tgt.hp;
  tgt.hp = Math.max(0, tgt.hp - dmg);
  const real = Math.min(dmg, before);
  stats(st, tgt).taken += real;
  if (att.side !== tgt.side) { stats(st, att).dealt += real; st.lastHit = st.lastHit || {}; st.lastHit[tgt.uid] = att.uid; }
  if (has(tgt, 'sleep')) delete tgt.statuses.sleep;
  const e = { t: 'dmg', uid: tgt.uid, n: dmg, crit, adv: tm > 1, eff: tm > 1 ? 'weak' : tm < 1 ? 'resist' : '', weak: false, from: att.uid };
  ev(st, e);

  if (!o.final) addMeter(st, att.side, METER.hit + (tm > 1 ? METER.adv : 0) + (dmg > before ? METER.overkill : 0));
  addMeter(st, tgt.side, METER.hurt);

  if (!has(tgt, 'broken') && !(tgt.timed.tough > 0) && !(tgt.timed.nobreak > 0) && tgt.hp > 0) {
    let dec = o.breakExtra || 0;
    if (o.dir && (o.anyDir || o.dir === F(tgt).weak)) { dec += 1; e.weak = true; }
    if (o.forceBreak) dec = 99;
    if (dec > 0) {
      tgt.breakCount -= dec;
      if (tgt.breakCount <= 0) breakUnit(st, att, tgt);
    }
  }
  log(st, `${name(att)} hits ${name(tgt)} for ${dmg}${crit ? ' (crit!)' : ''}${e.weak ? ' (weak side)' : ''}${tm > 1 ? ' — super effective' : tm < 1 ? ' — not very effective' : ''}.`);
  if (tgt.hp > 0 && hasAssist(att, 'squid') && o.attack && !tgt.boss && tgt.hp < tgt.maxHp * (bonus(att) ? 0.2 : 0.15)) {
    tgt.hp = 0; log(st, `${SN(att)} finishes off ${name(tgt)}!`);
  }
  if (tgt.hp <= 0) {
    koUnit(st, tgt);
    if (hasAssist(att, 'vampire') && !att.ko) { const g = bonus(att) ? 1.25 : 1.15; const add = Math.round(pctHp(att) * (g - 1)); att.maxHp += add; att.hp += add; log(st, `${SN(att)} drains ${name(tgt)}'s life — ${name(att)} grows stronger!`); ev(st, { t: 'heal', uid: att.uid, n: add }); }
    if (hasAssist(att, 'shovelKnight') && !att.ko) { log(st, `${SN(att)} finds treasure for ${name(att)}!`); healUnit(st, att, att.maxHp * (bonus(att) ? 0.4 : 0.25)); }
  } else if (o.statuses) for (const [s, n] of o.statuses) addStatus(st, tgt, s, n);
  if (!tgt.ko && dmg > 0) {
    if (tgt.guards.includes('revenge')) { tgt.next.mult = Math.min(2, (tgt.next.mult || 1) + 0.25); ev(st, { t: 'status', uid: tgt.uid, s: 'revenge' }); }
    if (hasAssist(tgt, 'charge') && special && spiritEv(st, tgt)) tgt.mods.push({ stat: 'satk', mult: bonus(tgt) ? 1.3 : 1.2, turns: 2 });
    if (hasAssist(tgt, 'limit') && o.attack) { tgt.limitHits = (tgt.limitHits || 0) + 1; if (tgt.limitHits >= 3) { tgt.limitHits = 0; tgt.next.mult = Math.max(tgt.next.mult || 1, bonus(tgt) ? 1.9 : 1.6); log(st, `${SN(tgt)}: ${name(tgt)}'s Limit is full!`); ev(st, { t: 'status', uid: tgt.uid, s: 'limit' }); } }
    if (hasAssist(tgt, 'rest') && !tgt.restUsed && tgt.hp < tgt.maxHp * 0.3) { tgt.restUsed = true; log(st, `${SN(tgt)}: ${name(tgt)} uses Rest!`); healUnit(st, tgt, tgt.maxHp * (bonus(tgt) ? 0.45 : 0.3)); addStatus(st, tgt, 'sleep', 1); }
    if (hasAssist(tgt, 'coach') && !tgt.coachUsed && tgt.hp < tgt.maxHp * 0.5) { tgt.coachUsed = true; log(st, `${SN(tgt)} shouts encouragement to ${name(tgt)}!`); healUnit(st, tgt, tgt.maxHp * (bonus(tgt) ? 0.3 : 0.2)); tgt.mods.push({ stat: 'patk', mult: 1.2, turns: 3 }); }
  }
  if (o.attack && !att.ko && dmg > 0) {
    if (hasAssist(tgt, 'spook') && spiritEv(st, tgt)) att.mods.push({ stat: 'patk', mult: bonus(tgt) ? 0.8 : 0.9, turns: 2 });
    if (!special && hasAssist(tgt, 'counter_throw') && !tgt.ko && tgt.throwTurn !== st.turn) { tgt.throwTurn = st.turn; const back = Math.round(dmg * (bonus(tgt) ? 1 : 0.5)); att.hp -= back; ev(st, { t: 'dmg', uid: att.uid, n: back }); log(st, `${SN(tgt)} throws ${name(att)} back for ${back}!`); if (att.hp <= 0) koUnit(st, att); }
    if (hasAssist(att, 'sdef_down') && !tgt.ko && spiritEv(st, att)) tgt.mods.push({ stat: 'sdef', mult: bonus(att) ? 0.75 : 0.85, turns: 2 });
  }
  if (o.attack && !att.ko) {
    if (hasAssist(att, 'alucard') && spiritEv(st, att)) healUnit(st, att, dmg * (bonus(att) ? 0.3 : 0.2));
    if (!tgt.ko && hasAssist(tgt, 'sable') && rnd() < (bonus(tgt) ? 0.45 : 0.3)) { log(st, `${SN(tgt)} curses ${name(att)} — Poisoned!`); addStatus(st, att, 'poison', 3); }
    if (!tgt.ko && hasAssist(tgt, 'starfy')) { log(st, `${SN(tgt)} strikes back at ${name(att)}!`); hit(st, tgt, att, { power: bonus(tgt) ? 38 : 25, dmg: 'Phys', noGuard: true, src: F(tgt).type }); }
    if (!tgt.ko && !special && hasAssist(tgt, 'grayFox') && bonus(tgt) && tgt.grayCutTurn !== st.turn) { tgt.grayCutTurn = st.turn; log(st, `${SN(tgt)} strikes back at ${name(att)}!`); hit(st, tgt, att, { power: 40, dmg: 'Phys', noGuard: true, src: F(tgt).type }); }
  }
  return dmg;
}

function breakUnit(st, att, tgt) {
  tgt.statuses.broken = 1;
  tgt.breakCount = 0;
  addMeter(st, att.side, METER.brk);
  log(st, `SHIELD BREAK! ${name(tgt)} is dizzy.`);
  ev(st, { t: 'break', uid: tgt.uid });
  if (hasAssist(att, 'krystal')) {
    addStatus(st, tgt, 'freeze', 1);
    log(st, `${SN(att)} freezes ${name(tgt)}!`);
    if (bonus(att)) tgt.mods.push({ stat: 'sdef', mult: 0.8, turns: 2 });
  }
  for (const s of st.sides) for (const u of Object.values(s.units)) if (u.metroidOn === tgt.uid) u.metroidOn = null;
}

function koUnit(st, u) {
  if (u.ko) return;
  const col = colOf(st, u);
  if (col >= 0) st.lastKoCol = st.lastKoCol || {}, st.lastKoCol[u.side] = col;
  const by = st.lastHit && st.lastHit[u.uid] && unitBy(st, st.lastHit[u.uid]);
  if (by && by.side !== u.side) stats(st, by).kos++;
  u.ko = true; u.hp = 0;
  log(st, `${name(u)} is KO'd!`);
  ev(st, { t: 'ko', uid: u.uid });
  for (const s2 of st.sides) for (const x of Object.values(s2.units)) {
    if (!x.ko && hasAssist(x, 'soul')) { const g = bonus(x) ? 1.25 : 1.15; x.mods.push({ stat: 'patk', mult: g, turns: 999 }, { stat: 'satk', mult: g, turns: 999 }); log(st, `${SN(x)} feeds ${name(x)} power!`); }
  }
  if (hasAssist(u, 'bomberman') && col >= 0 && !u.bombed) {
    u.bombed = true;
    log(st, `${SN(u)} explodes!`);
    const foes = [...slotUnits(st, 1 - u.side, col - 1), ...slotUnits(st, 1 - u.side, col), ...slotUnits(st, 1 - u.side, col + 1)];
    foes.forEach((t) => hit(st, u, t, { power: bonus(u) ? 180 : 120, dmg: 'Special', noGuard: true, src: F(u).type }));
  }
}

// ---------- attacks ----------
const enemyAcross = (st, u) => at(st, 1 - u.side, colOf(st, u));
const neighbors = (st, u) => [...slotUnits(st, u.side, colOf(st, u) - 1), ...slotUnits(st, u.side, colOf(st, u) + 1)];
function targetsFor(st, u, pat) {
  if (pat.none) return [];
  if (pat.all) return fieldUnits(st, 1 - u.side).map((t) => ({ t, dir: null, arrow: null }));
  const c = colOf(st, u), out = [];
  const arrows = pat.arrows.includes('F') ? ['F', ...pat.arrows.filter((a) => a !== 'F')] : pat.arrows;
  for (const a of arrows) for (const t of slotUnits(st, 1 - u.side, c + OFF[a])) if (!out.some((o) => o.t === t)) out.push({ t, dir: DIR[a], arrow: a });
  return out;
}
function unitPattern(st, u, action) {
  const ctx = {};
  if (u.fid === 'kirby') { const t = enemyAcross(st, u); if (t) ctx.copied = F(t); }
  return pattern(F(u), u, action || { type: 'attack' }, ctx);
}

// Normal attack (also used by Attack-type skills). o: modifiers for this attack.
function performAttack(st, a, base, pat, o = {}) {
  const isP = a !== base;
  if (has(a, 'bleed')) {
    const d = Math.round(pctHp(a) * 0.05); a.hp -= d; ev(st, { t: 'dmg', uid: a.uid, n: d });
    log(st, `${name(a)} bleeds for ${d}.`);
    if (a.hp <= 0) { koUnit(st, a); return; }
  }
  const nx = a.next || {};
  const targets = targetsFor(st, base, pat);
  if (!targets.length) { log(st, `${name(a)} has nothing to hit.`); return; }
  const firstThisTurn = a.atkTurn !== st.turn;
  a.atkTurn = st.turn;
  let akiraUsed = !hasAssist(a, 'akira') || !firstThisTurn;
  for (const { t, dir, arrow } of targets) {
    let hits = o.double ? [0.6, 0.6] : [1];
    if (hasAssist(a, 'knuckleJoe') && spiritEv(st, a)) { const j = bonus(a) ? 0.45 : 0.4; hits = hits.flatMap((h) => [h * j, h * j, h * j]); }
    for (const hm of hits) {
      if (t.ko || a.ko) continue;
      const statuses = (o.statuses || []).slice();
      if (hasAssist(a, 'ghirahim') && spiritEv(st, a)) statuses.push(['bleed', bonus(a) ? 4 : 3]);
      if (hasAssist(a, 'burn_hits') && spiritEv(st, a)) statuses.push(['burn', bonus(a) ? 3 : 2]);
      if (hasAssist(a, 'wily') && rnd() < (bonus(a) ? 0.5 : 0.3) && spiritEv(st, a)) statuses.push(pick([['burn', 2], ['freeze', 1], ['zap', 1]]));
      let dmgType = o.dmg || (isP ? F(base).dmg : F(a).dmg);
      let atkStat = null;
      if (a.timed.arm && a.timed.arm.name === 'Ramram' && !o.dmg && !isP) { dmgType = 'Special'; atkStat = 'patk'; }
      if (dmgType === 'Special' && hasAssist(a, 'phosphora') && spiritEv(st, a)) statuses.push(['zap', 1]);
      if (a.timed.levin > 0) statuses.push(['zap', 1]);
      const pk = o.pikmin;
      if (pk === 'Red') statuses.push(['burn', 2]);
      if (pk === 'Yellow') statuses.push(['zap', 1]);
      if (pk === 'White') statuses.push(['poison', 3]);
      let breakExtra = (o.breakExtra || 0) + (pk === 'Purple' ? 1 : 0) + (a.timed.art && a.timed.art.name === 'Smash' ? 1 : 0) + (a.timed.arm && a.timed.arm.name === 'Dragon' ? 1 : 0);
      if (hasAssist(a, 'klaptrap') && !o.klapDone && spiritEv(st, a)) { breakExtra += 1; o.klapDone = true; if (bonus(a)) t.mods.push({ stat: 'pdef', mult: 0.9, turns: 2 }); }
      let mult = hm * (o.mult || 1) * (nx.mult || 1);
      if (o.vsBroken && has(t, 'broken')) mult *= o.vsBroken;
      if (o.vsType && F(t).type === o.vsType.type) mult *= o.vsType.mult;
      if (!akiraUsed) { mult *= bonus(a) ? 1.35 : 1.2; akiraUsed = true; spiritEv(st, a); }
      if (hasAssist(a, 'springMan') && firstThisTurn && arrow === 'F' && spiritEv(st, a)) mult *= bonus(a) ? 1.45 : 1.3;
      if (hasAssist(a, 'sukapon') && rnd() < (bonus(a) ? 0.35 : 0.25) && spiritEv(st, a)) statuses.push(['stun', 1]);
      let crit = !!nx.crit || !!o.crit;
      if (hasAssist(a, 'lyn') && !a.lynUsed && spiritEv(st, a)) { crit = true; a.lynUsed = true; }
      const power = o.power || (isP ? POW.partner : POW.attack);
      const d = hit(st, a, t, { power, dmg: dmgType, atkStat, dir: pat.all ? null : dir, src: F(base).type, attack: true, mult, crit, breakExtra, anyDir: !!o.anyDir || !!nx.anyDir, statuses, noDisadv: !!o.noDisadv, noGuard: hasAssist(a, 'knuckles') });
      if (d > 0 && hasAssist(a, 'waluigi') && !t.ko && spiritEv(st, a)) t.mods.push({ stat: 'pdef', mult: bonus(a) ? 0.8 : 0.9, turns: 2 });
      if (isP) addMeter(st, a.side, METER.combo);
      if (o.aether && d > 0) healUnit(st, a, d * (o.aetherPct || 0.3));
      if (arrow === 'F' && hasAssist(a, 'hammerBro') && d > 0) {
        const c = colOf(st, t);
        [at(st, 1 - a.side, c - 1), at(st, 1 - a.side, c + 1)].filter(Boolean).forEach((s) => hit(st, a, s, { power: power * (bonus(a) ? 0.4 : 0.25), dmg: dmgType, src: F(base).type }));
      }
      if (a.timed.levin > 0) {
        const c = colOf(st, t);
        [at(st, 1 - a.side, c - 1), at(st, 1 - a.side, c + 1)].filter(Boolean).forEach((s) => hit(st, a, s, { power: POW.attack * 0.3, dmg: dmgType, src: F(base).type, statuses: [['zap', 1]] }));
      }
      if (o.afterHit && !t.ko) o.afterHit(t);
    }
  }
  if (hasAssist(a, 'zero') && !a.ko) {
    const t = enemyAcross(st, a);
    if (t) { log(st, `${SN(a)} follows up with a slash!`); hit(st, a, t, { power: bonus(a) ? 70 : 45, dmg: 'Phys', src: F(a).type }); }
  }
  a.next = {};
}

// ---------- skills ----------
const laneHits = (st, u, pat, o) => {
  const targets = targetsFor(st, u, pat);
  for (const { t, dir } of targets) hit(st, u, t, { dmg: 'Phys', dir, attack: true, ...o });
  if (!targets.length) log(st, `${name(u)} hits nothing.`);
};
// Support skills: effect only, no attack. Attack skills: the skill is this turn's attack.
const SKILL_FN = {
  mario: (st, u) => { u.guards.push('reflect'); log(st, 'Mario readies his Cape.'); },
  fox: (st, u) => { u.guards.push('reflect'); log(st, 'Fox readies his Reflector.'); },
  peach: (st, u) => { u.guards.push('toad'); log(st, 'Peach holds Toad out in front of her.'); },
  bowser: (st, u) => { u.timed.tough = 3; log(st, 'Bowser braces himself — Tough Guy for 2 turns.'); },
  link: (st, u) => { u.timed.hylian = 3; u.hylianBlocked = false; log(st, 'Link raises the Hylian Shield for 2 turns.'); },
  zelda: (st, u) => { u.guards.push('nayru'); for (const n of neighbors(st, u)) n.guards.push('nayru'); log(st, 'Nayru\'s Love surrounds Zelda and her neighbors.'); },
  lucario: (st, u) => { u.guards.push('dodge'); log(st, 'Lucario prepares Double Team.'); },
  mk: (st, u) => { u.guards.push('immune'); log(st, 'Meta Knight wraps himself in his cape.'); },
  samus: (st, u) => { u.next.mult = 2; log(st, 'Samus charges her Charge Shot.'); },
  ness: (st, u) => { u.guards.push('magnet'); log(st, 'Ness sets up PSI Magnet.'); },
  megaman: (st, u) => { u.timed.leaf = 3; for (const n of neighbors(st, u)) n.timed.leaf = Math.max(n.timed.leaf || 0, 3); log(st, 'Leaf Shield spins up around Mega Man and his neighbors.'); },
  ryu: (st, u) => { u.guards.push('focus'); log(st, 'Ryu settles into Focus Attack.'); },
  bayo: (st, u) => { u.guards.push('witch'); log(st, 'Bayonetta is ready for Witch Time.'); },
  snake: (st, u) => { const t = enemyAcross(st, u); if (t) { t.c4 = { by: u.uid, side: u.side }; log(st, `C4 planted on ${name(t)}.`); ev(st, { t: 'status', uid: t.uid, s: 'c4' }); } else log(st, 'No one across to plant C4 on.'); },

  dk: (st, u, c, pat) => {
    const targets = targetsFor(st, u, pat);
    for (const { t, dir } of targets) hit(st, u, t, { power: 70, dmg: 'Phys', dir, breakExtra: 1, attack: true });
    if (!targets.length) log(st, 'Hand Slap hits nothing.');
  },
  pikachu: (st, u, c, pat) => performAttack(st, u, u, pat, { dmg: 'Special', power: 110, statuses: [['zap', 1]] }),
  falco: (st, u, c, pat) => performAttack(st, u, u, pat, {
    dmg: 'Special', power: 70, breakExtra: 1,
    afterHit: (t) => t.mods.push({ stat: 'sdef', mult: 0.8, turns: 2 }),
  }),
  palutena: (st, u, c, pat) => {
    for (const n of neighbors(st, u)) healUnit(st, n, n.maxHp * 0.15);
    for (const { t } of targetsFor(st, u, pat)) hit(st, u, t, { power: 45, dmg: 'Special', attack: true });
  },
  ganon: (st, u, c, pat) => performAttack(st, u, u, pat, { mult: 1.8, anyDir: true }),
  marth: (st, u, c, pat) => performAttack(st, u, u, pat, { mult: 1.5, breakExtra: 1 }),
  ike: (st, u, c, pat) => performAttack(st, u, u, pat, { aether: true }),
  robin: (st, u, c, pat) => { u.timed.levin = 2; performAttack(st, u, u, pat); },
  charizard: (st, u, c, pat) => {
    const r = Math.round(pctHp(u) * 0.1);
    u.hp = Math.max(1, u.hp - r); ev(st, { t: 'dmg', uid: u.uid, n: r });
    performAttack(st, u, u, pat, { mult: 1.5, statuses: [['burn', 2]] });
  },
  ridley: (st, u, c, pat) => performAttack(st, u, u, pat, { vsBroken: 2 }),
  sonic: (st, u, c, pat) => performAttack(st, u, u, pat, { double: true }),
  shulk: (st, u, c, pat) => { u.timed.art = { name: ['Buster', 'Shield', 'Smash'].includes(c) ? c : 'Buster', turns: 2 }; performAttack(st, u, u, pat); },
  olimar: (st, u, c, pat) => performAttack(st, u, u, pat, { pikmin: ['Red', 'Yellow', 'Purple', 'White'].includes(c) ? c : 'Red' }),
  minmin: (st, u, c) => { u.timed.arm = { name: ['Ramram', 'Megawatt', 'Dragon'].includes(c) ? c : 'Megawatt', turns: 2 }; performAttack(st, u, u, unitPattern(st, u, { type: 'attack' })); },
  inkling: (st, u, c, pat) => performAttack(st, u, u, pat, { statuses: [['inked', 2]] }),
  luigi: (st, u, c, pat) => laneHits(st, u, pat, { power: 80 }),
  yoshi: (st, u, c, pat) => performAttack(st, u, u, pat, { statuses: [['stun', 1]] }),
  daisy: (st, u, c, pat) => performAttack(st, u, u, pat, { dmg: 'Special', power: 90, afterHit: (t) => t.mods.push({ stat: 'sdef', mult: 0.8, turns: 2 }) }),
  bjr: (st, u) => { const t = enemyAcross(st, u); if (t) { t.c4 = { by: u.uid, side: u.side, power: 120, label: 'The Mechakoopa' }; log(st, `A Mechakoopa latches onto ${name(t)}.`); ev(st, { t: 'status', uid: t.uid, s: 'bomb' }); } else log(st, 'No one across for the Mechakoopa.'); },
  wario: (st, u, c, pat) => laneHits(st, u, pat, { power: 80, statuses: [['poison', 3]] }),
  rosa: (st, u) => { u.guards.push('nayru'); log(st, 'Rosalina warps space with Gravitational Pull.'); },
  sheik: (st, u, c, pat) => performAttack(st, u, u, pat, { double: true }),
  tlink: (st, u, c, pat) => laneHits(st, u, pat, { power: 60, statuses: [['burn', 2]] }),
  zss: (st, u, c, pat) => performAttack(st, u, u, pat, { dmg: 'Special', power: 90, statuses: [['stun', 1]] }),
  dsamus: (st, u, c, pat) => performAttack(st, u, u, pat, { mult: 1.4, statuses: [['poison', 3]] }),
  dedede: (st, u, c, pat) => performAttack(st, u, u, pat, { mult: 1.7, breakExtra: 1 }),
  wolf: (st, u, c, pat) => performAttack(st, u, u, pat, { mult: 1.3, noDisadv: true }),
  greninja: (st, u) => { u.guards.push('dodge'); log(st, 'Greninja readies a Substitute.'); },
  mewtwo: (st, u, c, pat) => performAttack(st, u, u, pat, { dmg: 'Special', power: 100, afterHit: (t) => { t.cd += 2; log(st, `${name(t)}'s skill is Disabled (+2 cooldown).`); } }),
  jiggly: (st, u) => {
    const c = colOf(st, u);
    const ts = [...slotUnits(st, 1 - u.side, c - 1), ...slotUnits(st, 1 - u.side, c), ...slotUnits(st, 1 - u.side, c + 1)];
    ts.forEach((t) => { st.cur.targets = (st.cur.targets || []).concat(t.uid); addStatus(st, t, 'sleep', 1); });
    log(st, ts.length ? `Jigglypuff's song puts ${ts.map(name).join(', ')} to sleep.` : 'No one is close enough to hear the song.');
  },
  roy: (st, u, c, pat) => performAttack(st, u, u, pat, { mult: 1.4, statuses: [['burn', 2]] }),
  lucina: (st, u) => { u.guards.push('dodge'); log(st, 'Lucina takes a Counter stance.'); },
  corrin: (st, u, c, pat) => performAttack(st, u, u, pat, { dmg: 'Special', power: 90, statuses: [['bleed', 3]] }),
  lucas: (st, u, c, pat) => performAttack(st, u, u, pat, { dmg: 'Special', power: 100, statuses: [['freeze', 1]] }),
  pit: (st, u) => { u.guards.push('reflect'); log(st, 'Pit raises the Guardian Orbitars.'); },
  villager: (st, u, c, pat) => performAttack(st, u, u, pat, { mult: 1.8 }),
  isabelle: (st, u) => { const ns = neighbors(st, u); ns.forEach((n) => healUnit(st, n, n.maxHp * 0.2)); log(st, ns.length ? 'Isabelle throws a party for the allies beside her!' : 'Isabelle has no one beside her to cheer up.'); },
  falcon: (st, u, c, pat) => performAttack(st, u, u, pat, { mult: 2 }),
  pacman: (st, u, c, pat) => {
    if (c === 'Cherry') { healUnit(st, u, u.maxHp * 0.15); performAttack(st, u, u, pat); }
    else if (c === 'Bell') performAttack(st, u, u, pat, { statuses: [['stun', 1]] });
    else performAttack(st, u, u, pat, { mult: 1.6 });
  },
  simon: (st, u, c, pat) => performAttack(st, u, u, pat, { statuses: [['burn', 2]], vsType: { type: 'Dark', mult: 1.5 } }),
  ken: (st, u, c, pat) => performAttack(st, u, u, pat, { crit: true, statuses: [['burn', 2]] }),
  cloud: (st, u) => { u.next.mult = 2; u.next.anyDir = true; log(st, 'Cloud\'s Limit gauge is full.'); },
  hero: (st, u, c, pat) => {
    if (c === 'Heal') { healUnit(st, u, u.maxHp * 0.25); performAttack(st, u, u, pat); }
    else if (c === 'Bang') { const ts = targetsFor(st, u, pat); ts.forEach(({ t, dir }) => hit(st, u, t, { power: 70, dmg: 'Special', dir, attack: true })); if (!ts.length) log(st, 'Bang hits nothing.'); }
    else performAttack(st, u, u, pat, { mult: 1.6, dmg: 'Special', statuses: [['zap', 1]] });
  },
  joker: (st, u) => { u.guards.push('reflectAny'); log(st, 'Arsene casts Tetrakarn.'); },
  ics: (st, u, c, pat) => performAttack(st, u, u, pat, { statuses: [['freeze', 1]] }),
  doc: (st, u, c, pat) => { healUnit(st, u, u.maxHp * 0.1); performAttack(st, u, u, pat, { dmg: 'Special', mult: 1.3 }); },
  pichu: (st, u, c, pat) => { const r = Math.round(pctHp(u) * 0.08); u.hp = Math.max(1, u.hp - r); ev(st, { t: 'dmg', uid: u.uid, n: r }); performAttack(st, u, u, pat, { mult: 1.5, statuses: [['zap', 1]] }); },
  ylink: (st, u, c, pat) => performAttack(st, u, u, pat, { dmg: 'Special', power: 95, statuses: [['burn', 2]] }),
  chrom: (st, u, c, pat) => { const r = Math.round(pctHp(u) * 0.05); u.hp = Math.max(1, u.hp - r); ev(st, { t: 'dmg', uid: u.uid, n: r }); performAttack(st, u, u, pat, { mult: 1.6 }); },
  gnw: (st, u, c, pat) => { const roll = 1 + Math.floor(rnd() * 9); log(st, `Judge rolls a ${roll}!`); ev(st, { t: 'status', uid: u.uid, s: 'judge ' + roll }); performAttack(st, u, u, pat, { mult: roll * 0.2, statuses: roll === 9 ? [['stun', 1]] : null }); },
  dpit: (st, u, c, pat) => performAttack(st, u, u, pat, { mult: 1.5, statuses: [['zap', 1]] }),
  squirtle: (st, u) => { u.guards.push('shell'); log(st, 'Squirtle withdraws into its shell.'); },
  ivysaur: (st, u, c, pat) => performAttack(st, u, u, pat, { aether: true, aetherPct: 0.2, statuses: [['bleed', 3]] }),
  diddy: (st, u) => { const t = enemyAcross(st, u); if (t) { st.cur.targets = [t.uid]; addStatus(st, t, 'slowed', 1); log(st, `${name(t)} slips on a banana peel!`); } else log(st, 'The banana peel lands in an empty lane.'); },
  rob: (st, u, c, pat) => performAttack(st, u, u, pat, { dmg: 'Special', mult: 1.5 }),
  wft: (st, u) => { healUnit(st, u, u.maxHp * 0.25); u.mods.push({ stat: 'patk', mult: 1.3, turns: 2 }, { stat: 'satk', mult: 1.3, turns: 2 }); log(st, 'Wii Fit Trainer breathes deeply and powers up.'); },
  mac: (st, u, c, pat) => performAttack(st, u, u, pat, { mult: 1.8, crit: true }),
  miib: (st, u, c, pat) => performAttack(st, u, u, pat, { breakExtra: 2 }),
  miis: (st, u) => { u.guards.push('reflectAny'); log(st, 'The Mii Swordfighter readies a Reversal Slash.'); },
  miig: (st, u, c, pat) => { const ts = targetsFor(st, u, pat); ts.forEach(({ t, dir }) => hit(st, u, t, { power: 60, dmg: 'Special', dir, attack: true, statuses: [['burn', 2]] })); if (!ts.length) log(st, 'The grenades land in empty lanes.'); },
  duckhunt: (st, u, c, pat) => { const ts = targetsFor(st, u, pat); ts.forEach(({ t }) => hit(st, u, t, { power: 50, dmg: 'Special', attack: true })); },
  richter: (st, u, c, pat) => laneHits(st, u, pat, { power: 75 }),
  krool: (st, u) => { u.guards.push('gutcheck'); log(st, 'King K. Rool puffs out his belly — Gut Check!'); },
  incin: (st, u) => { u.guards.push('revenge'); log(st, 'Incineroar waits for Revenge.'); },
  plant: (st, u, c, pat) => performAttack(st, u, u, pat, { dmg: 'Special', power: 95, statuses: [['poison', 3]] }),
  banjo: (st, u, c, pat) => { u.timed.nobreak = 2; performAttack(st, u, u, pat, { mult: 1.6 }); },
  terry: (st, u, c, pat) => laneHits(st, u, pat, { power: u.hp < u.maxHp * 0.5 ? 120 : 80 }),
  byleth: (st, u, c, pat) => performAttack(st, u, u, pat, { aether: true, aetherPct: 0.2, statuses: [['bleed', 3]] }),
  steve: (st, u) => { [u, ...neighbors(st, u)].forEach((a) => { a.timed.wall = 2; a.wallCut = 0.7; ev(st, { t: 'status', uid: a.uid, s: 'wall' }); }); log(st, 'Steve builds a wall of blocks.'); },
  seph: (st, u) => { const t = enemyAcross(st, u); if (t) { t.c4 = { by: u.uid, side: u.side, power: 140, label: 'Shadow Flare' }; log(st, `A dark orb hovers over ${name(t)}.`); ev(st, { t: 'status', uid: t.uid, s: 'orb' }); } else log(st, 'Shadow Flare finds no target.'); },
  kazuya: (st, u, c, pat) => (u.hp < u.maxHp * 0.5 ? performAttack(st, u, u, pat, { mult: 2, crit: true }) : performAttack(st, u, u, pat, { mult: 1.5 })),
  sora: (st, u, c, pat) => {
    if (c === 'Thundaga') { const ts = targetsFor(st, u, pat); ts.forEach(({ t, dir }) => hit(st, u, t, { power: 70, dmg: 'Special', dir, attack: true, statuses: [['zap', 1]] })); if (!ts.length) log(st, 'Thundaga strikes empty lanes.'); }
    else if (c === 'Blizzaga') performAttack(st, u, u, pat, { afterHit: (t) => { if (t === enemyAcross(st, u)) addStatus(st, t, 'freeze', 1); } });
    else performAttack(st, u, u, pat, { statuses: [['burn', 2]] });
  },
  pt: (st, u) => {
    const order = fighters.pt.formOrder;
    const to = order[(order.indexOf(u.form) + 1) % order.length];
    swapForm(st, u, to, `Pokémon Trainer swaps in ${to}!`);
    performAttack(st, u, u, unitPattern(st, u, { type: 'attack' }));
  },
  pyra: (st, u) => {
    const to = u.form === 'Pyra' ? 'Mythra' : 'Pyra';
    swapForm(st, u, to, `Blade Swap! ${to} takes over.`);
    const pat = unitPattern(st, u, { type: 'attack' });
    if (to === 'Mythra') performAttack(st, u, u, pat, { double: true });
    else performAttack(st, u, u, pat, { mult: 1.4, statuses: [['burn', 2]] });
  },
  kirby: (st, u, c) => {
    const t = enemyAcross(st, u);
    if (t && t.boss) { log(st, `Kirby can't copy ${name(t)}.`); return; }
    if (t && (t.fid === 'pt' || t.fid === 'pyra')) { log(st, `Kirby can't copy ${t.fid === 'pt' ? 'a Pokémon swap' : 'a Blade Swap'}.`); return; }
    if (!t || t.fid === 'kirby') { log(st, 'Kirby inhales… nothing to copy.'); return; }
    const sk = F(t).skill;
    log(st, `Kirby copies ${sk.name}!`);
    const pat = pattern(F(u), u, { type: 'skill', choice: c }, { copied: F(t) });
    SKILL_FN[t.fid](st, u, sk.choices ? (sk.choices.includes(c) ? c : pick(sk.choices)) : null, pat);
  },
};

// switch a multi-form fighter (Pokémon Trainer, Pyra/Mythra), keeping its HP %
function swapForm(st, u, to, msg) {
  if (!to || to === u.form) return;
  const ratio = u.hp / u.maxHp;
  const grow = u.maxHp / calcStats(u.fid, u.form, u.aid, u.scale || 1).maxHp; // keep max-HP growth (e.g. Dracula)
  u.form = to;
  const { maxHp, base } = calcStats(u.fid, to, u.aid, u.scale || 1);
  u.maxHp = Math.round(maxHp * grow);
  u.hp = Math.max(1, Math.round(pctHp(u) * ratio));
  u.base = base;
  u.breakCount = Math.min(u.breakCount, F(u).break);
  log(st, msg);
  ev(st, { t: 'form', uid: u.uid, form: to });
}

function skillTriggersAssist(st, u) {
  if (u.assistUsed || !u.fx || u.ko) return;
  const across = enemyAcross(st, u);
  const once = (label, fn) => { u.assistUsed = true; step(st, 'assist', u, label); fn(); endStep(st); };
  switch (u.fx) {
    case 'arcadeBunny': { const foes = fieldUnits(st, 1 - u.side); if (!foes.length) return; const t = foes.reduce((a, b) => (b.hp < a.hp ? b : a)); return once(SN(u), () => { st.cur.targets = [t.uid]; log(st, `${SN(u)} grabs ${name(t)}!`); addStatus(st, t, 'stun', 1); if (bonus(u)) { const d = Math.round(pctHp(t) * 0.1); t.hp -= d; ev(st, { t: 'dmg', uid: t.uid, n: d }); if (t.hp <= 0) koUnit(st, t); } }); }
    case 'kappn': {
      if (!across) return;
      return once(SN(u), () => {
        const es = st.sides[1 - u.side];
        st.cur.targets = [across.uid];
        if (bonus(u)) { const d = Math.round(pctHp(across) * 0.1); across.hp -= d; ev(st, { t: 'dmg', uid: across.uid, n: d }); if (across.hp <= 0) koUnit(st, across); }
        const benchUid = es.bench.find((b) => !es.units[b].ko);
        const isLeader = (es.stacks[across.uid] || []).length > 0;
        if (!across.ko && benchUid && es.slots.includes(across.uid) && !isLeader) {
          const c = es.slots.indexOf(across.uid);
          es.slots[c] = benchUid; es.bench = es.bench.map((b) => (b === benchUid ? across.uid : b));
          log(st, `${SN(u)} drives off with ${name(across)}! ${name(es.units[benchUid])} comes in.`);
          ev(st, { t: 'enter', uid: benchUid });
        } else if (!across.ko) { addStatus(st, across, 'slowed', 1); log(st, `${SN(u)} slows ${name(across)} down.`); }
      });
    }
    case 'nikki': return once(SN(u), () => { [u, ...neighbors(st, u)].forEach((a) => { a.timed.wall = 2; a.wallCut = bonus(u) ? 0.6 : 0.7; ev(st, { t: 'status', uid: a.uid, s: 'wall' }); }); log(st, `${SN(u)} shields the team!`); });
    case 'rodin': return once(SN(u), () => { const m = bonus(u) ? 1.5 : 1.3; u.mods.push({ stat: 'patk', mult: m, turns: 3 }, { stat: 'satk', mult: m, turns: 3 }); log(st, `${SN(u)} empowers ${name(u)}!`); ev(st, { t: 'status', uid: u.uid, s: 'power' }); });
    case 'takamaru': return once(SN(u), () => { log(st, `${SN(u)} throws knives at every enemy!`); fieldUnits(st, 1 - u.side).forEach((t) => hit(st, u, t, { power: bonus(u) ? 52 : 35, dmg: 'Phys', src: F(u).type })); });
    case 'team_heal_skill': return once(SN(u), () => { log(st, `${SN(u)} casts a healing spell on the team!`); fieldUnits(st, u.side).forEach((x) => healUnit(st, x, x.maxHp * (bonus(u) ? 0.25 : 0.15))); });
    case 'yuri': if (!across) return; return once(SN(u), () => { st.cur.targets = [across.uid]; log(st, `${SN(u)} catches ${name(across)}!`); addStatus(st, across, 'stun', 1); addStatus(st, across, 'poison', 3); });
    default: break;
  }
  if (u.fx === 'midna' && st.sides[1 - u.side].boss) { u.assistUsed = true; return; }
  if (u.fx === 'midna') {
    const es = st.sides[1 - u.side];
    const myCol = colOf(st, u);
    const foes = fieldUnits(st, 1 - u.side);
    if (!foes.length) return;
    u.assistUsed = true;
    const big = foes.reduce((a, b) => (b.hp > a.hp ? b : a));
    const from = colOf(st, big);
    step(st, 'assist', u, SN(u));
    if (from !== myCol) {
      [es.slots[from], es.slots[myCol]] = [es.slots[myCol], es.slots[from]];
      log(st, `${SN(u)} drags ${name(big)} into lane ${myCol + 1}!`);
      ev(st, { t: 'pull', uid: big.uid });
      if (bonus(u)) [at(st, 1 - u.side, from), big].filter(Boolean).forEach((t) => hit(st, u, t, { power: 60, dmg: 'Special', src: 'Dark' }));
    } else log(st, `${SN(u)} glares at ${name(big)}, already in place.`);
    endStep(st);
  } else if (u.fx === 'skullKid') {
    u.assistUsed = true;
    step(st, 'assist', u, SN(u));
    st.sides[1 - u.side].slots.reverse();
    log(st, `${SN(u)} flips the enemy formation!`);
    ev(st, { t: 'flip', side: 1 - u.side });
    if (bonus(u)) fieldUnits(st, 1 - u.side).forEach((t) => addStatus(st, t, 'zap', 1));
    endStep(st);
  } else if (u.fx === 'chef') {
    const t = enemyAcross(st, u);
    if (!t) return;
    u.assistUsed = true;
    step(st, 'assist', u, SN(u));
    addStatus(st, t, 'slowed', 1); if (bonus(u)) addStatus(st, t, 'burn', 2);
    log(st, `${SN(u)} cooks ${name(t)}!`);
    endStep(st);
  }
}

// ---------- final smashes ----------
function finalSmash(st, u) {
  const foes = fieldUnits(st, 1 - u.side);
  const c = colOf(st, u);
  const fronts = slotUnits(st, 1 - u.side, c);
  const front = fronts[0] || null;
  const sides = [...slotUnits(st, 1 - u.side, c - 1), ...slotUnits(st, 1 - u.side, c + 1)];
  const lane3 = [...fronts, ...sides];
  const P = (p, dmg, extra = {}) => ({ final: true, src: F(u).type, power: p, dmg, ...extra });
  const arrows = () => targetsFor(st, u, { arrows: F(u).arrows, all: false, none: false }).map((x) => x.t);
  const mark = (t) => { st.cur.targets = st.cur.targets || []; if (!st.cur.targets.includes(t.uid)) st.cur.targets.push(t.uid); };
  switch (u.fid) {
    case 'mario': arrows().forEach((t) => hit(st, u, t, P(POW.arrows, 'Special', { statuses: [['burn', 2]] }))); break;
    case 'peach':
      foes.forEach((t) => { mark(t); addStatus(st, t, 'sleep', 1); });
      [u, ...neighbors(st, u)].forEach((a) => healUnit(st, a, a.maxHp * 0.2)); break;
    case 'bowser': fronts.forEach((t) => hit(st, u, t, P(POW.huge, 'Phys', { halfDef: true }))); break;
    case 'dk': fronts.forEach((t) => hit(st, u, t, P(280, 'Phys', { forceBreak: true }))); break;
    case 'link': fronts.forEach((t) => hit(st, u, t, P(POW.huge, 'Phys'))); sides.forEach((t) => hit(st, u, t, P(130, 'Phys'))); break;
    case 'zelda': foes.forEach((t) => { if (!t.boss && t.hp < t.maxHp * 0.25) { mark(t); log(st, `The Triforce seals ${name(t)}!`); koUnit(st, t); } else hit(st, u, t, P(POW.all, 'Special')); }); break;
    case 'ganon': fronts.forEach((t) => hit(st, u, t, P(POW.huge, 'Phys'))); sides.forEach((t) => { mark(t); addStatus(st, t, 'stun', 1); }); break;
    case 'marth': fronts.forEach((t) => hit(st, u, t, P(240, 'Phys', { crit: true }))); break;
    case 'ike': arrows().forEach((t) => hit(st, u, t, P(POW.arrows, 'Phys'))); break;
    case 'robin': fronts.forEach((t) => { hit(st, u, t, P(200, 'Special')); hit(st, u, t, P(100, 'Phys')); }); break;
    case 'charizard': arrows().forEach((t) => hit(st, u, t, P(POW.arrows, F(u).dmg, { statuses: [['burn', 2]] }))); break;
    case 'mk': fronts.forEach((t) => hit(st, u, t, P(POW.huge, 'Phys', { noDisadv: true }))); break;
    case 'samus': case 'megaman': lane3.forEach((t) => hit(st, u, t, P(POW.lane3, 'Special'))); break;
    case 'ridley': foes.forEach((t) => hit(st, u, t, P(POW.all, 'Special', { mult: t.hp < t.maxHp * 0.5 ? 1.3 : 1 }))); break;
    case 'kirby': case 'olimar': foes.forEach((t) => hit(st, u, t, P(POW.all, 'Phys'))); break;
    case 'sonic': foes.forEach((t) => hit(st, u, t, P(100, 'Phys'))); u.echo = { power: 100, dmg: 'Phys' }; break;
    case 'snake': foes.forEach((t) => hit(st, u, t, P(100, 'Special'))); u.echo = { power: 100, dmg: 'Special' }; break;
    case 'ryu': fronts.forEach((t) => hit(st, u, t, P(POW.huge, 'Phys', { forceBreak: true }))); break;
    case 'shulk': fronts.forEach((t) => { hit(st, u, t, P(200, 'Phys')); hit(st, u, t, P(60, 'Phys')); hit(st, u, t, P(60, 'Phys')); }); break;
    case 'bayo': foes.forEach((t) => hit(st, u, t, P(120, 'Special', { mult: fronts.includes(t) ? 2 : 1 }))); break;
    case 'minmin': fronts.forEach((t) => hit(st, u, t, P(270, 'Phys'))); break;
    case 'inkling': lane3.forEach((t) => hit(st, u, t, P(170, 'Special', { statuses: [['inked', 2]] }))); break;
    case 'ics': foes.forEach((t) => hit(st, u, t, P(POW.all, 'Special', { statuses: rnd() < 0.3 ? [['freeze', 1]] : null }))); break;
    case 'doc': lane3.forEach((t) => hit(st, u, t, P(POW.lane3, 'Special', { statuses: [['burn', 2]] }))); break;
    case 'ylink': fronts.forEach((t) => hit(st, u, t, P(POW.huge, 'Phys'))); break;
    case 'chrom': fronts.forEach((t) => hit(st, u, t, P(POW.huge, 'Phys'))); healUnit(st, u, u.maxHp * 0.2); break;
    case 'gnw': case 'krool': case 'banjo': case 'byleth': foes.forEach((t) => hit(st, u, t, P(POW.all, 'Phys'))); break;
    case 'dpit': fronts.forEach((t) => hit(st, u, t, P(POW.huge, 'Special'))); break;
    case 'diddy': case 'miis': case 'plant': case 'terry': lane3.forEach((t) => hit(st, u, t, P(POW.lane3, 'Phys'))); break;
    case 'rob': case 'richter': lane3.forEach((t) => hit(st, u, t, P(POW.lane3, 'Special'))); break;
    case 'mac': fronts.forEach((t) => hit(st, u, t, P(290, 'Phys'))); break;
    case 'miib': case 'kazuya': fronts.forEach((t) => hit(st, u, t, P(280, 'Phys'))); break;
    case 'incin': fronts.forEach((t) => hit(st, u, t, P(280, 'Phys', { forceBreak: true }))); break;
    case 'steve': lane3.forEach((t) => hit(st, u, t, P(POW.lane3, 'Phys', { breakExtra: 1 }))); break;
    case 'seph': foes.forEach((t) => hit(st, u, t, P(POW.all, 'Special', { statuses: [pick([['burn', 2], ['poison', 3], ['zap', 1], ['slowed', 1], ['inked', 2]])] }))); break;
    case 'daisy':
      foes.forEach((t) => { mark(t); addStatus(st, t, 'sleep', 1); });
      [u, ...neighbors(st, u)].forEach((a) => healUnit(st, a, a.maxHp * 0.2)); break;
    case 'luigi': lane3.forEach((t) => hit(st, u, t, P(POW.lane3, 'Special', { statuses: [['stun', 1]] }))); break;
    case 'yoshi': case 'pacman': foes.forEach((t) => hit(st, u, t, P(POW.all, 'Phys'))); break;
    case 'wario': case 'dedede': case 'falcon': fronts.forEach((t) => hit(st, u, t, P(280, 'Phys'))); break;
    case 'cloud': fronts.forEach((t) => hit(st, u, t, P(270, 'Phys'))); break;
    case 'sheik': lane3.forEach((t) => hit(st, u, t, P(POW.lane3, 'Phys'))); break;
    case 'tlink': case 'pit': fronts.forEach((t) => hit(st, u, t, P(POW.huge, 'Phys'))); break;
    case 'zss': case 'dsamus': case 'simon': lane3.forEach((t) => hit(st, u, t, P(POW.lane3, 'Special'))); break;
    case 'pyra':
      if (u.form === 'Mythra') foes.forEach((t) => hit(st, u, t, P(POW.all, 'Special')));
      else fronts.forEach((t) => hit(st, u, t, P(POW.huge, 'Phys', { statuses: [['burn', 2]] })));
      break;
    case 'greninja': fronts.forEach((t) => hit(st, u, t, P(POW.huge, 'Special'))); break;
    case 'mewtwo': foes.forEach((t) => hit(st, u, t, P(POW.all, 'Special', { halfDef: true }))); break;
    case 'roy': case 'lucina': fronts.forEach((t) => hit(st, u, t, P(240, 'Phys', { crit: true }))); break;
    case 'corrin': lane3.forEach((t) => hit(st, u, t, P(170, 'Phys', { breakExtra: 1 }))); break;
    case 'villager': fronts.forEach((t) => hit(st, u, t, P(POW.huge, 'Phys'))); healUnit(st, u, u.maxHp * 0.2); break;
    case 'isabelle': foes.forEach((t) => hit(st, u, t, P(120, 'Special'))); fieldUnits(st, u.side).forEach((a) => healUnit(st, a, a.maxHp * 0.1)); break;
    case 'ken': fronts.forEach((t) => hit(st, u, t, P(POW.huge, 'Phys', { forceBreak: true }))); break;
    default: foes.forEach((t) => hit(st, u, t, P(POW.all, 'Special')));
  }
  if (!foes.length) log(st, 'No enemies to hit!');
}

// ---------- turn flow ----------
const has2 = has;
const blockedReason = (u) => (has2(u, 'broken') ? 'is dizzy' : has2(u, 'freeze') ? 'is frozen' : has2(u, 'sleep') ? 'is asleep' : has2(u, 'stun') ? 'is stunned' : null);

function startTurn(st) {
  const sideIdx = st.active, side = st.sides[sideIdx], enemy = 1 - sideIdx;
  side.turnNo++;
  side.actions = {};
  step(st, 'turn', null, `${side.name}'s turn`, { side: sideIdx });
  log(st, `— Turn ${st.turn}: ${side.name} —`);
  endStep(st);
  for (const u of allAlive(st, sideIdx)) {
    u.guards = [];
    u.hylianBlocked = false;
    for (const k of ['tough', 'hylian', 'levin', 'leaf', 'wall', 'nobreak']) if (u.timed[k] > 0) { u.timed[k]--; if (!u.timed[k]) delete u.timed[k]; }
    if (hasAssist(u, 'grayFox')) u.guards.push('reflect');
    for (const k of ['art', 'arm']) if (u.timed[k]) { u.timed[k].turns--; if (u.timed[k].turns <= 0) delete u.timed[k]; }
    if (u.guileCd > 0 && --u.guileCd === 0) u.guileReady = true;
  }
  const ticking = allAlive(st, sideIdx).filter((u) => has(u, 'burn') || has(u, 'poison'));
  if (ticking.length) {
    step(st, 'effect', null, 'Status damage');
    for (const u of ticking) {
      for (const [s, pct, label] of [['burn', 0.05, 'Burn'], ['poison', 0.08, 'Poison']]) {
        if (!has(u, s) || u.ko) continue;
        const d = Math.round(pctHp(u) * pct); u.hp -= d;
        ev(st, { t: 'dmg', uid: u.uid, n: d }); log(st, `${name(u)} takes ${d} ${label} damage.`);
        if (u.hp <= 0) koUnit(st, u);
      }
    }
    endStep(st);
  }
  for (const t of allAlive(st, enemy)) {
    if (t.c4 && t.c4.side === sideIdx) {
      const by = unitBy(st, t.c4.by);
      if (!by) t.c4 = null;
      if (by) { const lbl = t.c4.label || 'C4'; const pw = t.c4.power || 160; t.c4 = null; step(st, 'effect', by, lbl); log(st, `${lbl} detonates on ${name(t)}!`); hit(st, by, t, { power: pw, dmg: 'Special', noGuard: true }); endStep(st); }
    }
  }
  for (const u of fieldUnits(st, sideIdx)) {
    if (u.echo) {
      const e = u.echo; u.echo = null;
      step(st, 'final', u, `${F(u).final.name} (continued)`, { small: true });
      log(st, `${name(u)}'s Final Smash keeps going!`);
      fieldUnits(st, enemy).forEach((t) => hit(st, u, t, { power: e.power, dmg: e.dmg, final: true, src: F(u).type }));
      endStep(st);
    }
    if (hasAssist(u, 'chainChomp')) {
      const t = enemyAcross(st, u);
      if (t) { step(st, 'assist', u, SN(u)); log(st, `${SN(u)} bites ${name(t)}!`); hit(st, u, t, { power: 40, dmg: 'Phys', breakExtra: bonus(u) ? 1 : 0 }); endStep(st); }
    }
    if (hasAssist(u, 'metroid')) {
      if (!u.metroidOn && !u.assistUsed) { const t = enemyAcross(st, u); if (t) { u.metroidOn = t.uid; u.assistUsed = true; step(st, 'assist', u, SN(u)); log(st, `${SN(u)} latches onto ${name(t)}!`); ev(st, { t: 'status', uid: t.uid, s: 'metroid' }); endStep(st); } }
      const t = u.metroidOn && unitBy(st, u.metroidOn);
      if (t && !t.ko && !has(t, 'broken')) {
        step(st, 'assist', u, SN(u));
        const d = Math.round(pctHp(t) * (bonus(u) ? 0.08 : 0.05));
        t.hp -= d; ev(st, { t: 'dmg', uid: t.uid, n: d }); healUnit(st, u, d);
        log(st, `${SN(u)} drains ${d} HP from ${name(t)}.`);
        if (t.hp <= 0) koUnit(st, t);
        endStep(st);
      } else u.metroidOn = null;
    }
    if (hasAssist(u, 'moon') && side.turnNo === (bonus(u) ? 4 : 5)) {
      step(st, 'final', u, SN(u), { small: true });
      log(st, `${SN(u)} strikes every enemy!`);
      fieldUnits(st, enemy).forEach((t) => {
        const d = Math.round(pctHp(t) * 0.2); t.hp -= d; ev(st, { t: 'dmg', uid: t.uid, n: d });
        st.cur.targets = (st.cur.targets || []).concat(t.uid);
        if (t.hp <= 0) koUnit(st, t);
      });
      endStep(st);
    }
  }
  startTurnAssists(st, sideIdx);
  if (st.mode === 'pve' && side.isCpu) for (const u of fieldUnits(st, sideIdx)) u.gauge = Math.min(PVE_GAUGE, u.gauge + 1);
  cleanup(st);
}

function startTurnAssists(st, sideIdx) {
  const side = st.sides[sideIdx], enemy = 1 - sideIdx, n = side.turnNo;
  const foes = () => fieldUnits(st, enemy);
  const rand = () => { const f = foes(); return f.length ? pick(f) : null; };
  const lane3Of = (u) => { const c = colOf(st, u); return [...slotUnits(st, enemy, c - 1), ...slotUnits(st, enemy, c), ...slotUnits(st, enemy, c + 1)]; };
  for (const u of fieldUnits(st, sideIdx)) {
    if (u.ko || !u.fx) continue;
    const b = bonus(u);
    const run = (label, fn) => { step(st, 'assist', u, label); fn(); endStep(st); };
    switch (u.fx) {
      case 'andross': if (foes().length) run(SN(u), () => { log(st, `${SN(u)} hits every enemy!`); foes().forEach((t) => hit(st, u, t, { power: b ? 45 : 30, dmg: 'Special', src: F(u).type })); }); break;
      case 'snagret': { const t = rand(); if (t) run(SN(u), () => { log(st, `${SN(u)} pecks ${name(t)}!`); hit(st, u, t, { power: 50, dmg: 'Phys', breakExtra: b ? 1 : 0, src: F(u).type }); }); break; }
      case 'colorTV': { const t = rand(); if (t) run(SN(u), () => { log(st, `${SN(u)} bonks ${name(t)}!`); hit(st, u, t, { power: b ? 45 : 30, dmg: 'Special', src: F(u).type }); hit(st, u, t, { power: b ? 45 : 30, dmg: 'Special', src: F(u).type }); }); break; }
      case 'devil': if (n === 3 && !st.sides[enemy].boss) run(SN(u), () => { const es = st.sides[enemy]; es.slots.unshift(es.slots.pop()); log(st, `${SN(u)} shifts the enemy formation one lane to the right!`); if (b) foes().forEach((t) => addStatus(st, t, 'zap', 1)); ev(st, { t: 'flip', side: enemy }); }); break;
      case 'kawashima': { const low = foes().filter((t) => t.hp < t.maxHp * 0.5); if (low.length) run(SN(u), () => { log(st, `${SN(u)} strikes the weakened enemies!`); low.forEach((t) => { st.cur.targets = (st.cur.targets || []).concat(t.uid); const d = Math.round(pctHp(t) * 0.1); t.hp -= d; ev(st, { t: 'dmg', uid: t.uid, n: d }); if (t.hp <= 0) koUnit(st, t); }); }); break; }
      case 'wright': if (n === 2 && foes().length) run(SN(u), () => { log(st, `${SN(u)} hits every enemy!`); foes().forEach((t) => hit(st, u, t, { power: b ? 120 : 80, dmg: 'Phys', src: F(u).type })); }); break;
      case 'fliesHand': { const t = enemyAcross(st, u); if (t) run(SN(u), () => { log(st, `${SN(u)} strikes ${name(t)}!`); hit(st, u, t, { power: 40, dmg: 'Phys', src: F(u).type, statuses: rnd() < (b ? 0.5 : 0.25) ? [['stun', 1]] : null }); }); break; }
      case 'ghosts': if (foes().length) run(SN(u), () => { log(st, `${SN(u)} swarm the field!`); for (let i = 0; i < 4; i++) { const t = rand(); if (t) hit(st, u, t, { power: b ? 30 : 20, dmg: 'Special', src: F(u).type }); } }); break;
      case 'isaac': { const t = enemyAcross(st, u); const c = colOf(st, u); if (t && c > 0 && !st.sides[enemy].boss) run(SN(u), () => { const es = st.sides[enemy]; [es.slots[c], es.slots[c - 1]] = [es.slots[c - 1], es.slots[c]]; log(st, `${SN(u)} shoves ${name(t)} one lane over!`); if (b) addStatus(st, t, 'zap', 1); ev(st, { t: 'pull', uid: t.uid }); }); break; }
      case 'jeff': { const f = foes(); if (f.length) { const t = f.reduce((a2, b2) => (b2.hp < a2.hp ? b2 : a2)); run(SN(u), () => { log(st, `${SN(u)} fires at ${name(t)}!`); hit(st, u, t, { power: b ? 90 : 60, dmg: 'Special', src: F(u).type }); }); } break; }
      case 'motherBrain': if (n === 3 || (b && n > 3 && n % 3 === 0)) { const ts = lane3Of(u); if (ts.length) run(SN(u), () => { log(st, `${SN(u)} fires a laser!`); ts.forEach((t) => hit(st, u, t, { power: 120, dmg: 'Special', src: F(u).type })); }); } break;
      case 'rathalos': if (n === 1) { const t = enemyAcross(st, u); if (t) run(SN(u), () => { log(st, `${SN(u)} sets ${name(t)} ablaze!`); st.cur.targets = [t.uid]; if (b) hit(st, u, t, { power: 60, dmg: 'Special', src: F(u).type }); addStatus(st, t, 'stun', 1); addStatus(st, t, 'burn', 2); }); } break;
      case 'sheriff': { const ts = lane3Of(u); if (ts.length) run(SN(u), () => { log(st, `${SN(u)} opens fire!`); ts.forEach((t) => hit(st, u, t, { power: b ? 38 : 25, dmg: 'Special', src: F(u).type })); }); break; }
      case 'starman': { const t = enemyAcross(st, u); if (t) run(SN(u), () => { log(st, `${SN(u)} fires at ${name(t)}!`); hit(st, u, t, { power: 50, dmg: 'Special', src: F(u).type, statuses: b ? [['zap', 1]] : null }); }); break; }
      case 'vince': { const f = foes(); if (f.length) { const t = f.reduce((a2, b2) => (b2.hp > a2.hp ? b2 : a2)); run(SN(u), () => { st.cur.targets = [t.uid]; const d = Math.round(pctHp(t) * (b ? 0.08 : 0.05)); t.hp -= d; ev(st, { t: 'dmg', uid: t.uid, n: d }); log(st, `${SN(u)} takes ${d} HP from ${name(t)}.`); if (t.hp <= 0) koUnit(st, t); }); } break; }
      case 'heal_start': if (u.hp < u.maxHp) run(SN(u), () => { healUnit(st, u, u.maxHp * (b ? 0.12 : 0.08)); log(st, `${SN(u)} heals ${name(u)}.`); }); break;
      case 'stat_up_turn': { spiritEv(st, u); const cap = b ? 5 : 5; u.mewStacks = Math.min(cap, (u.mewStacks || 0) + 1); if (u.mewStacks <= cap && n > 1) { u.mods = u.mods.filter((m) => !m.mew); const g = 1 + u.mewStacks * (b ? 0.08 : 0.05); u.mods.push({ stat: 'patk', mult: g, turns: 999, mew: true }, { stat: 'satk', mult: g, turns: 999, mew: true }); } break; }
      case 'meter_gain': if (!(st.mode === 'pve' && side.isCpu)) { spiritEv(st, u); side.meter = Math.min(METER.max, side.meter + (b ? 8 : 5)); } break;
      case 'team_heal_start': { const hurt = fieldUnits(st, sideIdx).filter((x) => x.hp < x.maxHp); if (hurt.length) run(SN(u), () => { hurt.forEach((x) => healUnit(st, x, x.maxHp * (b ? 0.08 : 0.05))); log(st, `${SN(u)} heals the team.`); }); break; }
      case 'stomp': { const t = enemyAcross(st, u); if (t && rnd() < (b ? 0.45 : 0.3)) run(SN(u), () => { st.cur.targets = [t.uid]; log(st, `${SN(u)} stomps — ${name(t)} is Stunned!`); addStatus(st, t, 'stun', 1); }); break; }
      case 'feed': { const hurt = fieldUnits(st, sideIdx).filter((x) => x.hp < x.maxHp); if (hurt.length) { const t = hurt.reduce((a2, b2) => (b2.hp / b2.maxHp < a2.hp / a2.maxHp ? b2 : a2)); run(SN(u), () => { healUnit(st, t, t.maxHp * (b ? 0.15 : 0.1)); log(st, `${SN(u)} serves ${name(t)} a meal.`); }); } break; }
      case 'cleanse': { const ally = fieldUnits(st, sideIdx).filter((x) => Object.keys(x.statuses).some((k) => k !== 'broken')); if (ally.length || b) run(SN(u), () => { ally.forEach((x) => { const k = Object.keys(x.statuses).find((kk) => kk !== 'broken'); delete x.statuses[k]; ev(st, { t: 'status', uid: x.uid, s: 'cured' }); }); if (b) fieldUnits(st, sideIdx).forEach((x) => healUnit(st, x, x.maxHp * 0.03)); log(st, `${SN(u)} plays a song that soothes the team.`); }); break; }
      case 'volley': if ((n === 2 || n === 4) && foes().length) run(SN(u), () => { log(st, `${SN(u)} opens fire on every enemy!`); foes().forEach((t) => hit(st, u, t, { power: b ? 60 : 40, dmg: 'Special', src: F(u).type })); }); break;
      case 'dark_firaga': if ((n === 3 || (b && n === 6)) && foes().length) run(SN(u), () => { log(st, `${SN(u)} casts Dark Firaga!`); foes().forEach((t) => hit(st, u, t, { power: 70, dmg: 'Special', src: F(u).type, statuses: [['burn', 2]] })); }); break;
      case 'cd_team': if (n === 3) run(SN(u), () => { const k = b ? 2 : 1; allAlive(st, sideIdx).forEach((x) => { x.cd = Math.max(0, x.cd - k); }); log(st, `${SN(u)} rallies the team — skill cooldowns -${k}!`); }); break;
      case 'curse': if (n === 2) { const t = enemyAcross(st, u); if (t) run(SN(u), () => { st.cur.targets = [t.uid]; log(st, `${SN(u)} curses ${name(t)}!`); addStatus(st, t, 'slowed', 1); addStatus(st, t, 'inked', 2); if (b) addStatus(st, t, 'poison', 3); }); } break;
      case 'ashley': if (n === 2 && foes().length) run(SN(u), () => { log(st, `${SN(u)} curses the enemy team!`); foes().forEach((t) => { st.cur.targets = (st.cur.targets || []).concat(t.uid); const r = pick([['zap', 1], ['slowed', 1], ['inked', 2]]); addStatus(st, t, r[0], r[1]); if (b) t.mods.push({ stat: 'sdef', mult: 0.9, turns: 2 }); }); }); break;
      default: break;
    }
  }
}

function enterFromBench(st, s, col) {
  const side = st.sides[s];
  const nextUid = side.bench.find((b) => !side.units[b].ko);
  if (!nextUid) return;
  side.bench = side.bench.filter((b) => b !== nextUid);
  side.slots[col] = nextUid;
  if (st.cur) endStep(st);
  step(st, 'effect', side.units[nextUid], 'Enters from the bench');
  log(st, `${name(side.units[nextUid])} jumps in from the bench (lane ${col + 1})!`);
  ev(st, { t: 'enter', uid: nextUid });
  endStep(st);
}

function cleanup(st) {
  for (let s = 0; s < 2; s++) {
    const side = st.sides[s];
    side.stacks = side.stacks || {};
    for (const [b, ps] of Object.entries(side.stacks)) {
      const alive = ps.filter((p) => side.units[p] && !side.units[p].ko);
      const lead = side.units[b];
      if (!lead || lead.ko) {
        delete side.stacks[b];
        const c = side.slots.indexOf(b);
        if (alive.length && c >= 0) {
          side.slots[c] = alive[0];
          if (alive.length > 1) side.stacks[alive[0]] = alive.slice(1);
          log(st, `${name(side.units[alive[0]])} takes over the lane.`);
        }
      } else if (alive.length) side.stacks[b] = alive; else delete side.stacks[b];
    }
    for (let c = 0; c < COLS; c++) {
      const uid = side.slots[c];
      if (uid && side.units[uid].ko) {
        side.slots[c] = null;
        if (fieldUnits(st, s).length < 3) enterFromBench(st, s, c);
      }
    }
    // keep 3 fighters fielded while reserves remain (e.g. a combo partner was KO'd but its leader still holds the lane)
    while (fieldUnits(st, s).length < 3 && side.bench.some((b) => !side.units[b].ko)) {
      const start = st.lastKoCol && st.lastKoCol[s] != null ? st.lastKoCol[s] : 0;
      let col = -1;
      for (let i = 0; i < COLS; i++) { const c = (start + i) % COLS; if (!side.slots[c]) { col = c; break; } }
      if (col < 0) break;
      enterFromBench(st, s, col);
    }
    side.bench = side.bench.filter((b) => !side.units[b].ko);
  }
  bossPhaseCheck(st);
  const dead = [0, 1].map((s) => allAlive(st, s).length === 0);
  if (dead[1] && st.sides[1].boss && !st.sides[1].bossDown) { st.sides[1].bossDown = true; st.bossesBeaten = (st.bossesBeaten || 0) + 1; }
  if (dead[0] || dead[1]) {
    if (st.mode === 'pve' && dead[1] && !dead[0] && st.wave < st.waves) { if (st.cur) endStep(st); spawnWave(st); return; }
    if (st.phase === 'over') return;
    st.phase = 'over';
    st.winner = dead[0] && dead[1] ? -1 : dead[0] ? 1 : 0;
    if (st.cur) endStep(st);
    step(st, 'info', null, 'GAME!');
    log(st, st.winner === -1 ? 'Draw!' : `GAME! ${st.rush ? (st.winner === 0 ? 'You beat every boss!' : `Boss Rush over: ${st.bossesBeaten || 0} boss${st.bossesBeaten === 1 ? '' : 'es'} defeated.`) : st.mode === 'pve' && st.winner === 0 ? 'You cleared all waves!' : st.sides[st.winner].name + ' wins!'}`);
    endStep(st);
  }
}

// ---------- plan validation & resolution ----------
// plan: { ops: [{type:'move', uid, col} | {type:'swap', uid, benchUid}], actions: { uid: {type:'attack'|'skill'|'final'|'combo', choice?, base?} } }
function applyOps(st, sideIdx, ops) {
  const side = st.sides[sideIdx];
  let swapped = false;
  const moved = [];
  for (const op of ops || []) {
    const u = side.units[op.uid];
    if (!u || u.ko || !onField(st, u)) throw new Error('Pick a fighter on the field.');
    const stacked = leaderOf(st, u);
    if (op.type === 'join') {
      const base = side.units[op.base];
      if (stacked) throw new Error(`${name(u)} is already in a combo.`);
      if (side.stacks[u.uid] && side.stacks[u.uid].length) throw new Error(`${name(u)} is leading a combo and can't join another.`);
      if (!base || base.ko || base === u || side.slots.indexOf(base.uid) < 0) throw new Error('Pick a combo leader on the field.');
      if (blockedReason(base)) throw new Error(`${name(base)} ${blockedReason(base)} and can't lead a combo.`);
      if (has(u, 'freeze')) throw new Error(`${name(u)} is Frozen and can't move.`);
      const cap = F(base).arrows.length === 1 ? 2 : F(base).arrows.length === 2 ? 1 : 0;
      if (!cap) throw new Error('3-arrow fighters can only join a combo, not lead one.');
      const cur = side.stacks[base.uid] || [];
      if (cur.length >= cap) throw new Error(`${name(base)} can only take ${cap} partner${cap > 1 ? 's' : ''}.`);
      side.slots[side.slots.indexOf(u.uid)] = null;
      side.stacks[base.uid] = [...cur, u.uid];
      moved.push(u.uid);
      continue;
    }
    if (op.type === 'disband') {
      if (!stacked) throw new Error(`${name(u)} isn't in a combo.`);
      const to = op.col;
      if (!(Number.isInteger(to) && to >= 0 && to < COLS) || side.slots[to]) throw new Error('Pick an empty lane to disband into.');
      side.stacks[stacked.uid] = side.stacks[stacked.uid].filter((x) => x !== u.uid);
      if (!side.stacks[stacked.uid].length) delete side.stacks[stacked.uid];
      side.slots[to] = u.uid;
      moved.push(u.uid);
      continue;
    }
    if (stacked) throw new Error(`${name(u)} is in a combo — disband first.`);
    if (op.type === 'move') {
      const to = op.col;
      if (!(Number.isInteger(to) && to >= 0 && to < COLS)) throw new Error('Bad lane.');
      if (has(u, 'freeze')) throw new Error(`${name(u)} is Frozen and can't move.`);
      const from = colOf(st, u);
      if (from === to) continue;
      const other = side.slots[to] ? side.units[side.slots[to]] : null;
      if (other && has(other, 'freeze')) throw new Error(`${name(other)} is Frozen and can't move.`);
      side.slots[to] = u.uid; side.slots[from] = other ? other.uid : null;
      moved.push(u.uid); if (other) moved.push(other.uid);
    } else if (op.type === 'swap') {
      if (swapped || side.swapCd > 0) throw new Error(`Swap is on cooldown (${side.swapCd}).`);
      if (side.stacks[u.uid] && side.stacks[u.uid].length) throw new Error(`${name(u)} is leading a combo — disband it first.`);
      const b = side.units[op.benchUid];
      if (!b || b.ko || !side.bench.includes(b.uid)) throw new Error('Pick a fighter on the bench.');
      if (has(u, 'freeze')) throw new Error(`${name(u)} is Frozen and can't move.`);
      side.slots[colOf(st, u)] = b.uid;
      side.bench = side.bench.map((x) => (x === b.uid ? u.uid : x));
      side.swapCd = 6; swapped = { out: u.uid, in: b.uid };
      moved.push(b.uid);
    } else throw new Error('Bad move.');
  }
  return { moved: [...new Set(moved)], swapped };
}

function validateActions(st, sideIdx, actions) {
  const side = st.sides[sideIdx];
  const out = {};
  const field = fieldUnits(st, sideIdx);
  let fsCount = 0;
  for (const u of field) {
    if (leaderOf(st, u)) { out[u.uid] = { type: 'combo' }; continue; }
    const a = (actions && actions[u.uid]) || { type: 'attack' };
    const type = ['attack', 'skill', 'final'].includes(a.type) ? a.type : 'attack';
    if (type !== 'attack' && (side.stacks[u.uid] || []).length) throw new Error(`${name(u)} is leading a combo and can only attack — disband it first.`);
    if (type === 'skill') {
      if (u.cd > 0) throw new Error(`${F(u).skill.name} is on cooldown (${u.cd}).`);
      const ch = F(u).skill.choices;
      out[u.uid] = { type, choice: ch ? (ch.includes(a.choice) ? a.choice : ch[0]) : (u.fid === 'kirby' ? a.choice || null : null) };
    } else if (type === 'final') {
      if (u.fsCd > 0) throw new Error(`${name(u)} used a Final Smash last turn.`);
      fsCount++;
      out[u.uid] = { type };
    } else out[u.uid] = { type: 'attack' };
  }
  const free = st.mode === 'pve' && side.isCpu;
  if (!free && fsCount * METER.fs > side.meter) throw new Error('Not enough Smash Meter for that many Final Smashes.');
  for (const ps of Object.values(side.stacks || {})) for (const p of ps) out[p] = { type: 'combo' };
  return { actions: out, fsCount, free };
}

function leaderAct(st, sideIdx, u) {
  const side = st.sides[sideIdx];
  const act = side.actions[u.uid] || { type: 'attack' };
  delete side.actions[u.uid]; // once it acts, its arrows go back to normal
  const freeFs = st.mode === 'pve' && side.isCpu;
  if (has(u, 'slowed')) {
    step(st, 'info', u, 'Slowed');
    delete u.statuses.slowed; log(st, `${name(u)} is Slowed and loses its action.`); ev(st, { t: 'miss', uid: u.uid });
    if (act.type === 'final' && !freeFs) { addMeter(st, sideIdx, METER.fs); log(st, 'The Smash Meter is refunded.'); }
    endStep(st); return null;
  }
  const why = blockedReason(u);
  if (why) {
    step(st, 'info', u, why);
    log(st, `${name(u)} ${why} and can't act.`); ev(st, { t: 'miss', uid: u.uid });
    if (act.type === 'final' && !freeFs) { addMeter(st, sideIdx, METER.fs); log(st, 'The Smash Meter is refunded.'); }
    endStep(st); return null;
  }
  if (act.type === 'final') {
    step(st, 'final', u, F(u).final.name);
    log(st, `FINAL SMASH! ${name(u)} — ${F(u).final.name}!`);
    stats(st, u).fs++;
    finalSmash(st, u);
    u.fsCd = FS_COOLDOWN;
    if (freeFs) u.gauge = 0;
    endStep(st);
    cleanup(st);
    return null;
  }
  let pat;
  if (act.type === 'skill' && !has(u, 'zap')) {
    const sk = F(u).skill;
    pat = unitPattern(st, u, act);
    step(st, 'skill', u, sk.name + (act.choice ? ` (${act.choice})` : ''), { skillKind: sk.kind });
    log(st, `${name(u)} uses ${sk.name}${act.choice ? ` (${act.choice})` : ''}!`);
    stats(st, u).skills++;
    SKILL_FN[u.fid](st, u, act.choice, pat);
    u.cd = sk.cd - (hasAssist(u, 'cd_reduce') ? 1 : 0);
    endStep(st);
    skillTriggersAssist(st, u);
    cleanup(st);
    const attacked = sk.kind === 'Attack' || (sk.kind === 'Copy' && !pat.none);
    if (!attacked) return null;
    if (u.fid === 'minmin') pat = unitPattern(st, u, { type: 'attack' });
  } else {
    if (act.type === 'skill') { step(st, 'info', u, 'Zapped'); log(st, `${name(u)} is Zapped — no skill, normal attack instead.`); endStep(st); }
    pat = unitPattern(st, u, { type: 'attack' });
    step(st, 'attack', u, 'Attack');
    performAttack(st, u, u, pat);
    endStep(st);
    cleanup(st);
  }
  return pat;
}

function resolveLane(st, sideIdx, u) {
  const side = st.sides[sideIdx];
  const partners = ((side.stacks || {})[u.uid] || []).slice();
  let pat = leaderAct(st, sideIdx, u);
  for (const pid of partners) {
    const p = side.units[pid];
    if (st.newWave) break; // the wave was cleared: nothing carries over to the next one
    if (!p || p.ko || st.phase === 'over' || !onField(st, p)) continue;
    const lead = leaderOf(st, p) || p;
    if (!pat || pat.none || u.ko) pat = unitPattern(st, lead, { type: 'attack' });
    const pw = blockedReason(p) || (has(p, 'slowed') ? 'is Slowed' : null);
    if (pw) { step(st, 'info', p, pw); log(st, `${name(p)} ${pw} and misses the combo.`); if (has(p, 'slowed')) delete p.statuses.slowed; endStep(st); continue; }
    step(st, 'combo', p, `Team Combo with ${name(lead)}`, { base: lead.uid });
    log(st, `Team Combo! ${name(p)} follows up for ${name(lead)}.`);
    performAttack(st, p, lead, pat);
    endStep(st);
    cleanup(st);
  }
}

function lock(st0, sideIdx, plan) {
  if (st0.phase !== 'plan') return { error: 'The battle is over.' };
  if (st0.active !== sideIdx) return { error: 'It isn\'t your turn.' };
  const st = clone(st0);
  st.timeline = []; st.cur = null;
  CUR = st;
  const side = st.sides[sideIdx];
  try {
    const { moved, swapped } = applyOps(st, sideIdx, plan && plan.ops);
    const { actions, fsCount, free } = validateActions(st, sideIdx, plan && plan.actions);
    side.actions = actions;
    if (!free) side.meter -= fsCount * METER.fs;
    step(st, 'move', null, `${side.name} moves`, { side: sideIdx, moved, swapped: swapped || null });
    if (swapped) log(st, `${side.name} swaps ${name(side.units[swapped.out])} out for ${name(side.units[swapped.in])}.`);
    endStep(st);
    for (const uid of moved) {
      const m = side.units[uid];
      if (!m || m.ko || !onField(st, m)) continue;
      const across = at(st, 1 - sideIdx, colOf(st, m));
      if (across && hasAssist(across, 'thwomp')) {
        step(st, 'assist', across, SN(across));
        const d = Math.round(pctHp(m) * 0.1); m.hp -= d;
        ev(st, { t: 'dmg', uid: m.uid, n: d }); log(st, `${SN(across)} slams ${name(m)}!`);
        if (bonus(across)) addStatus(st, m, 'stun', 1);
        if (m.hp <= 0) koUnit(st, m);
        endStep(st);
      }
    }
    cleanup(st);
    if (side.boss) { bossTurn(st, sideIdx); cleanup(st); }
    const order = side.boss ? [] : side.slots.slice();
    for (let c = 0; c < COLS && st.phase === 'plan'; c++) {
      if (st.newWave) break; // wave cleared mid-turn: the rest of this turn's attacks are dropped, not carried into the next wave
      const u = order[c] && side.units[order[c]];
      if (!u || u.ko || !onField(st, u)) continue;
      resolveLane(st, sideIdx, u);
    }
    if (st.phase === 'plan') endTurn(st);
  } catch (e) {
    CUR = null;
    return { error: e.message };
  }
  if (st.cur) endStep(st);
  CUR = null; delete st.spPending;
  return { state: st };
}

function endTurn(st) {
  const sideIdx = st.active, side = st.sides[sideIdx];
  for (const u of fieldUnits(st, sideIdx).filter((x) => hasAssist(x, 'riki'))) {
    const ns = neighbors(st, u).filter((n) => n.hp < n.maxHp);
    if (!ns.length) continue;
    step(st, 'assist', u, SN(u));
    ns.forEach((n) => healUnit(st, n, n.maxHp * (bonus(u) ? 0.15 : 0.1)));
    log(st, `${SN(u)} heals the allies beside ${name(u)}.`);
    endStep(st);
  }
  for (const u of allAlive(st, sideIdx)) {
    if (u.cd > 0) u.cd--;
    if (u.fsCd > 0) u.fsCd--;
    for (const k of Object.keys(u.statuses)) {
      u.statuses[k]--;
      if (u.statuses[k] <= 0) { delete u.statuses[k]; if (k === 'broken') u.breakCount = F(u).break; }
    }
    u.mods = u.mods.map((m) => ({ ...m, turns: m.turns - 1 })).filter((m) => m.turns > 0);
  }
  if (side.swapCd > 0) side.swapCd--;
  side.actions = {};
  for (const u of allAlive(st, 1 - sideIdx)) u.guards = [];
  cleanup(st);
  if (st.phase === 'over') return;
  if (st.newWave) { st.newWave = false; st.active = 0; } else st.active = 1 - st.active;
  st.turn++;
  startTurn(st);
}

// ---------- CPU ----------
function scorePlacement(st, sideIdx, placement) {
  const enemy = 1 - sideIdx;
  const eUnits = fieldUnits(st, enemy).map((e) => ({ u: e, c: colOf(st, e) }));
  const mine = Object.entries(placement).map(([uid, c]) => ({ u: st.sides[sideIdx].units[uid], c }));
  const occ = (list, c) => list.find((x) => x.c === c);
  let score = 0;
  for (const { u, c } of mine) {
    for (const a of F(u).arrows) {
      const t = occ(eUnits, c + OFF[a]);
      if (!t) continue;
      let s = typeMult(F(u).type, F(t.u).type);
      if (DIR[a] === F(t.u).weak) s += 0.6;
      if (t.u.hp < t.u.maxHp * 0.3) s += 0.4;
      score += s;
    }
    const across = occ(eUnits, c);
    if (across && hasAssist(across.u, 'thwomp') && colOf(st, u) !== c) score -= 0.5;
  }
  for (const { u: e, c } of eUnits) {
    for (const a of F(e).arrows) {
      const t = occ(mine, c + OFF[a]);
      if (!t) continue;
      let s = 0.8 * typeMult(F(e).type, F(t.u).type);
      if (DIR[a] === F(t.u).weak) s += 0.5;
      score -= s * (t.u.hp < t.u.maxHp * 0.3 ? 1.5 : 1);
    }
  }
  return score + rnd() * 0.3;
}

function cpuPlan(st, sideIdx) {
  if (st.sides[sideIdx].boss) return { ops: [], actions: {} }; // bosses plan their own move (intent)
  const side = st.sides[sideIdx];
  const units = fieldUnits(st, sideIdx);
  const movable = units.filter((u) => !has(u, 'freeze'));
  const frozenCols = units.filter((u) => has(u, 'freeze')).map((u) => colOf(st, u));
  const free = [0, 1, 2, 3, 4].filter((c) => !frozenCols.includes(c));
  let best = null, bestScore = -Infinity;
  const perm = (cur, used) => {
    if (cur.length === movable.length) {
      const pl = {};
      movable.forEach((u, i) => { pl[u.uid] = cur[i]; });
      units.filter((u) => has(u, 'freeze')).forEach((u) => { pl[u.uid] = colOf(st, u); });
      const s = scorePlacement(st, sideIdx, pl);
      if (s > bestScore) { bestScore = s; best = pl; }
      return;
    }
    for (const c of free) if (!used.has(c)) { used.add(c); cur.push(c); perm(cur, used); cur.pop(); used.delete(c); }
  };
  perm([], new Set());
  const ops = [];
  if (best) {
    const slots = side.slots.slice();
    for (const u of movable) {
      const to = best[u.uid], from = slots.indexOf(u.uid);
      if (to === from) continue;
      ops.push({ type: 'move', uid: u.uid, col: to });
      const other = slots[to]; slots[to] = u.uid; slots[from] = other;
    }
  }
  const actions = {};
  const pveCpu = st.mode === 'pve' && side.isCpu;
  let meter = side.meter;
  for (const u of units) {
    const sk = F(u).skill;
    if (pveCpu && u.gauge >= PVE_GAUGE) { actions[u.uid] = { type: 'final' }; continue; }
    if (!pveCpu && meter >= METER.fs && u.fsCd === 0 && rnd() < 0.7) { actions[u.uid] = { type: 'final' }; meter -= METER.fs; continue; }
    if (u.cd === 0 && rnd() < (sk.kind === 'Support' ? 0.4 : 0.75)) actions[u.uid] = { type: 'skill', choice: sk.choices ? pick(sk.choices) : null };
  }
  return { ops, actions };
}

function runCpu(st, sideIdx) {
  const r = lock(st, sideIdx, cpuPlan(st, sideIdx));
  if (r.state) return r.state;
  return lock(st, sideIdx, { ops: [], actions: {} }).state || st;
}

// ---------- Bosses ----------
const bossLevel = (st) => (st.rush ? st.wave + (st.levelBoost || 0) : { normal: 2, hard: 4 }[st.difficulty] || 2);
function spawnBoss(st, bid) {
  const B = BOSSES[bid];
  const scale = st.rush ? 1 : st.difficulty === 'hard' ? 1 : 0.85;
  if (st.rush && st.wave > 1) { // a breather between bosses
    if (st.cur) endStep(st);
    step(st, 'effect', null, 'Recover');
    for (const u of allAlive(st, 0)) healUnit(st, u, pctHp(u) * 0.3);
    log(st, 'Your team catches its breath and recovers 30% HP.');
    endStep(st);
  }
  const uid = 'u' + (++st.uidSeq);
  const maxHp = Math.round(B.hp * HP_SCALE * scale);
  const u = {
    uid, fid: bid, boss: true, form: null, skin: null, scale, aid: null, fx: null, side: 1,
    maxHp, hp: maxHp, base: { patk: B.patk * scale, pdef: B.pdef * scale, satk: B.satk * scale, sdef: B.sdef * scale },
    cd: 99, fsCd: 0, gauge: 0, statuses: {}, mods: [], breakCount: B.break, ko: false, guards: [], next: {}, timed: {},
    assistUsed: true, guileReady: false, guileCd: 0, lynUsed: true, hylianBlocked: false, metroidOn: null, c4: null, echo: null,
    phase: 1, intent: null, flying: false, diveNext: false, ultTimer: 0,
  };
  st.sides[1] = { name: B.name, slots: [null, null, uid, null, null], bench: [], units: { [uid]: u }, meter: 0, swapCd: 0, turnNo: 0, isCpu: true, stacks: {}, actions: {}, boss: uid };
  st.newWave = true;
  for (const x of Object.values(st.sides[0].units)) x.echo = null;
  step(st, 'wave', null, st.rush ? `Boss ${st.wave} of ${st.waves}: ${B.name}` : `Boss: ${B.name}`, { boss: bid });
  log(st, st.rush ? `— Boss ${st.wave} of ${st.waves}: ${B.name}! —` : `— Wave ${st.wave}: ${B.name} appears! —`);
  endStep(st);
  battleStartAssists(st, 0);
  planIntent(st, u);
}
const allBossMoves = (B) => [...B.p1, ...B.p2, B.ult, ...(B.dive ? [B.dive] : [])];
const moveOf = (u, id) => allBossMoves(BOSSES[u.fid]).find((m) => m.id === id);
// how much the boss wants to hit this fighter (sharper with AI level)
function foeValue(st, boss, t, L) {
  let v = 1;
  if (L >= 3) v += (1 - t.hp / t.maxHp) * 0.9;
  if (L >= 5 && typeMult(F(boss).type, F(t).type) > 1) v += 0.5;
  if (L >= 6 && (stackOf(st, t) > 1)) v += 0.3;
  if (L >= 7 && (has(t, 'freeze') || has(t, 'broken'))) v += 0.4; // can't step out of the way
  return v;
}
const stackOf = (st, t) => slotUnits(st, t.side, colOf(st, t)).length;
function bestCols(st, boss, w, L, smart) {
  const options = [];
  for (let c = 0; c + w <= COLS; c++) {
    let v = 0;
    for (let k = c; k < c + w; k++) for (const t of slotUnits(st, 1 - boss.side, k)) v += foeValue(st, boss, t, L);
    options.push({ cols: Array.from({ length: w }, (_, i) => c + i), v });
  }
  if (smart) return options.reduce((a, b) => (b.v > a.v ? b : a));
  const hitting = options.filter((o) => o.v > 0);
  return pick(hitting.length ? hitting : options);
}
function planIntent(st, u) {
  const B = BOSSES[u.fid], L = bossLevel(st);
  const smart = () => rnd() < Math.min(0.25 + 0.09 * L, 0.95);
  const foes = fieldUnits(st, 1 - u.side);
  const setI = (mv) => {
    const it = { id: mv.id, name: mv.name, kind: mv.kind, dmg: mv.dmg || null, power: mv.power || 0, charge: !!mv.charge, stage: mv.charge ? 'charge' : 'ready', text: mv.text };
    if (mv.kind === 'cols') it.cols = bestCols(st, u, mv.w, L, smart()).cols;
    if (mv.kind === 'track') { it.n = mv.n; it.pick = mv.pick || (L >= 4 ? 'smart' : 'random'); }
    u.intent = it;
  };
  if (u.diveNext) return setI(B.dive);
  if (u.phase === 2) {
    u.ultTimer = (u.ultTimer || 0) + 1;
    const every = Math.max(2, 5 - Math.floor(L / 2.5));
    if (u.ultTimer >= every) { u.ultTimer = 0; return setI(B.ult); }
  }
  const pool = u.phase === 2 ? [...B.p2, ...B.p2, ...B.p1] : B.p1;
  const score = (mv) => {
    if (mv.kind === 'none') return 150 * (L >= 5 ? 1.2 : 0.8);
    const dodge = L >= 4 ? 0.7 : 0.85; // lane attacks can be dodged by moving
    if (mv.kind === 'cols') return mv.power * bestCols(st, u, mv.w, L, true).v * dodge;
    if (mv.kind === 'track') return mv.power * Math.min(mv.n, foes.length || 1) * (L >= 4 ? 1.2 : 1);
    return mv.power * foes.reduce((n, t) => n + foeValue(st, u, t, L), 0);
  };
  const mv = smart() ? pool.reduce((a, b) => (score(b) > score(a) ? b : a)) : pick(pool);
  setI(mv);
}
function trackTargets(st, u, n, mode) {
  const foes = fieldUnits(st, 1 - u.side);
  if (!foes.length) return [];
  const L = bossLevel(st);
  const ranked = foes.slice().sort((a, b) => (mode === 'lowest' ? a.hp - b.hp : mode === 'highest' ? b.hp - a.hp : foeValue(st, u, b, L) - foeValue(st, u, a, L)));
  const out = [];
  for (let i = 0; i < n; i++) out.push(mode === 'random' ? pick(foes) : ranked[i % ranked.length]);
  return out;
}
function regroup(st, sideIdx, how) {
  const s = st.sides[sideIdx];
  const leaders = s.slots.filter(Boolean);
  const slots = [null, null, null, null, null];
  if (how === 'pull') {
    const start = Math.max(0, Math.min(COLS - leaders.length, 2 - Math.floor((leaders.length - 1) / 2)));
    leaders.forEach((uid, i) => { slots[start + i] = uid; });
  } else {
    const cols = shuffle([0, 1, 2, 3, 4]).slice(0, leaders.length);
    leaders.forEach((uid, i) => { slots[cols[i]] = uid; });
  }
  s.slots = slots;
  ev(st, { t: 'regroup', side: sideIdx, how });
}
function bossTurn(st, sideIdx) {
  const side = st.sides[sideIdx], u = side.units[side.boss];
  if (!u || u.ko) return;
  if (!u.intent) planIntent(st, u);
  const why = blockedReason(u);
  if (why) {
    step(st, 'info', u, why);
    log(st, `${name(u)} ${why}${u.intent && u.intent.charge && u.intent.stage === 'ready' ? ` — ${u.intent.name} is cancelled!` : ' and loses its turn.'}`);
    endStep(st);
    if (u.flying) u.flying = false;
    u.diveNext = false;
    planIntent(st, u);
    return;
  }
  const it = u.intent, mv = moveOf(u, it.id), B = BOSSES[u.fid];
  if (it.charge && it.stage === 'charge') {
    step(st, 'skill', u, `Charging ${mv.name}…`);
    log(st, `${name(u)} is charging ${mv.name}! Break it to cancel the attack.`);
    ev(st, { t: 'status', uid: u.uid, s: 'charge' });
    it.stage = 'ready';
    endStep(st);
    return;
  }
  if (mv.fx === 'fly') {
    step(st, 'skill', u, mv.name);
    u.flying = true; u.diveNext = true;
    log(st, `${name(u)} takes flight — out of reach until it dives!`);
    ev(st, { t: 'status', uid: u.uid, s: 'fly' });
    endStep(st);
    planIntent(st, u);
    return;
  }
  step(st, mv === B.ult ? 'final' : 'attack', u, mv.name, { boss: true });
  if (mv.fx === 'shuffle' || mv.fx === 'pull') { regroup(st, 1 - sideIdx, mv.fx); log(st, mv.fx === 'pull' ? `${name(u)} pulls your team toward the center!` : `${name(u)} scrambles your formation!`); }
  let targets = [];
  if (mv.kind === 'cols') for (const c of it.cols || []) targets.push(...slotUnits(st, 1 - sideIdx, c));
  else if (mv.kind === 'track') targets = trackTargets(st, u, mv.n, mv.pick || it.pick);
  else targets = fieldUnits(st, 1 - sideIdx);
  st.cur.targets = [...new Set(targets.map((t) => t.uid))];
  if (mv.kind === 'cols') st.cur.cols = (it.cols || []).slice();
  if (!targets.length) log(st, `${name(u)} uses ${mv.name}, but hits nothing!`);
  else log(st, `${name(u)} uses ${mv.name}!`);
  for (const t of targets) {
    if (t.ko) continue;
    const sts = (mv.st || []).slice();
    if (mv.rst) sts.push(pick([['burn', 2], ['zap', 1], ['poison', 3], ['slowed', 1]]));
    hit(st, u, t, { power: Math.round(mv.power * (B.pow || 1)), dmg: mv.dmg, src: F(u).type, attack: true, final: mv === B.ult, statuses: sts });
  }
  // sharper bosses press the advantage: a quick follow-up on the weakest fighter (more often at higher AI levels)
  const L = bossLevel(st);
  const fuChance = u.phase === 2 ? (L >= 3 ? Math.min(0.12 + 0.07 * (L - 3), 0.6) : 0) : (L >= 6 ? 0.08 * (L - 5) : 0);
  if (st.phase === 'plan' && rnd() < fuChance) {
    const t = trackTargets(st, u, 1, 'lowest')[0];
    if (t && !t.ko) { log(st, `${name(u)} follows up on ${name(t)}!`); hit(st, u, t, { power: Math.round(70 * (B.pow || 1)), dmg: F(u).dmg, src: F(u).type, attack: true }); st.cur.targets = [...new Set([...st.cur.targets, t.uid])]; }
  }
  if (it.id === 'dive') { u.flying = false; u.diveNext = false; }
  endStep(st);
  cleanup(st);
  if (!u.ko && st.phase === 'plan') planIntent(st, u);
}
function bossPhaseCheck(st) {
  for (const s of st.sides) {
    if (!s.boss) continue;
    const u = s.units[s.boss];
    if (!u || u.ko || u.phase !== 1 || u.hp > u.maxHp * 0.5) continue;
    u.phase = 2; u.form = 'p2';
    u.mods.push({ stat: 'patk', mult: 1.15, turns: 999 }, { stat: 'satk', mult: 1.15, turns: 999 });
    if (st.cur) endStep(st);
    step(st, 'effect', u, 'Phase 2!', { phase2: true });
    log(st, `${BOSSES[u.fid].name} is enraged! ${F(u).name !== BOSSES[u.fid].name ? `It reveals its ${F(u).name} form! ` : ''}Its attacks grow stronger.`);
    ev(st, { t: 'status', uid: u.uid, s: 'phase2' });
    endStep(st);
    if (u.intent && !(u.intent.charge && u.intent.stage === 'ready')) planIntent(st, u);
  }
}

module.exports = { newGame, lock, runCpu, cpuPlan, validateTeam, randomTeam, COLS, METER, FS_COOLDOWN, BOSSES };
