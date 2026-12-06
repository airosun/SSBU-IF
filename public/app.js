/* SSBU IF client */
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const socket = io();

let DATA = null;
let room = null, you = 0, state = null, prevState = null;
let team = []; // [{fid, aid}]
let focusF = null;
let sel = null; // selected uid
let mode = null; // 'move' | 'combo' | 'swap' | 'midna' | 'choice'
let midnaCols = [];
let inspect = null; // inspected enemy uid

const token = localStorage.getItem('ssbuif-token') || (() => { const t = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('ssbuif-token', t); return t; })();
$('#name').value = localStorage.getItem('ssbuif-name') || '';

const ARROW_ICON_ME = { F: '↑', L: '↖', R: '↗' };
const ARROW_ICON_EN = { F: '↓', L: '↙', R: '↘' };
const STATUS_SHORT = { burn: 'Burn', poison: 'Psn', bleed: 'Bleed', zap: 'Zap', stun: 'Stun', sleep: 'Zzz', freeze: 'Frz', slowed: 'Slow', inked: 'Ink', broken: 'Dizzy' };

function initials(n) { return n.split(/\s+/).map((w) => w[0]).join('').slice(0, 2); }
function portrait(f) { return `<div class="portrait"><img src="images/${f.art}.png" alt="" onerror="this.remove()"><span>${initials(f.name)}</span></div>`; }
function show(id) { document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === id)); }
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2400); }
function banner(text) { const b = document.createElement('div'); b.className = 'banner'; b.textContent = text; document.body.appendChild(b); setTimeout(() => b.remove(), 1500); }
const myName = () => { const n = $('#name').value.trim() || 'Player'; localStorage.setItem('ssbuif-name', n); return n; };

fetch('/api/data').then((r) => r.json()).then((d) => {
  DATA = d;
  const saved = JSON.parse(localStorage.getItem('ssbuif-team') || '[]');
  team = saved.filter((t) => DATA.fighters[t.fid]).map((t) => ({ fid: t.fid, aid: DATA.assists[t.aid] ? t.aid : null }));
  const lastRoom = sessionStorage.getItem('ssbuif-room');
  if (lastRoom) socket.emit('join', { code: lastRoom, name: myName(), token });
});

// ---------- home ----------
$('#btnCreate').onclick = () => socket.emit('create', { name: myName(), token, mode: 'pvp' });
$('#btnJoin').onclick = () => { const c = $('#joinCode').value.trim().toUpperCase(); if (c.length !== 4) return toast('Enter the 4-letter room code.'); socket.emit('join', { code: c, name: myName(), token }); };
$('#btnPve').onclick = () => socket.emit('create', { name: myName(), token, mode: 'pve', difficulty: $('#difficulty').value });
$('#btnHow').onclick = () => $('#how').classList.add('open');
$('#btnHowClose').onclick = () => $('#how').classList.remove('open');
const leave = () => { socket.emit('leave'); sessionStorage.removeItem('ssbuif-room'); room = null; state = null; show('home'); $('#result').classList.remove('open'); };
$('#btnLeave').onclick = leave;
$('#btnQuit').onclick = () => { if (confirm('Leave this battle?')) leave(); };

socket.on('fail', (m) => { toast(m); if (m === 'Room not found.') sessionStorage.removeItem('ssbuif-room'); });
socket.on('room', (r) => {
  room = r; you = r.you;
  sessionStorage.setItem('ssbuif-room', r.code);
  if (!r.started) { state = null; $('#result').classList.remove('open'); show('builder'); renderBuilder(); }
});
socket.on('state', ({ state: s, you: y }) => {
  you = y; prevState = state; state = s;
  if (!document.querySelector('#battle.active')) { sel = null; mode = null; show('battle'); }
  renderBattle();
});

// ---------- builder ----------
function renderBuilder() {
  if (!DATA || !room) return;
  $('#roomInfo').textContent = room.mode === 'pve' ? '' : room.code;
  const me = room.players[you];
  $('#lobby').innerHTML = room.mode === 'pve'
    ? `<span class="p">Solo vs CPU</span>`
    : room.players.map((p, i) => p ? `<span class="p ${p.ready ? 'ready' : ''}">${esc(p.name)}${i === you ? ' (you)' : ''} · ${p.ready ? 'ready' : 'building'}${p.connected ? '' : ' · offline'}</span>` : `<span class="p">Waiting for opponent… share code <b>${room.code}</b></span>`).join('');
  const usedA = new Set(team.map((t) => t.aid).filter(Boolean));
  let html = '';
  for (let i = 0; i < 6; i++) {
    const t = team[i];
    const lbl = i < 3 ? `Starter ${i + 1}` : `Bench ${i - 2}`;
    if (!t) { html += `<div class="tslot"><span class="lbl">${lbl}</span><span class="muted" style="font-size:12px">Empty</span></div>`; continue; }
    const f = DATA.fighters[t.fid];
    const opts = ['<option value="">— Assist —</option>'].concat(Object.values(DATA.assists).map((a) => `<option value="${a.id}" ${a.id === t.aid ? 'selected' : ''} ${usedA.has(a.id) && a.id !== t.aid ? 'disabled' : ''}>${esc(a.name)}${a.series === f.series ? ' ★' : ''}</option>`)).join('');
    const a = t.aid && DATA.assists[t.aid];
    html += `<div class="tslot filled"><button class="x" data-rm="${i}">✕</button><span class="lbl">${lbl}</span>
      <span class="nm" data-focus="${f.id}"><i class="tdot t-${f.type}"></i>${esc(f.name)}</span>
      <select data-ast="${i}">${opts}</select>${a && a.series === f.series ? '<span class="star">★ series bonus</span>' : ''}</div>`;
  }
  $('#team').innerHTML = html;
  $('#team').querySelectorAll('[data-rm]').forEach((b) => b.onclick = () => { team.splice(+b.dataset.rm, 1); saveTeam(); renderBuilder(); });
  $('#team').querySelectorAll('[data-ast]').forEach((s) => s.onchange = () => { team[+s.dataset.ast].aid = s.value || null; saveTeam(); renderBuilder(); });
  $('#team').querySelectorAll('[data-focus]').forEach((s) => s.onclick = () => { focusF = s.dataset.focus; renderBuilder(); });

  $('#fGrid').innerHTML = Object.values(DATA.fighters).map((f) => `<div class="gcell ${team.some((t) => t.fid === f.id) ? 'picked' : ''} ${focusF === f.id ? 'focus' : ''}" data-f="${f.id}">${portrait(f)}<div class="nm"><i class="tdot t-${f.type}"></i> ${esc(f.name)}</div></div>`).join('');
  $('#fGrid').querySelectorAll('.gcell').forEach((c) => c.onclick = () => {
    const id = c.dataset.f;
    if (focusF === id && !team.some((t) => t.fid === id) && team.length < 6) { team.push({ fid: id, aid: null }); saveTeam(); }
    else if (focusF === id && team.some((t) => t.fid === id)) { team = team.filter((t) => t.fid !== id); saveTeam(); }
    focusF = id; renderBuilder();
  });
  $('#fDetail').innerHTML = focusF ? fighterDetail(DATA.fighters[focusF], true) : '<p class="muted">Tap a fighter to see their kit, tap again to add them. Your first 3 picks start on the field; picks 4–6 wait on the bench.</p>';
  const ready = me && me.ready;
  $('#btnReady').textContent = ready ? 'Waiting for opponent…' : team.length < 3 ? `Pick ${3 - team.length} more` : 'Ready';
  $('#btnReady').disabled = ready || team.length < 3;
}
function saveTeam() { localStorage.setItem('ssbuif-team', JSON.stringify(team)); }
$('#btnRandom').onclick = () => {
  const fs = Object.keys(DATA.fighters).sort(() => Math.random() - .5).slice(0, 6);
  const as = Object.keys(DATA.assists).sort(() => Math.random() - .5);
  team = fs.map((fid, i) => ({ fid, aid: as[i] })); saveTeam(); renderBuilder();
};
$('#btnReady').onclick = () => socket.emit('team', { team, placement: [0, 2, 4] });

function arrowStr(f, enemy) { return f.arrows.map((a) => (enemy ? ARROW_ICON_EN : ARROW_ICON_ME)[a]).join(' '); }
function fighterDetail(f, picking) {
  const inTeam = team.some((t) => t.fid === f.id);
  return `<h3><i class="tdot t-${f.type}"></i>${esc(f.name)} <span class="muted" style="font-size:12px;font-weight:400">${esc(f.series)}</span></h3>
  <div class="chips"><span class="chip">${f.type}</span><span class="chip">${f.dmg === 'Phys' ? 'Physical' : 'Special'}</span><span class="chip">Arrows ${arrowStr(f)}</span><span class="chip">Weak: ${f.weak} · Break ${f.break}</span></div>
  <div class="stats"><div><b>${f.hp * 10}</b><small>HP</small></div><div><b>${f.patk}</b><small>P.Atk</small></div><div><b>${f.pdef}</b><small>P.Def</small></div><div><b>${f.satk}</b><small>S.Atk</small></div><div><b>${f.sdef}</b><small>S.Def</small></div></div>
  <div class="kit"><p><b>${esc(f.skill.name)}</b> <span class="muted">CD ${f.skill.cd} · ready turn ${f.skill.startCd + 1}</span> — ${esc(f.skill.text)}</p>
  <p><b>${esc(f.final.name)}</b> <span class="muted">Final Smash</span> — ${esc(f.final.text)}</p></div>
  ${picking ? `<p class="muted" style="margin:6px 0 0">${inTeam ? 'Tap again to remove.' : team.length >= 6 ? 'Team is full.' : 'Tap again to add to your team.'}</p>` : ''}`;
}

// ---------- battle ----------
const unitById = (uid) => { for (const s of state.sides) if (s.units[uid]) return s.units[uid]; return null; };
const colOf = (u) => state.sides[u.side].slots.indexOf(u.uid);
const isMyTurn = () => state && state.phase === 'plan' && state.active === you;
const has = (u, s) => (u.statuses[s] || 0) > 0;
function comboRole(side, uid) {
  if (side.combos[uid]) return 'base';
  if (Object.values(side.combos).some((p) => p.includes(uid))) return 'partner';
  return null;
}

function targetsOf(u) {
  const f = DATA.fighters[u.fid], c = colOf(u), out = [];
  const enemy = state.sides[1 - u.side];
  let arrows = f.arrows;
  if (u.timed.arm && u.timed.arm.name === 'Megawatt') arrows = arrows.includes('F') ? ['F'] : [arrows[0]];
  for (const a of arrows) {
    const cc = c + { F: 0, L: -1, R: 1 }[a];
    if (cc < 0 || cc > 4) continue;
    const uid = enemy.slots[cc];
    if (uid && !enemy.units[uid].ko) out.push({ uid, dir: { F: 'Front', L: 'Right', R: 'Left' }[a] });
  }
  return out;
}

function cardHTML(u, enemy, extra = '') {
  const f = DATA.fighters[u.fid];
  const side = state.sides[u.side];
  const hpPct = Math.max(0, u.hp / u.maxHp * 100);
  const hpCls = hpPct < 25 ? 'low' : hpPct < 55 ? 'mid' : '';
  const weakPos = f.weak === 'Front' ? (enemy ? 'bottom' : 'top') : f.weak === 'Left' ? 'left' : 'right';
  const pips = Array.from({ length: f.break }, (_, i) => `<i class="${i < u.breakCount ? 'on' : ''}"></i>`).join('');
  const sts = Object.entries(u.statuses).filter(([, n]) => n > 0).map(([s]) => `<span>${STATUS_SHORT[s] || s}</span>`);
  const buffs = [];
  if (u.timed.tough > 0) buffs.push('Tough'); if (u.timed.hylian > 0) buffs.push('Shield'); if (u.timed.leaf > 0) buffs.push('Leaf'); if (u.timed.levin > 0) buffs.push('Levin');
  if (u.timed.art) buffs.push(u.timed.art.name); if (u.timed.arm) buffs.push(u.timed.arm.name);
  if (u.guards.length) buffs.push('Guard'); if (u.next && (u.next.mult || u.next.crit)) buffs.push('Charged'); if (u.c4) sts.push('<span>C4</span>');
  const pve = state.mode === 'pve' && u.side === 1;
  const meter = pve
    ? `<div class="bar2 gauge"><i style="width:${u.gauge / 3 * 100}%"></i></div>`
    : `<div class="bar2 meter ${u.meter >= 100 ? 'full' : ''}"><i style="width:${u.meter / 3}%"></i></div>`;
  const role = comboRole(side, u.uid);
  const cd = u.cd > 0 ? `<span class="badge">CD ${u.cd}</span>` : `<span class="badge ready">SKILL</span>`;
  const ast = u.aid ? `<span class="badge ast" title="${esc(DATA.assists[u.aid].name)}">${DATA.assists[u.aid].series === f.series ? '★' : 'A'}</span>` : '';
  return `<div class="card ${has(u, 'broken') ? 'broken' : ''} ${role || ''} ${extra}" data-uid="${u.uid}">
    <span class="weak ${weakPos}"></span>${cd}${ast}
    ${portrait(f)}
    <div class="nm"><i class="tdot t-${f.type}"></i>${esc(f.name)}</div>
    <div class="bar2 hp ${hpCls}"><i style="width:${hpPct}%"></i></div>
    <div class="hpnum"><span>${u.hp}</span><span>${pve ? 'gauge' : Math.floor(u.meter) + '%'}</span></div>
    ${meter}
    <div class="arrows">${f.arrows.map((a) => `<span>${(enemy ? ARROW_ICON_EN : ARROW_ICON_ME)[a]}</span>`).join('')}</div>
    <div class="pips">${pips}</div>
    <div class="sts">${sts.join('')}${buffs.map((b) => `<span class="buff">${b}</span>`).join('')}</div>
  </div>`;
}

function renderBattle() {
  if (!state || !DATA) return;
  const me = state.sides[you], en = state.sides[1 - you];
  const selU = sel && me.units[sel] && !me.units[sel].ko ? me.units[sel] : null;
  if (!selU) { sel = null; if (mode !== 'midna') mode = null; }
  const tgts = selU && colOf(selU) >= 0 ? targetsOf(selU) : [];
  const turnTxt = state.phase === 'over' ? 'Battle over' : isMyTurn() ? 'Your turn' : `${esc(en.name)}'s turn`;
  $('#turnInfo').innerHTML = `${turnTxt} <span class="muted" style="font-weight:400">· T${state.turn}${state.mode === 'pve' ? ` · Wave ${state.wave}/${state.waves}` : ''}</span>`;
  $('#enemyName').innerHTML = `<span>${esc(en.name)}</span><span>${state.mode === 'pvp' ? `Swap CD ${en.swapCd}` : ''}</span>`;
  $('#myName').innerHTML = `<span>${esc(me.name)} (you)</span><span>Swap ${me.swapCd ? 'CD ' + me.swapCd : 'ready'}</span>`;

  // rows
  const row = (side, enemy) => side.slots.map((uid, c) => {
    const u = uid ? side.units[uid] : null;
    let extra = '';
    if (u) {
      if (!enemy && sel === uid) extra += ' selected';
      if (enemy) { const t = tgts.find((x) => x.uid === uid); if (t) extra += ' targeted' + (t.dir === DATA.fighters[u.fid].weak && !has(u, 'broken') ? ' weakhit' : ''); if (mode === 'midna' && midnaCols.includes(c)) extra += ' selected'; }
      if (!enemy && mode === 'move' && sel !== uid) extra += ' moveable';
      if (!enemy && mode === 'combo' && sel !== uid) extra += ' moveable';
    }
    const moveable = !enemy && !u && mode === 'move' ? 'moveable' : '';
    return `<div class="slot ${u ? '' : 'empty'} ${moveable}" data-col="${c}" data-side="${enemy ? 'en' : 'me'}">${u ? cardHTML(u, enemy, extra) : ''}</div>`;
  }).join('');
  $('#enemyRow').innerHTML = row(en, true);
  $('#myRow').innerHTML = row(me, false);

  const benchHTML = (side, mine) => `<span class="label">Bench</span>` + (side.bench.length ? side.bench.map((uid) => {
    const u = side.units[uid], f = DATA.fighters[u.fid];
    return `<div class="bcard ${mine && mode === 'swap' ? 'pickable' : ''}" data-bench="${uid}">${portrait(f)}${esc(f.name)} <span class="muted">${u.hp}</span></div>`;
  }).join('') : '<span class="muted" style="font-size:11px">empty</span>');
  $('#enemyBench').innerHTML = benchHTML(en, false);
  $('#myBench').innerHTML = benchHTML(me, true);

  // wire
  $('#myRow').querySelectorAll('.slot').forEach((s) => s.onclick = () => onMySlot(+s.dataset.col));
  $('#enemyRow').querySelectorAll('.slot').forEach((s) => s.onclick = () => onEnemySlot(+s.dataset.col));
  $('#myBench').querySelectorAll('[data-bench]').forEach((b) => b.onclick = () => {
    if (mode === 'swap' && sel) { act({ type: 'swap', uid: sel, benchUid: b.dataset.bench }); mode = null; }
    else { inspect = b.dataset.bench; sel = null; renderPanel(); }
  });
  $('#enemyBench').querySelectorAll('[data-bench]').forEach((b) => b.onclick = () => { inspect = b.dataset.bench; sel = null; renderPanel(); });

  renderPanel();
  $('#ticker').innerHTML = state.log.slice(-2).map((l) => `<div>${esc(l)}</div>`).join('');
  $('#logList').innerHTML = state.log.slice().reverse().map((l) => `<div>${esc(l)}</div>`).join('');
  $('#btnEnd').disabled = !isMyTurn();
  $('#btnEnd').textContent = isMyTurn() ? 'Attack! (end turn)' : state.phase === 'over' ? 'Battle over' : 'Opponent is planning…';
  playEvents();
  renderResult();
}

function renderPanel() {
  const p = $('#panel');
  const me = state.sides[you];
  const u = sel ? me.units[sel] : inspect ? unitById(inspect) : null;
  if (!u) { p.innerHTML = `<p class="muted">${isMyTurn() ? 'Tap one of your fighters to move it or use its skill. Red outlines show who it will hit; a glow means a weak-side hit.' : 'Tap any fighter to see its kit.'}</p>`; return; }
  const f = DATA.fighters[u.fid];
  const a = u.aid ? DATA.assists[u.aid] : null;
  const mine = u.side === you;
  const onField = colOf(u) >= 0;
  const stTxt = Object.entries(u.statuses).filter(([, n]) => n > 0).map(([s, n]) => `${DATA.statuses[s] ? DATA.statuses[s].name : s} (${n})`).join(', ');
  let html = `<h3><i class="tdot t-${f.type}"></i>${esc(f.name)} <span class="muted" style="font-size:12px;font-weight:400">${f.type} · ${f.dmg === 'Phys' ? 'Physical' : 'Special'} · weak ${f.weak}</span></h3>`;
  if (mine && isMyTurn() && onField && !u.ko) {
    const side = state.sides[you];
    const role = comboRole(side, u.uid);
    const skillReady = u.cd === 0 && !u.skillUsed && !['zap', 'sleep', 'freeze', 'broken'].some((x) => has(u, x));
    html += `<div class="acts">
      <button data-a="move" class="${mode === 'move' ? 'on' : ''}">${mode === 'move' ? 'Tap a lane…' : 'Move'}</button>
      <button data-a="skill" ${skillReady ? '' : 'disabled'}>${esc(f.skill.name)} ${u.cd ? `(CD ${u.cd})` : u.skillUsed ? '(used)' : ''}</button>
      ${u.meter >= 100 && !(state.mode === 'pve' && u.side === 1) ? `<button data-a="final" class="fs" ${u.fsUsed ? 'disabled' : ''}>FINAL SMASH</button>` : `<button disabled>Final Smash ${Math.floor(u.meter)}%</button>`}
      ${a && a.active ? `<button data-a="assist" ${u.assistUsed ? 'disabled' : ''} class="${mode === 'midna' ? 'on' : ''}">${esc(a.name)}${u.assistUsed ? ' (used)' : ''}</button>` : ''}
      ${role === 'partner' ? '<button data-a="uncombo">Leave combo</button>' : `<button data-a="combo" class="${mode === 'combo' ? 'on' : ''}">${mode === 'combo' ? 'Tap a base…' : 'Join combo'}</button>`}
      <button data-a="swap" class="${mode === 'swap' ? 'on' : ''}" ${side.swapCd || !side.bench.length ? 'disabled' : ''}>${mode === 'swap' ? 'Tap a bench fighter…' : side.swapCd ? `Swap (CD ${side.swapCd})` : 'Swap with bench'}</button>
    </div>`;
    if (mode === 'choice' && f.skill.choices) html += `<div class="choices">${f.skill.choices.map((c) => `<button data-choice="${c}">${c}</button>`).join('')}<button data-choice="" class="ghost">Cancel</button></div>`;
    if (mode === 'midna') html += `<p class="muted">Tap two enemy lanes to swap (${midnaCols.length}/2).</p>`;
  }
  html += `<p><b>${esc(f.skill.name)}</b> <span class="muted">CD ${f.skill.cd}${u.cd ? ` · ready in ${u.cd}` : ' · ready'}</span> — ${esc(f.skill.text)}</p>`;
  html += `<p><b>${esc(f.final.name)}</b> — ${esc(f.final.text)}</p>`;
  if (a) html += `<p><b>${esc(a.name)}</b> <span class="muted">${esc(a.trigger)}</span> — ${esc(a.effect)} ${a.series === f.series ? `<span style="color:var(--accent)">★ ${esc(a.bonus)}</span>` : ''}</p>`;
  html += `<p class="muted">HP ${u.hp}/${u.maxHp} · Break ${u.breakCount}/${f.break}${stTxt ? ' · ' + esc(stTxt) : ''}</p>`;
  p.innerHTML = html;
  p.querySelectorAll('[data-a]').forEach((b) => b.onclick = () => onAction(b.dataset.a, u));
  p.querySelectorAll('[data-choice]').forEach((b) => b.onclick = () => { const c = b.dataset.choice; mode = null; if (c) act({ type: 'skill', uid: u.uid, choice: c }); else renderBattle(); });
}

function onAction(a, u) {
  const f = DATA.fighters[u.fid];
  if (a === 'move') { mode = mode === 'move' ? null : 'move'; return renderBattle(); }
  if (a === 'skill') { if (f.skill.choices) { mode = 'choice'; return renderPanel(); } return act({ type: 'skill', uid: u.uid }); }
  if (a === 'final') return act({ type: 'final', uid: u.uid });
  if (a === 'assist') {
    if (u.aid === 'midna') { mode = 'midna'; midnaCols = []; return renderBattle(); }
    return act({ type: 'assist', uid: u.uid });
  }
  if (a === 'combo') { mode = mode === 'combo' ? null : 'combo'; return renderBattle(); }
  if (a === 'uncombo') return act({ type: 'uncombo', uid: u.uid });
  if (a === 'swap') { mode = mode === 'swap' ? null : 'swap'; return renderBattle(); }
}

function onMySlot(col) {
  const me = state.sides[you];
  const uid = me.slots[col];
  inspect = null;
  if (mode === 'move' && sel) { act({ type: 'move', uid: sel, col }); mode = null; return; }
  if (mode === 'combo' && sel && uid && uid !== sel) { act({ type: 'combo', uid: sel, base: uid }); mode = null; return; }
  if (!uid) {
    if (sel && isMyTurn()) { act({ type: 'move', uid: sel, col }); mode = null; }
    return;
  }
  if (sel === uid) { sel = null; mode = null; } else { sel = uid; if (mode !== 'midna') mode = null; }
  renderBattle();
}
function onEnemySlot(col) {
  const en = state.sides[1 - you];
  if (mode === 'midna' && sel) {
    if (!midnaCols.includes(col)) midnaCols.push(col);
    if (midnaCols.length === 2) { act({ type: 'assist', uid: sel, cols: midnaCols }); mode = null; midnaCols = []; return; }
    return renderBattle();
  }
  const uid = en.slots[col];
  if (!uid) return;
  inspect = uid; sel = null; mode = null;
  renderBattle();
}

function act(action) { socket.emit('act', action); }
$('#btnEnd').onclick = () => { if (!isMyTurn()) return; sel = null; mode = null; act({ type: 'end' }); };
$('#btnLog').onclick = () => $('#logDrawer').classList.add('open');
$('#btnLogClose').onclick = () => $('#logDrawer').classList.remove('open');

// floating numbers / banners from the last update
let lastEventsKey = '';
function playEvents() {
  const evs = state.events || [];
  const key = state.turn + ':' + state.log.length + ':' + evs.length;
  if (key === lastEventsKey) return;
  lastEventsKey = key;
  let delay = 0;
  for (const e of evs.slice(0, 40)) {
    if (e.t === 'fs') { const u = unitById(e.uid); if (u) setTimeout(() => banner(`${DATA.fighters[u.fid].final.name}!`), delay); delay += 300; continue; }
    if (e.t === 'break') { setTimeout(() => banner('SHIELD BREAK!'), delay); }
    const card = document.querySelector(`.card[data-uid="${e.uid}"]`);
    if (!card) continue;
    let txt = null, cls = '';
    if (e.t === 'dmg') { txt = (e.crit ? '' : '') + e.n; cls = e.crit ? 'crit' : e.weak ? 'weak' : ''; }
    else if (e.t === 'heal') { txt = '+' + e.n; cls = 'heal'; }
    else if (e.t === 'block') { txt = 'BLOCK'; cls = 'info'; }
    else if (e.t === 'miss') { txt = 'MISS'; cls = 'info'; }
    else if (e.t === 'reflect') { txt = 'REFLECT'; cls = 'info'; }
    else if (e.t === 'ko') { txt = 'KO!'; cls = 'crit'; }
    else if (e.t === 'status') { txt = (STATUS_SHORT[e.s] || e.s).toUpperCase(); cls = 'info'; }
    if (txt === null) continue;
    setTimeout(() => {
      const el = document.createElement('div');
      el.className = 'float ' + cls; el.textContent = txt;
      card.appendChild(el); card.classList.remove('flash'); void card.offsetWidth; card.classList.add('flash');
      setTimeout(() => el.remove(), 1300);
    }, delay);
    delay += 120;
  }
}

function renderResult() {
  const r = $('#result');
  if (state.phase !== 'over') { r.classList.remove('open'); return; }
  const win = state.winner === you;
  const txt = state.winner === -1 ? 'DRAW' : win ? 'VICTORY' : 'DEFEAT';
  const sub = state.mode === 'pve' ? (win ? `All ${state.waves} waves cleared!` : `Fell on wave ${state.wave}.`) : state.winner === -1 ? '' : `${esc(state.sides[state.winner].name)} wins!`;
  r.innerHTML = `<div class="sheet result"><div class="muted">GAME!</div><div class="big-t">${txt}</div><p>${sub}</p><div class="stack"><button class="big" id="btnRematch">Rematch</button><button class="ghost" id="btnHome">Home</button></div></div>`;
  setTimeout(() => r.classList.add('open'), 900);
  $('#btnRematch').onclick = () => { r.classList.remove('open'); state = null; socket.emit('rematch'); };
  $('#btnHome').onclick = leave;
}
