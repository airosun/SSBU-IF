// SSBU IF battle engine — server-authoritative, pure state in / state out.
const { fighters, assists, HP_SCALE } = require('./data');

const COLS = 5;
const POW = { attack: 100, partner: 90, huge: 260, arrows: 190, all: 140, lane3: 180 };
const METER = { hit: 20, adv: 10, overkill: 15, hurt: 10, brk: 15, combo: 10, max: 300, fs: 100 };
const ADV = { Attack: 'Grab', Grab: 'Shield', Shield: 'Attack' };
const ARROW_OFF = { F: 0, L: -1, R: 1 };
const ARROW_DIR = { F: 'Front', L: 'Right', R: 'Left' }; // which side of the target the hit lands on
const PVE_GAUGE = 3;

const rnd = () => Math.random();
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const clone = (o) => JSON.parse(JSON.stringify(o));
const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------- setup ----------
let uidCounter = 0;
function makeUnit(fid, aid, side, scale = 1) {
  const f = fighters[fid];
  const a = assists[aid] || null;
  const add = (k) => (a ? a[k] : 0);
  const maxHp = Math.round((f.hp + add('hp')) * HP_SCALE * scale);
  return {
    uid: 'u' + (++uidCounter), fid, aid: a ? aid : null, side,
    maxHp, hp: maxHp,
    base: {
      patk: (f.patk + add('patk')) * scale, pdef: (f.pdef + add('pdef')) * scale,
      satk: (f.satk + add('satk')) * scale, sdef: (f.sdef + add('sdef')) * scale,
    },
    cd: f.skill.startCd, meter: 0, gauge: 0,
    statuses: {}, mods: [], breakCount: f.break, ko: false,
    guards: [], next: {}, turnFx: {}, timed: {},
    skillUsed: false, fsUsed: false, assistUsed: false,
    guileReady: true, guileCd: 0, lynUsed: false, firstHitDone: false,
    hylianBlocked: false, metroidOn: null, c4: null, echo: null,
  };
}

function makeSide(name, team, side, opts = {}) {
  const units = {}, order = [];
  for (const t of team) {
    const u = makeUnit(t.fid, t.aid, side, opts.scale || 1);
    units[u.uid] = u; order.push(u.uid);
  }
  const slots = [null, null, null, null, null];
  const place = opts.placement || [0, 2, 4];
  order.slice(0, 3).forEach((uid, i) => { slots[place[i]] = uid; });
  return { name, slots, bench: order.slice(3), units, swapCd: 0, turnNo: 0, isCpu: !!opts.isCpu, combos: {}, thwompHit: {} };
}

function validateTeam(team) {
  if (!Array.isArray(team) || team.length < 3 || team.length > 6) return 'Pick 3 to 6 fighters.';
  const seenF = new Set(), seenA = new Set();
  for (const t of team) {
    if (!fighters[t.fid]) return 'Unknown fighter.';
    if (seenF.has(t.fid)) return 'Each fighter can only be picked once.';
    seenF.add(t.fid);
    if (t.aid) {
      if (!assists[t.aid]) return 'Unknown assist.';
      if (seenA.has(t.aid)) return 'Each Assist Trophy can only be used once per team.';
      seenA.add(t.aid);
    }
  }
  return null;
}

function randomTeam(n, excludeF = []) {
  const fids = shuffle(Object.keys(fighters).filter((f) => !excludeF.includes(f))).slice(0, n);
  const aids = shuffle(Object.keys(assists));
  return fids.map((fid, i) => ({ fid, aid: aids[i] }));
}

function newGame({ mode, names, teams, placements, difficulty }) {
  uidCounter = 0;
  const st = {
    mode, turn: 1, active: 0, phase: 'plan', winner: null,
    sides: [], log: [], events: [], wave: 0, waves: mode === 'pve' ? 3 : 0, difficulty: difficulty || 'normal',
  };
  st.sides.push(makeSide(names[0], teams[0], 0, { placement: placements && placements[0] }));
  if (mode === 'pve') {
    st.sides.push(makeSide('Wave 1', [], 1, { isCpu: true }));
    spawnWave(st);
    st.active = 0;
  } else {
    st.sides.push(makeSide(names[1], teams[1], 1, { placement: placements && placements[1] }));
    st.active = rnd() < 0.5 ? 0 : 1;
    const second = st.sides[1 - st.active];
    for (const u of Object.values(second.units)) u.meter = 25;
    log(st, `${st.sides[st.active].name} goes first. ${second.name}'s fighters start with 25% Smash Meter.`);
  }
  startTurn(st);
  return st;
}

function spawnWave(st) {
  st.wave++;
  const scales = { easy: [0.75, 0.85, 0.95], normal: [0.85, 0.95, 1.1], hard: [1.0, 1.1, 1.25] }[st.difficulty] || [0.85, 0.95, 1.1];
  const scale = scales[st.wave - 1];
  const exclude = Object.values(st.sides[0].units).map((u) => u.fid);
  const team = randomTeam(3, exclude);
  const side = makeSide(`Wave ${st.wave}`, team, 1, { isCpu: true, scale, placement: shuffle([0, 1, 2, 3, 4]).slice(0, 3) });
  side.turnNo = 0;
  st.sides[1] = side;
  st.newWave = true;
  log(st, `— Wave ${st.wave} of ${st.waves}: ${team.map((t) => fighters[t.fid].name).join(', ')} —`);
}

// ---------- helpers ----------
function log(st, msg) { st.log.push(msg); if (st.log.length > 200) st.log.shift(); }
function ev(st, e) { st.events.push(e); }
const F = (u) => fighters[u.fid];
const A = (u) => (u.aid ? assists[u.aid] : null);
const bonus = (u) => { const a = A(u); return !!a && a.series === F(u).series; };
const hasAssist = (u, id) => u.aid === id;
const unitBy = (st, uid) => { for (const s of st.sides) if (s.units[uid]) return s.units[uid]; return null; };
const colOf = (st, u) => st.sides[u.side].slots.indexOf(u.uid);
const onField = (st, u) => colOf(st, u) >= 0;
function at(st, side, col) {
  if (col < 0 || col >= COLS) return null;
  const uid = st.sides[side].slots[col];
  const u = uid ? st.sides[side].units[uid] : null;
  return u && !u.ko ? u : null;
}
const fieldUnits = (st, side) => st.sides[side].slots.map((uid) => (uid ? st.sides[side].units[uid] : null)).filter((u) => u && !u.ko);
const allAlive = (st, side) => Object.values(st.sides[side].units).filter((u) => !u.ko);
const has = (u, s) => (u.statuses[s] || 0) > 0;
const name = (u) => F(u).name;
const healUnit = (st, u, amt) => {
  if (u.ko) return 0;
  const h = Math.min(u.maxHp - u.hp, Math.round(amt));
  u.hp += h;
  if (h > 0) ev(st, { t: 'heal', uid: u.uid, n: h });
  return h;
};

function addStatus(st, u, s, turns) {
  if (u.ko) return;
  if (s === 'stun' && hasAssist(u, 'blackKnight') && bonus(u)) return;
  u.statuses[s] = Math.max(u.statuses[s] || 0, turns);
  ev(st, { t: 'status', uid: u.uid, s });
}

function stat(st, u, key) {
  let v = u.base[key];
  for (const m of u.mods) if (m.stat === key) v *= m.mult;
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
// o: { power, dmg ('Phys'|'Special'), atkStat?, dir?, src? (type), attack?, final?, mult?, crit?, breakExtra?, anyDir?,
//      halfDef?, noDisadv?, statuses?, forceBreak? }
function hit(st, att, tgt, o) {
  if (!tgt || tgt.ko) return 0;
  const special = o.dmg === 'Special';

  if (!o.final && !o.noGuard) {
    if (tgt.guards.includes('immune')) { log(st, `${name(tgt)} phases through the attack with Dimensional Cape.`); ev(st, { t: 'miss', uid: tgt.uid }); return 0; }
    if (hasAssist(tgt, 'guile') && tgt.guileReady) {
      tgt.guileReady = false; tgt.guileCd = 3;
      log(st, `Guile blocks the hit on ${name(tgt)}!`); ev(st, { t: 'block', uid: tgt.uid });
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
  const tArt = tgt.timed.art, aArt = att.timed.art;
  if (tArt) m *= tArt.name === 'Buster' ? 1.2 : tArt.name === 'Shield' ? 0.714 : 1;
  if (aArt && o.attack) m *= aArt.name === 'Buster' ? 1.3 : aArt.name === 'Shield' ? 0.8 : 1;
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

  let dmg = Math.max(1, Math.round(o.power * (A_ / D) * m));
  const before = tgt.hp;
  tgt.hp = Math.max(0, tgt.hp - dmg);
  if (has(tgt, 'sleep')) delete tgt.statuses.sleep;
  ev(st, { t: 'dmg', uid: tgt.uid, n: dmg, crit, adv: tm > 1, weak: false });
  const e = st.events[st.events.length - 1];

  if (!o.final) {
    att.meter = Math.min(METER.max, att.meter + METER.hit + (tm > 1 ? METER.adv : 0) + (dmg > before ? METER.overkill : 0));
  }
  tgt.meter = Math.min(METER.max, tgt.meter + METER.hurt);

  // break
  if (!has(tgt, 'broken') && !(tgt.timed.tough > 0) && tgt.hp > 0) {
    let dec = o.breakExtra || 0;
    if (o.dir && (o.anyDir || o.dir === F(tgt).weak)) { dec += 1; e.weak = true; }
    if (o.forceBreak) dec = 99;
    if (dec > 0) {
      tgt.breakCount -= dec;
      if (tgt.breakCount <= 0) breakUnit(st, att, tgt);
    }
  }

  if (tgt.hp > 0 && hasAssist(att, 'squid') && o.attack && tgt.hp < tgt.maxHp * (bonus(att) ? 0.2 : 0.15)) {
    tgt.hp = 0; log(st, `Squid Sisters' concert finishes off ${name(tgt)}!`);
  }
  if (tgt.hp <= 0) koUnit(st, tgt);
  else if (o.statuses) for (const [s, n] of o.statuses) addStatus(st, tgt, s, n);
  return dmg;
}

function breakUnit(st, att, tgt) {
  tgt.statuses.broken = 1;
  tgt.breakCount = 0;
  att.meter = Math.min(METER.max, att.meter + METER.brk);
  log(st, `SHIELD BREAK! ${name(tgt)} is dizzy.`);
  ev(st, { t: 'break', uid: tgt.uid });
  if (hasAssist(att, 'krystal')) {
    addStatus(st, tgt, 'freeze', 1);
    if (bonus(att)) tgt.mods.push({ stat: 'sdef', mult: 0.8, turns: 2 });
  }
  for (const s of st.sides) for (const u of Object.values(s.units)) if (u.metroidOn === tgt.uid) u.metroidOn = null;
}

function koUnit(st, u) {
  if (u.ko) return;
  u.ko = true; u.hp = 0;
  log(st, `${name(u)} is KO'd!`);
  ev(st, { t: 'ko', uid: u.uid });
}

// ---------- skills ----------
const enemyAcross = (st, u) => at(st, 1 - u.side, colOf(st, u));
const neighbors = (st, u) => [at(st, u.side, colOf(st, u) - 1), at(st, u.side, colOf(st, u) + 1)].filter(Boolean);
function arrowTargets(st, u, arrows) {
  const c = colOf(st, u), out = [];
  for (const a of arrows || F(u).arrows) {
    const t = at(st, 1 - u.side, c + ARROW_OFF[a]);
    if (t) out.push({ t, dir: ARROW_DIR[a], arrow: a });
  }
  return out;
}

const SKILL_FN = {
  mario: (st, u) => { u.guards.push('reflect'); },
  fox: (st, u) => { u.guards.push('reflect'); },
  peach: (st, u) => { u.guards.push('toad'); },
  bowser: (st, u) => { u.timed.tough = 2; },
  dk: (st, u) => {
    const c = colOf(st, u);
    for (const d of [-1, 0, 1]) { const t = at(st, 1 - u.side, c + d); if (t) hit(st, u, t, { power: 50, dmg: 'Phys', breakExtra: 1 }); }
  },
  link: (st, u) => { u.timed.hylian = 2; u.hylianBlocked = false; },
  zelda: (st, u) => { u.guards.push('nayru'); for (const n of neighbors(st, u)) n.guards.push('nayru'); },
  ganon: (st, u) => { u.next.mult = 1.8; u.next.anyDir = true; },
  marth: (st, u) => { u.next.mult = 1.5; u.next.breakExtra = 1; },
  ike: (st, u) => { u.turnFx.aether = true; },
  robin: (st, u) => { u.timed.levin = 2; },
  pikachu: (st, u) => { const t = enemyAcross(st, u); if (t) hit(st, u, t, { power: 90, dmg: 'Special', statuses: [['zap', 1]] }); },
  charizard: (st, u) => {
    u.next.mult = 1.5; u.next.burn = true;
    u.hp = Math.max(1, u.hp - Math.round(u.maxHp * 0.1)); ev(st, { t: 'dmg', uid: u.uid, n: Math.round(u.maxHp * 0.1) });
  },
  lucario: (st, u) => { u.guards.push('dodge'); },
  kirby: (st, u) => {
    const t = enemyAcross(st, u);
    if (!t || t.fid === 'kirby') { log(st, 'Kirby inhales... nothing to copy.'); return; }
    const sk = F(t).skill;
    log(st, `Kirby copies ${sk.name}!`);
    SKILL_FN[t.fid](st, u, sk.choices ? pick(sk.choices) : null);
  },
  mk: (st, u) => { u.guards.push('immune'); },
  samus: (st, u) => { u.turnFx.skipAttack = true; u.next.mult = 2; u.next.held = true; },
  ridley: (st, u) => { u.next.vsBroken = 2; },
  falco: (st, u) => {
    const t = enemyAcross(st, u); if (!t) return;
    t.mods.push({ stat: 'sdef', mult: 0.8, turns: 2 });
    if (!has(t, 'broken') && !(t.timed.tough > 0)) { t.breakCount -= 1; if (t.breakCount <= 0) breakUnit(st, u, t); }
  },
  ness: (st, u) => { u.guards.push('magnet'); },
  sonic: (st, u) => { u.turnFx.double = true; },
  megaman: (st, u) => { u.timed.leaf = 2; for (const n of neighbors(st, u)) n.timed.leaf = Math.max(n.timed.leaf || 0, 2); },
  ryu: (st, u) => { u.guards.push('focus'); },
  shulk: (st, u, c) => { u.timed.art = { name: ['Buster', 'Shield', 'Smash'].includes(c) ? c : 'Buster', turns: 2 }; },
  olimar: (st, u, c) => { u.turnFx.pikmin = ['Red', 'Yellow', 'Purple', 'White'].includes(c) ? c : 'Red'; },
  palutena: (st, u) => {
    for (const n of neighbors(st, u)) healUnit(st, n, n.maxHp * 0.15);
    for (const t of fieldUnits(st, 1 - u.side)) hit(st, u, t, { power: 35, dmg: 'Special' });
  },
  bayo: (st, u) => { u.guards.push('witch'); },
  minmin: (st, u, c) => { u.timed.arm = { name: ['Ramram', 'Megawatt', 'Dragon'].includes(c) ? c : 'Megawatt', turns: 2 }; },
  inkling: (st, u) => { for (const { t } of arrowTargets(st, u)) addStatus(st, t, 'inked', 2); },
  snake: (st, u) => { const t = enemyAcross(st, u); if (t) { t.c4 = { by: u.uid, side: u.side }; log(st, `C4 planted on ${name(t)}.`); } },
};

// ---------- final smashes ----------
function finalSmash(st, u) {
  const foes = fieldUnits(st, 1 - u.side);
  const front = enemyAcross(st, u);
  const c = colOf(st, u);
  const sides = [at(st, 1 - u.side, c - 1), at(st, 1 - u.side, c + 1)].filter(Boolean);
  const lane3 = [front, ...sides].filter(Boolean);
  const base = { final: true, src: F(u).type };
  const P = (p, dmg, extra = {}) => ({ ...base, power: p, dmg, ...extra });
  const arrows = () => arrowTargets(st, u).map((x) => x.t);
  switch (u.fid) {
    case 'mario': arrows().forEach((t) => hit(st, u, t, P(POW.arrows, 'Special', { statuses: [['burn', 2]] }))); break;
    case 'peach':
      foes.forEach((t) => addStatus(st, t, 'sleep', 1));
      [u, ...neighbors(st, u)].forEach((a) => healUnit(st, a, a.maxHp * 0.2)); break;
    case 'bowser': if (front) hit(st, u, front, P(POW.huge, 'Phys', { halfDef: true })); break;
    case 'dk': if (front) hit(st, u, front, P(280, 'Phys', { forceBreak: true })); break;
    case 'link': if (front) hit(st, u, front, P(POW.huge, 'Phys')); sides.forEach((t) => hit(st, u, t, P(130, 'Phys'))); break;
    case 'zelda': foes.forEach((t) => { if (t.hp < t.maxHp * 0.25) { log(st, `The Triforce seals ${name(t)}!`); koUnit(st, t); } else hit(st, u, t, P(POW.all, 'Special')); }); break;
    case 'ganon': if (front) hit(st, u, front, P(POW.huge, 'Phys')); sides.forEach((t) => addStatus(st, t, 'stun', 1)); break;
    case 'marth': if (front) hit(st, u, front, P(240, 'Phys', { crit: true })); break;
    case 'ike': arrows().forEach((t) => hit(st, u, t, P(POW.arrows, 'Phys'))); break;
    case 'robin': if (front) { hit(st, u, front, P(200, 'Special')); hit(st, u, front, P(100, 'Phys')); } break;
    case 'charizard': arrows().forEach((t) => hit(st, u, t, P(POW.arrows, F(u).dmg, { statuses: [['burn', 2]] }))); break;
    case 'mk': if (front) hit(st, u, front, P(POW.huge, 'Phys', { noDisadv: true })); break;
    case 'samus': case 'megaman': lane3.forEach((t) => hit(st, u, t, P(POW.lane3, 'Special'))); break;
    case 'ridley': foes.forEach((t) => hit(st, u, t, P(POW.all, 'Special', { mult: t.hp < t.maxHp * 0.5 ? 1.3 : 1 }))); break;
    case 'kirby': case 'olimar': foes.forEach((t) => hit(st, u, t, P(POW.all, 'Phys'))); break;
    case 'sonic': foes.forEach((t) => hit(st, u, t, P(100, 'Phys'))); u.echo = { power: 100, dmg: 'Phys' }; break;
    case 'snake': foes.forEach((t) => hit(st, u, t, P(100, 'Special'))); u.echo = { power: 100, dmg: 'Special' }; break;
    case 'ryu': if (front) hit(st, u, front, P(POW.huge, 'Phys', { forceBreak: true })); break;
    case 'shulk': if (front) { hit(st, u, front, P(200, 'Phys')); hit(st, u, front, P(60, 'Phys')); hit(st, u, front, P(60, 'Phys')); } break;
    case 'bayo': foes.forEach((t) => hit(st, u, t, P(120, 'Special', { mult: t === front ? 2 : 1 }))); break;
    case 'minmin': if (front) hit(st, u, front, P(270, 'Phys')); break;
    case 'inkling': lane3.forEach((t) => hit(st, u, t, P(170, 'Special', { statuses: [['inked', 2]] }))); break;
    default: foes.forEach((t) => hit(st, u, t, P(POW.all, 'Special'))); // pikachu, lucario, fox, falco, ness, palutena
  }
}

// ---------- assists (active) ----------
const ASSIST_FN = {
  midna: (st, u, a) => {
    const es = st.sides[1 - u.side];
    let [x, y] = Array.isArray(a && a.cols) ? a.cols : [];
    if (!(x >= 0 && x < COLS && y >= 0 && y < COLS && x !== y)) {
      const filled = es.slots.map((s, i) => (s ? i : -1)).filter((i) => i >= 0);
      x = filled[0]; y = colOf(st, u) === x ? filled[1] : colOf(st, u);
      if (x === undefined || y === undefined || x === y) { x = 0; y = 4; }
    }
    [es.slots[x], es.slots[y]] = [es.slots[y], es.slots[x]];
    log(st, `Midna drags the enemy in lane ${x + 1} and lane ${y + 1} into each other's spots!`);
    if (bonus(u)) [at(st, 1 - u.side, x), at(st, 1 - u.side, y)].filter(Boolean).forEach((t) => hit(st, u, t, { power: 60, dmg: 'Special', src: 'Dark' }));
  },
  skullKid: (st, u) => {
    st.sides[1 - u.side].slots.reverse();
    log(st, 'Skull Kid flips the enemy formation!');
    if (bonus(u)) fieldUnits(st, 1 - u.side).forEach((t) => addStatus(st, t, 'zap', 1));
  },
  chef: (st, u) => {
    const t = enemyAcross(st, u);
    if (!t) { log(st, 'Chef Kawasaki has no one to cook.'); return; }
    addStatus(st, t, 'slowed', 1); if (bonus(u)) addStatus(st, t, 'burn', 2);
    log(st, `Chef Kawasaki cooks ${name(t)}!`);
  },
  shadow: (st, u) => {
    const n = bonus(u) ? 3 : 2;
    allAlive(st, 1 - u.side).forEach((t) => { t.cd += n; });
    log(st, `Chaos Control! Enemy cooldowns +${n}.`);
  },
};

// ---------- turn flow ----------
function canAct(u) { return !u.ko && !has(u, 'stun') && !has(u, 'sleep') && !has(u, 'freeze') && !has(u, 'broken'); }
function canSkill(u) { return !u.ko && !has(u, 'zap') && !has(u, 'sleep') && !has(u, 'freeze') && !has(u, 'broken'); }
const isPartner = (side, uid) => Object.values(side.combos).some((ps) => ps.includes(uid));

function startTurn(st) {
  const side = st.sides[st.active];
  side.turnNo++;
  side.thwompHit = {};
  log(st, `— Turn ${st.turn}: ${side.name} —`);
  const enemy = 1 - st.active;
  for (const u of allAlive(st, st.active)) {
    u.guards = []; // guards set last turn already covered the enemy's turn
    u.hylianBlocked = false;
    for (const k of ['tough', 'hylian', 'levin', 'leaf']) if (u.timed[k] > 0) u.timed[k]--;
    for (const k of ['art', 'arm']) if (u.timed[k]) { u.timed[k].turns--; if (u.timed[k].turns <= 0) delete u.timed[k]; }
    if (u.guileCd > 0 && --u.guileCd === 0) u.guileReady = true;
    if (has(u, 'burn')) { const d = Math.round(u.maxHp * 0.05); u.hp -= d; ev(st, { t: 'dmg', uid: u.uid, n: d }); log(st, `${name(u)} takes ${d} Burn damage.`); }
    if (has(u, 'poison')) { const d = Math.round(u.maxHp * 0.08); u.hp -= d; ev(st, { t: 'dmg', uid: u.uid, n: d }); log(st, `${name(u)} takes ${d} Poison damage.`); }
    if (u.hp <= 0) koUnit(st, u);
  }
  // C4 planted by this side goes off
  for (const t of allAlive(st, enemy)) {
    if (t.c4 && t.c4.side === st.active) {
      const by = unitBy(st, t.c4.by); t.c4 = null;
      if (by) { log(st, `C4 detonates on ${name(t)}!`); hit(st, by, t, { power: 160, dmg: 'Special', noGuard: true }); }
    }
  }
  for (const u of fieldUnits(st, st.active)) {
    if (u.echo) { const e = u.echo; u.echo = null; log(st, `${name(u)}'s Final Smash keeps going!`); fieldUnits(st, enemy).forEach((t) => hit(st, u, t, { power: e.power, dmg: e.dmg, final: true, src: F(u).type })); }
    if (hasAssist(u, 'chainChomp')) { const t = enemyAcross(st, u); if (t) { log(st, `Chain Chomp bites ${name(t)}!`); hit(st, u, t, { power: 40, dmg: 'Phys', breakExtra: bonus(u) ? 1 : 0 }); } }
    if (hasAssist(u, 'metroid')) {
      if (side.turnNo === 1 && !u.metroidOn) { const t = enemyAcross(st, u); if (t) { u.metroidOn = t.uid; log(st, `A Metroid latches onto ${name(t)}!`); } }
      const t = u.metroidOn && unitBy(st, u.metroidOn);
      if (t && !t.ko && !has(t, 'broken')) {
        const d = Math.round(t.maxHp * (bonus(u) ? 0.08 : 0.05));
        t.hp -= d; ev(st, { t: 'dmg', uid: t.uid, n: d }); healUnit(st, u, d);
        if (t.hp <= 0) koUnit(st, t);
      } else u.metroidOn = null;
    }
    if (hasAssist(u, 'moon') && side.turnNo === (bonus(u) ? 4 : 5)) {
      log(st, 'The Moon crashes down!');
      fieldUnits(st, enemy).forEach((t) => { const d = Math.round(t.maxHp * 0.2); t.hp -= d; ev(st, { t: 'dmg', uid: t.uid, n: d }); if (t.hp <= 0) koUnit(st, t); });
    }
  }
  // PvE action gauge
  if (st.mode === 'pve' && side.isCpu) {
    for (const u of fieldUnits(st, st.active)) {
      u.gauge++;
      if (u.gauge >= PVE_GAUGE) { u.gauge = 0; log(st, `${name(u)}'s action gauge is full — ${F(u).final.name}!`); ev(st, { t: 'fs', uid: u.uid }); finalSmash(st, u); }
    }
  }
  cleanup(st);
}

function resolveAttacks(st) {
  const sideIdx = st.active, side = st.sides[sideIdx];
  for (let col = 0; col < COLS; col++) {
    const u = at(st, sideIdx, col);
    if (!u || isPartner(side, u.uid)) continue;
    if (has(u, 'slowed')) { delete u.statuses.slowed; log(st, `${name(u)} is Slowed and loses its attack.`); continue; }
    if (!canAct(u)) continue;
    if (u.turnFx.skipAttack) { log(st, `${name(u)} charges up.`); continue; }
    const partners = (side.combos[u.uid] || []).map((id) => side.units[id]).filter((p) => p && !p.ko && canAct(p) && !has(p, 'slowed'));
    const group = [u, ...partners];
    ev(st, { t: 'attack', uid: u.uid, partners: partners.map((p) => p.uid) });
    if (partners.length) log(st, `Team Combo! ${group.map(name).join(' + ')}`);
    for (const a of group) {
      if (u.ko || a.ko) continue;
      const isP = a !== u;
      if (has(a, 'bleed')) { const d = Math.round(a.maxHp * 0.05); a.hp -= d; ev(st, { t: 'dmg', uid: a.uid, n: d }); if (a.hp <= 0) { koUnit(st, a); continue; } }
      let arrows = F(u).arrows;
      if (a.timed.arm && a.timed.arm.name === 'Megawatt' && !isP) arrows = arrows.includes('F') ? ['F'] : [arrows[0]];
      const targets = arrowTargets(st, u, arrows);
      const nx = a.next || {};
      for (const { t, dir, arrow } of targets) {
        const hits = a.turnFx.double ? [0.6, 0.6] : [1];
        for (const hm of hits) {
          if (t.ko) continue;
          const statuses = [];
          if (hasAssist(a, 'ghirahim')) statuses.push(['bleed', bonus(a) ? 4 : 3]);
          if (hasAssist(a, 'wily') && rnd() < (bonus(a) ? 0.5 : 0.3)) statuses.push([pick(['burn', 'freeze', 'zap']), pick([2, 1, 1])]);
          let dmgType = isP ? F(u).dmg : F(a).dmg;
          let atkStat = null;
          if (a.timed.arm && a.timed.arm.name === 'Ramram') { dmgType = 'Special'; atkStat = 'patk'; }
          if (dmgType === 'Special' && hasAssist(a, 'phosphora')) statuses.push(['zap', 1]);
          if (a.timed.levin > 0) statuses.push(['zap', 1]);
          if (nx.burn) statuses.push(['burn', 2]);
          const pk = a.turnFx.pikmin;
          if (pk === 'Red') statuses.push(['burn', 2]);
          if (pk === 'Yellow') statuses.push(['zap', 1]);
          if (pk === 'White') statuses.push(['poison', 3]);
          let breakExtra = (nx.breakExtra || 0) + (pk === 'Purple' ? 1 : 0) + (a.timed.art && a.timed.art.name === 'Smash' ? 1 : 0) + (a.timed.arm && a.timed.arm.name === 'Dragon' ? 1 : 0);
          if (hasAssist(a, 'klaptrap') && !a.firstHitDone) { breakExtra += 1; if (bonus(a)) t.mods.push({ stat: 'pdef', mult: 0.9, turns: 2 }); }
          let mult = hm * (nx.mult || 1);
          if (nx.vsBroken && has(t, 'broken')) mult *= nx.vsBroken;
          let crit = !!nx.crit;
          if (hasAssist(a, 'lyn') && !a.lynUsed) { crit = true; a.lynUsed = true; }
          const d = hit(st, a, t, {
            power: isP ? POW.partner : POW.attack, dmg: dmgType, atkStat, dir, src: F(u).type, attack: true,
            mult, crit, breakExtra, anyDir: !!nx.anyDir, statuses,
          });
          a.firstHitDone = true;
          if (isP) a.meter = Math.min(METER.max, a.meter + METER.combo);
          if (a.turnFx.aether && d > 0) healUnit(st, a, d * 0.3);
          if (arrow === 'F' && hasAssist(a, 'hammerBro') && d > 0) {
            const c = colOf(st, t);
            [at(st, 1 - sideIdx, c - 1), at(st, 1 - sideIdx, c + 1)].filter(Boolean).forEach((s) => hit(st, a, s, { power: (isP ? POW.partner : POW.attack) * (bonus(a) ? 0.4 : 0.25), dmg: dmgType, src: F(u).type }));
          }
          if (a.timed.levin > 0) {
            const c = colOf(st, t);
            [at(st, 1 - sideIdx, c - 1), at(st, 1 - sideIdx, c + 1)].filter(Boolean).forEach((s) => hit(st, a, s, { power: POW.attack * 0.3, dmg: dmgType, src: F(u).type, statuses: [['zap', 1]] }));
          }
        }
      }
      if (targets.length) a.next = {};
    }
  }
}

function cleanup(st) {
  // KO replacement from the bench + combo cleanup + win check
  for (let s = 0; s < 2; s++) {
    const side = st.sides[s];
    for (let c = 0; c < COLS; c++) {
      const uid = side.slots[c];
      if (uid && side.units[uid].ko) {
        side.slots[c] = null;
        const nextUid = side.bench.find((b) => !side.units[b].ko);
        if (nextUid) {
          side.bench = side.bench.filter((b) => b !== nextUid);
          side.slots[c] = nextUid;
          log(st, `${name(side.units[nextUid])} jumps in from the bench!`);
          ev(st, { t: 'enter', uid: nextUid });
        }
      }
    }
    side.bench = side.bench.filter((b) => !side.units[b].ko);
    for (const [b, ps] of Object.entries(side.combos)) {
      side.combos[b] = ps.filter((p) => side.units[p] && !side.units[p].ko);
      if (!side.units[b] || side.units[b].ko || !side.combos[b].length) delete side.combos[b];
    }
  }
  const dead = [0, 1].map((s) => allAlive(st, s).length === 0);
  if (dead[0] || dead[1]) {
    if (st.mode === 'pve' && dead[1] && !dead[0] && st.wave < st.waves) {
      spawnWave(st);
      return;
    }
    st.phase = 'over';
    st.winner = dead[0] && dead[1] ? -1 : dead[0] ? 1 : 0;
    log(st, st.winner === -1 ? 'Draw!' : `GAME! ${st.mode === 'pve' && st.winner === 0 ? 'You cleared all waves!' : st.sides[st.winner].name + ' wins!'}`);
  }
}

function endTurn(st) {
  const side = st.sides[st.active];
  resolveAttacks(st);
  // end-of-turn for the active side
  for (const u of fieldUnits(st, st.active)) {
    if (hasAssist(u, 'riki')) neighbors(st, u).forEach((n) => healUnit(st, n, n.maxHp * (bonus(u) ? 0.15 : 0.1)));
  }
  for (const u of allAlive(st, st.active)) {
    if (u.cd > 0) u.cd--;
    for (const k of Object.keys(u.statuses)) {
      u.statuses[k]--;
      if (u.statuses[k] <= 0) {
        delete u.statuses[k];
        if (k === 'broken') u.breakCount = F(u).break;
      }
    }
    u.mods = u.mods.map((m) => ({ ...m, turns: m.turns - 1 })).filter((m) => m.turns > 0);
    if (!u.next.held) u.turnFx = {}; else { u.turnFx = {}; delete u.next.held; }
    u.skillUsed = false; u.fsUsed = false; u.firstHitDone = false;
  }
  if (side.swapCd > 0) side.swapCd--;
  side.combos = {};
  // the enemy's guards only covered this turn
  for (const u of allAlive(st, 1 - st.active)) {
    u.guards = u.guards.filter((g) => g === 'nayru-keep');
  }
  cleanup(st);
  if (st.phase === 'over') return;
  // a new wave starts on the player's turn
  if (st.newWave) { st.newWave = false; st.active = 0; } else st.active = 1 - st.active;
  st.turn++;
  startTurn(st);
}

// ---------- actions ----------
function apply(st0, sideIdx, action) {
  if (st0.phase !== 'plan') return { error: 'The battle is over.' };
  if (st0.active !== sideIdx) return { error: 'It isn\'t your turn.' };
  const st = clone(st0);
  st.events = [];
  const side = st.sides[sideIdx];
  const u = action.uid ? side.units[action.uid] : null;
  const need = (cond, msg) => { if (!cond) throw new Error(msg); };
  try {
    switch (action.type) {
      case 'move': {
        need(u && !u.ko && onField(st, u), 'Pick a fighter on the field.');
        const to = action.col;
        need(Number.isInteger(to) && to >= 0 && to < COLS, 'Bad slot.');
        need(!has(u, 'freeze'), `${name(u)} is Frozen and can't move.`);
        const from = colOf(st, u);
        if (from === to) break;
        const other = side.slots[to] ? side.units[side.slots[to]] : null;
        need(!other || !has(other, 'freeze'), `${other && name(other)} is Frozen and can't move.`);
        side.slots[to] = u.uid; side.slots[from] = other ? other.uid : null;
        for (const m of [u, other].filter(Boolean)) {
          const across = at(st, 1 - sideIdx, colOf(st, m));
          if (across && hasAssist(across, 'thwomp') && !side.thwompHit[m.uid]) {
            side.thwompHit[m.uid] = true;
            const d = Math.round(m.maxHp * 0.1); m.hp -= d;
            ev(st, { t: 'dmg', uid: m.uid, n: d }); log(st, `Thwomp slams down on ${name(m)}!`);
            if (bonus(across)) addStatus(st, m, 'stun', 1);
            if (m.hp <= 0) koUnit(st, m);
          }
        }
        cleanup(st);
        break;
      }
      case 'skill': {
        need(u && !u.ko && onField(st, u), 'Pick a fighter on the field.');
        need(u.cd === 0, `${F(u).skill.name} is on cooldown (${u.cd}).`);
        need(!u.skillUsed, 'Already used this turn.');
        need(canSkill(u), `${name(u)} can't use skills right now.`);
        if (u.fid === 'kirby') need(enemyAcross(st, u), 'Inhale needs an enemy across from Kirby.');
        log(st, `${name(u)} uses ${F(u).skill.name}${action.choice ? ` (${action.choice})` : ''}!`);
        ev(st, { t: 'skill', uid: u.uid });
        SKILL_FN[u.fid](st, u, action.choice);
        u.cd = F(u).skill.cd; u.skillUsed = true;
        cleanup(st);
        break;
      }
      case 'final': {
        need(u && !u.ko && onField(st, u), 'Pick a fighter on the field.');
        need(u.meter >= METER.fs, 'Smash Meter isn\'t full.');
        need(!u.fsUsed, 'Already used a Final Smash this turn.');
        need(!has(u, 'sleep') && !has(u, 'freeze') && !has(u, 'broken'), `${name(u)} can't move right now.`);
        u.meter -= METER.fs; u.fsUsed = true;
        log(st, `FINAL SMASH! ${name(u)} — ${F(u).final.name}!`);
        ev(st, { t: 'fs', uid: u.uid });
        finalSmash(st, u);
        cleanup(st);
        break;
      }
      case 'assist': {
        need(u && !u.ko && onField(st, u), 'Pick a fighter on the field.');
        need(u.aid && assists[u.aid].active, 'This Assist Trophy triggers on its own.');
        need(!u.assistUsed, 'Already used this battle.');
        need(!has(u, 'sleep') && !has(u, 'freeze') && !has(u, 'broken'), `${name(u)} can't call an assist right now.`);
        u.assistUsed = true;
        ev(st, { t: 'assist', uid: u.uid });
        ASSIST_FN[u.aid](st, u, action);
        cleanup(st);
        break;
      }
      case 'combo': {
        const base = side.units[action.base];
        need(u && base && !u.ko && !base.ko && onField(st, u) && onField(st, base), 'Both fighters need to be on the field.');
        need(u !== base, 'Pick a different base.');
        const cap = F(base).arrows.length === 1 ? 2 : F(base).arrows.length === 2 ? 1 : 0;
        need(cap > 0, '3-arrow fighters can only join a combo, not be the base.');
        need(!side.combos[u.uid], `${name(u)} is already a combo base.`);
        need(!isPartner(side, base.uid), `${name(base)} is already a partner.`);
        need(!isPartner(side, u.uid), `${name(u)} is already in a combo.`);
        const cur = side.combos[base.uid] || [];
        need(cur.length < cap, `${name(base)} can only take ${cap} partner${cap > 1 ? 's' : ''}.`);
        side.combos[base.uid] = [...cur, u.uid];
        log(st, `${name(u)} joins ${name(base)} for a Team Combo.`);
        break;
      }
      case 'uncombo': {
        for (const b of Object.keys(side.combos)) { side.combos[b] = side.combos[b].filter((p) => p !== action.uid); if (!side.combos[b].length) delete side.combos[b]; }
        delete side.combos[action.uid];
        break;
      }
      case 'swap': {
        const b = side.units[action.benchUid];
        need(side.swapCd === 0, `Swap is on cooldown (${side.swapCd}).`);
        need(u && !u.ko && onField(st, u), 'Pick a fighter on the field.');
        need(b && !b.ko && side.bench.includes(b.uid), 'Pick a fighter on the bench.');
        need(!has(u, 'freeze'), `${name(u)} is Frozen and can't move.`);
        const c = colOf(st, u);
        side.slots[c] = b.uid;
        side.bench = side.bench.map((x) => (x === b.uid ? u.uid : x));
        side.swapCd = 5;
        for (const k of Object.keys(side.combos)) { side.combos[k] = side.combos[k].filter((p) => p !== u.uid); if (!side.combos[k].length || k === u.uid) delete side.combos[k]; }
        log(st, `${side.name} swaps ${name(u)} out for ${name(b)}.`);
        break;
      }
      case 'end': endTurn(st); break;
      default: throw new Error('Unknown action.');
    }
  } catch (e) {
    return { error: e.message };
  }
  return { state: st };
}

// ---------- CPU ----------
function scorePlacement(st, sideIdx, placement) {
  // placement: map uid -> col for this side's field units
  const enemy = 1 - sideIdx;
  const eUnits = fieldUnits(st, enemy).map((e) => ({ u: e, c: colOf(st, e) }));
  const mine = Object.entries(placement).map(([uid, c]) => ({ u: st.sides[sideIdx].units[uid], c }));
  const occupied = (list, c) => list.find((x) => x.c === c);
  let score = 0;
  for (const { u, c } of mine) {
    for (const a of F(u).arrows) {
      const t = occupied(eUnits, c + ARROW_OFF[a]);
      if (!t) continue;
      let s = 1 * typeMult(F(u).type, F(t.u).type);
      if (ARROW_DIR[a] === F(t.u).weak) s += 0.6;
      if (t.u.hp < t.u.maxHp * 0.3) s += 0.4;
      score += s;
    }
    const across = occupied(eUnits, c);
    if (across && hasAssist(across.u, 'thwomp')) score -= 0.5;
  }
  for (const { u: e, c } of eUnits) {
    for (const a of F(e).arrows) {
      const t = occupied(mine, c + ARROW_OFF[a]);
      if (!t) continue;
      let s = 0.8 * typeMult(F(e).type, F(t.u).type);
      if (ARROW_DIR[a] === F(t.u).weak) s += 0.5;
      score -= s * (t.u.hp < t.u.maxHp * 0.3 ? 1.5 : 1);
    }
  }
  return score + rnd() * 0.3;
}

function cpuActions(st, sideIdx) {
  const acts = [];
  const side = st.sides[sideIdx];
  const units = fieldUnits(st, sideIdx);
  // reposition
  const movable = units.filter((u) => !has(u, 'freeze'));
  const frozenCols = units.filter((u) => has(u, 'freeze')).map((u) => colOf(st, u));
  const free = [0, 1, 2, 3, 4].filter((c) => !frozenCols.includes(c));
  let best = null, bestScore = -Infinity;
  const perm = (arr, k, cur, used) => {
    if (cur.length === k) {
      const pl = {};
      movable.forEach((u, i) => { pl[u.uid] = cur[i]; });
      units.filter((u) => has(u, 'freeze')).forEach((u) => { pl[u.uid] = colOf(st, u); });
      const s = scorePlacement(st, sideIdx, pl);
      if (s > bestScore) { bestScore = s; best = pl; }
      return;
    }
    for (const c of arr) if (!used.has(c)) { used.add(c); cur.push(c); perm(arr, k, cur, used); cur.pop(); used.delete(c); }
  };
  perm(free, movable.length, [], new Set());
  if (best) for (const u of movable) acts.push({ type: 'move', uid: u.uid, col: best[u.uid] });
  // meter FS (PvP CPU only — PvE enemies use the action gauge)
  if (!(st.mode === 'pve' && side.isCpu)) for (const u of units) if (u.meter >= METER.fs) acts.push({ type: 'final', uid: u.uid });
  for (const u of units) {
    const sk = F(u).skill;
    if (rnd() < 0.8) acts.push({ type: 'skill', uid: u.uid, choice: sk.choices ? pick(sk.choices) : null });
    if (u.aid && assists[u.aid].active && rnd() < 0.35) acts.push({ type: 'assist', uid: u.uid, cols: [Math.floor(rnd() * 5), Math.floor(rnd() * 5)] });
  }
  // simple combo: a 3-arrow fighter with no targets joins a 1-arrow base that has a target
  acts.push({ type: 'end' });
  return acts;
}

function runCpu(st, sideIdx) {
  let cur = st;
  const allEvents = [];
  for (const a of cpuActions(cur, sideIdx)) {
    if (cur.phase !== 'plan' || cur.active !== sideIdx) break;
    const r = apply(cur, sideIdx, a);
    if (r.state) { cur = r.state; allEvents.push(...cur.events); }
  }
  cur.events = allEvents;
  return cur;
}

// ---------- views ----------
function view(st) {
  return st; // full information game — no hidden info
}

module.exports = { newGame, apply, runCpu, validateTeam, randomTeam, view, COLS, METER };
