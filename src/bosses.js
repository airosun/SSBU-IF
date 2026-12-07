// Bosses: PvE wave-3 bosses (Normal/Hard) and Boss Rush.
// A boss fills the center three lanes (2–4), acts once per turn, and shows its next move ("intent")
// so the player can dodge lane attacks by moving. Below half HP it enters phase 2.
// Move kinds:
//   cols  — hits the fighters in `w` adjacent lanes picked when the intent is set (dodgeable)
//   track — hits `n` fighters picked when it fires (lowest HP / random / type advantage at higher AI levels)
//   all   — hits every fighter
// charge: true → one turn telegraphing, fires the next boss turn. Breaking the boss cancels it.
// fx: extra effect — 'pull' (formation squeezed to the center), 'shuffle' (formation scrambled), 'fly' (out of reach until it dives)
const BOSSES = {
  masterhand: {
    name: 'Master Hand', series: 'Super Smash Bros.', type: 'Shield', dmg: 'Phys', weak: 'Right', break: 6,
    hp: 340, pow: 1.3, patk: 115, pdef: 110, satk: 110, sdef: 100, img: 'bosses/masterhand.webp',
    p1: [
      { id: 'slap', name: 'Slap', kind: 'cols', w: 1, power: 230, dmg: 'Phys', text: 'A huge slap on one lane.' },
      { id: 'drill', name: 'Drill', kind: 'cols', w: 2, power: 150, dmg: 'Phys', text: 'Drills through two lanes.' },
      { id: 'bullets', name: 'Finger Bullets', kind: 'track', n: 3, power: 75, dmg: 'Special', text: 'Three shots at fighters it picks.' },
    ],
    p2: [
      { id: 'squeeze', name: 'Squeeze', kind: 'track', n: 1, pick: 'lowest', power: 210, dmg: 'Phys', st: [['stun', 1]], text: 'Grabs the weakest fighter and Stuns it.' },
      { id: 'wave', name: 'Hand Wave', kind: 'all', power: 105, dmg: 'Phys', text: 'Sweeps every lane.' },
    ],
    ult: { id: 'ironball', name: 'Iron Ball Drop', kind: 'cols', w: 3, power: 250, dmg: 'Phys', charge: true, text: 'Charges, then crushes three lanes.' },
  },
  crazyhand: {
    name: 'Crazy Hand', series: 'Super Smash Bros.', type: 'Grab', dmg: 'Phys', weak: 'Left', break: 5,
    hp: 330, pow: 1.45, patk: 120, pdef: 95, satk: 115, sdef: 95, img: 'bosses/crazyhand.webp',
    p1: [
      { id: 'scratch', name: 'Scratch', kind: 'cols', w: 2, power: 150, dmg: 'Phys', st: [['bleed', 2]], text: 'Claws two lanes and causes Bleed.' },
      { id: 'bombs', name: 'Bombs', kind: 'all', power: 70, dmg: 'Special', st: [['burn', 2]], text: 'Bombs every lane and Burns.' },
      { id: 'tantrum', name: 'Tantrum', kind: 'track', n: 2, power: 120, dmg: 'Phys', rst: true, text: 'Flails at two fighters; each gets a random status.' },
    ],
    p2: [
      { id: 'shuffle', name: 'Tickle Shuffle', kind: 'all', power: 60, dmg: 'Phys', fx: 'shuffle', text: 'Scrambles your formation and hits everyone.' },
      { id: 'pinch', name: 'Pinch', kind: 'track', n: 1, pick: 'lowest', power: 220, dmg: 'Phys', text: 'Pinches the weakest fighter.' },
    ],
    ult: { id: 'clap', name: 'Crazy Clap', kind: 'cols', w: 3, power: 240, dmg: 'Phys', charge: true, st: [['stun', 1]], text: 'Charges, then claps three lanes, Stunning them.' },
  },
  gigabowser: {
    name: 'Giga Bowser', series: 'Mario', type: 'Attack', dmg: 'Phys', weak: 'Left', break: 8,
    hp: 370, pow: 1.15, patk: 130, pdef: 120, satk: 90, sdef: 85, img: 'bosses/gigabowser.webp',
    p1: [
      { id: 'punch', name: 'Giga Punch', kind: 'cols', w: 1, power: 270, dmg: 'Phys', text: 'A crushing punch on one lane.' },
      { id: 'breath', name: 'Fire Breath', kind: 'cols', w: 3, power: 115, dmg: 'Special', st: [['burn', 2]], text: 'Breathes fire over three lanes and Burns.' },
    ],
    p2: [
      { id: 'pound', name: 'Ground Pound', kind: 'all', power: 130, dmg: 'Phys', text: 'Shakes the whole field.' },
      { id: 'punch2', name: 'Giga Punch', kind: 'cols', w: 1, power: 300, dmg: 'Phys', text: 'An even bigger punch on one lane.' },
    ],
    ult: { id: 'gigaflame', name: 'Giga Flame', kind: 'cols', w: 3, power: 230, dmg: 'Special', charge: true, st: [['burn', 3]], text: 'Charges, then blasts three lanes with fire.' },
  },
  bossganon: { // id must not clash with the fighter Ganondorf ('ganon')
    name: 'Boss Ganon', series: 'Zelda', type: 'Dark', dmg: 'Phys', weak: 'Right', break: 6,
    hp: 350, pow: 1.25, patk: 125, pdef: 105, satk: 100, sdef: 95, img: 'bosses/bossganon.webp',
    p1: [
      { id: 'slash', name: 'Twin Blades', kind: 'cols', w: 2, power: 170, dmg: 'Phys', text: 'Slashes two lanes.' },
      { id: 'bolt', name: 'Dark Bolt', kind: 'track', n: 1, pick: 'highest', power: 165, dmg: 'Special', text: 'Strikes the fighter with the most HP.' },
      { id: 'rampage', name: 'Rampage', kind: 'cols', w: 3, power: 260, dmg: 'Phys', charge: true, text: 'Charges, then tramples three lanes.' },
    ],
    p2: [
      { id: 'thunder', name: 'Thunder', kind: 'all', power: 115, dmg: 'Special', st: [['zap', 1]], text: 'Lightning on every lane; Zaps.' },
      { id: 'slash2', name: 'Twin Blades', kind: 'cols', w: 2, power: 195, dmg: 'Phys', text: 'Slashes two lanes.' },
    ],
    ult: { id: 'demonrush', name: 'Demon King Rush', kind: 'all', power: 210, dmg: 'Phys', charge: true, text: 'Charges, then tramples everyone.' },
  },
  rathalos: {
    name: 'Rathalos', series: 'Monster Hunter', type: 'Attack', dmg: 'Phys', weak: 'Left', break: 6,
    hp: 320, pow: 1.05, patk: 118, pdef: 100, satk: 120, sdef: 90, img: 'bosses/rathalos.webp',
    p1: [
      { id: 'tail', name: 'Tail Spin', kind: 'cols', w: 3, power: 110, dmg: 'Phys', st: [['poison', 3]], text: 'Whips three lanes and Poisons.' },
      { id: 'fireball', name: 'Fireball', kind: 'track', n: 1, power: 160, dmg: 'Special', st: [['burn', 2]], text: 'A fireball at one fighter; Burns.' },
      { id: 'fly', name: 'Take Flight', kind: 'none', fx: 'fly', text: 'Flies out of reach, then dives next turn.' },
    ],
    p2: [
      { id: 'triple', name: 'Triple Fireball', kind: 'track', n: 3, power: 110, dmg: 'Special', st: [['burn', 2]], text: 'Three fireballs; Burns.' },
      { id: 'tail2', name: 'Tail Spin', kind: 'cols', w: 3, power: 130, dmg: 'Phys', st: [['poison', 3]], text: 'Whips three lanes and Poisons.' },
    ],
    dive: { id: 'dive', name: 'Sky Dive', kind: 'cols', w: 2, power: 240, dmg: 'Phys', text: 'Dives into two lanes.' },
    ult: { id: 'inferno', name: 'Inferno Dive', kind: 'all', power: 190, dmg: 'Special', charge: true, st: [['burn', 3]], text: 'Charges, then rains fire on everyone.' },
  },
  marx: {
    name: 'Marx', series: 'Kirby', type: 'Dark', dmg: 'Special', weak: 'Front', break: 5,
    hp: 320, pow: 1.6, patk: 100, pdef: 90, satk: 135, sdef: 110, img: 'bosses/marx.webp',
    p1: [
      { id: 'cutter', name: 'Cutter', kind: 'cols', w: 2, power: 155, dmg: 'Special', text: 'Slicing cutters over two lanes.' },
      { id: 'ice', name: 'Ice Bombs', kind: 'track', n: 2, power: 90, dmg: 'Special', st: [['freeze', 1]], text: 'Two bombs that Freeze.' },
      { id: 'hole', name: 'Black Hole', kind: 'all', power: 75, dmg: 'Special', fx: 'pull', text: 'Pulls your formation to the center and hits everyone.' },
    ],
    p2: [
      { id: 'laser', name: 'Shadow Laser', kind: 'cols', w: 5, power: 125, dmg: 'Special', text: 'Sweeps every lane.' },
      { id: 'seed', name: 'Thorn Seeds', kind: 'track', n: 3, power: 100, dmg: 'Phys', st: [['poison', 3]], text: 'Three seeds that Poison.' },
    ],
    ult: { id: 'hole2', name: 'Grand Black Hole', kind: 'all', power: 200, dmg: 'Special', charge: true, fx: 'pull', text: 'Charges, then swallows everyone toward the center.' },
  },
  dracula: {
    name: 'Dracula', series: 'Castlevania', type: 'Dark', dmg: 'Special', weak: 'Front', break: 6,
    hp: 340, pow: 1.5, patk: 110, pdef: 95, satk: 130, sdef: 110, img: 'bosses/dracula.webp', p2name: 'True Dracula', p2img: 'bosses/dracula2.png',
    p1: [
      { id: 'hellfire', name: 'Hellfire', kind: 'track', n: 3, power: 95, dmg: 'Special', st: [['burn', 2]], text: 'Three fireballs; Burns.' },
      { id: 'inferno', name: 'Dark Inferno', kind: 'cols', w: 2, power: 180, dmg: 'Special', text: 'Dark flames over two lanes.' },
      { id: 'teleslash', name: 'Teleport Slash', kind: 'cols', w: 1, power: 220, dmg: 'Phys', text: 'Appears and slashes one lane.' },
    ],
    p2: [
      { id: 'stomp', name: 'Demonic Stomp', kind: 'all', power: 130, dmg: 'Phys', text: 'His true form stomps the whole field.' },
      { id: 'breath', name: 'Fire Breath', kind: 'cols', w: 3, power: 150, dmg: 'Special', st: [['burn', 2]], text: 'Fire over three lanes; Burns.' },
    ],
    ult: { id: 'quake', name: 'Chaos Quake', kind: 'all', power: 200, dmg: 'Phys', charge: true, text: 'Charges, then quakes everyone.' },
  },
  galeem: {
    name: 'Galeem', series: 'Super Smash Bros.', type: 'Light', dmg: 'Special', weak: 'Left', break: 7,
    hp: 340, pow: 0.95, patk: 110, pdef: 105, satk: 128, sdef: 115, img: 'bosses/galeem.webp',
    p1: [
      { id: 'beams', name: 'Light Beams', kind: 'cols', w: 3, power: 140, dmg: 'Special', text: 'Beams of light on three lanes.' },
      { id: 'lightning', name: 'Lightning', kind: 'track', n: 2, power: 155, dmg: 'Special', st: [['zap', 1]], text: 'Strikes two fighters; Zaps.' },
      { id: 'orbs', name: 'Light Orbs', kind: 'all', power: 80, dmg: 'Special', text: 'Orbs of light hit everyone.' },
    ],
    p2: [
      { id: 'swords', name: 'Sword Rain', kind: 'track', n: 4, power: 105, dmg: 'Phys', text: 'Four swords rain on fighters it picks.' },
      { id: 'beams2', name: 'Light Beams', kind: 'cols', w: 3, power: 165, dmg: 'Special', text: 'Brighter beams on three lanes.' },
    ],
    ult: { id: 'radiance', name: 'Radiance', kind: 'all', power: 220, dmg: 'Special', charge: true, text: 'Charges, then floods the field with light.' },
  },
  dharkon: {
    name: 'Dharkon', series: 'Super Smash Bros.', type: 'Dark', dmg: 'Phys', weak: 'Right', break: 7,
    hp: 340, pow: 1.05, patk: 125, pdef: 120, satk: 110, sdef: 105, img: 'bosses/dharkon.webp',
    p1: [
      { id: 'tentacle', name: 'Tentacle Lash', kind: 'cols', w: 2, power: 170, dmg: 'Phys', st: [['bleed', 3]], text: 'Lashes two lanes; causes Bleed.' },
      { id: 'pillars', name: 'Dark Pillars', kind: 'track', n: 2, power: 150, dmg: 'Special', text: 'Pillars of darkness under two fighters.' },
    ],
    p2: [
      { id: 'chains', name: 'Chain Swipe', kind: 'cols', w: 4, power: 140, dmg: 'Phys', text: 'Swipes four lanes.' },
      { id: 'gaze', name: 'Abyss Gaze', kind: 'all', power: 90, dmg: 'Special', st: [['inked', 2]], text: 'Everyone takes more damage for 2 turns.' },
    ],
    ult: { id: 'abyss', name: 'Abyss', kind: 'all', power: 220, dmg: 'Phys', charge: true, text: 'Charges, then drags everyone into darkness.' },
  },
};

for (const [id, b] of Object.entries(BOSSES)) {
  b.id = id; b.boss = true; b.art = b.img.replace(/\.\w+$/, '');
  if (b.p2img) b.p2art = b.p2img.replace(/\.\w+$/, '');
  b.arrows = []; b.series = b.series || 'Boss';
  const moves = [...b.p1, ...b.p2, b.ult, ...(b.dive ? [b.dive] : [])];
  const dmgOf = (m) => (m.dmg ? ` (${m.dmg === 'Phys' ? 'Physical' : 'Special'})` : '');
  b.skill = { name: 'Boss moves', cd: 0, startCd: 0, kind: 'Boss', text: moves.map((m) => `${m.name}${dmgOf(m)}: ${m.text}`).join(' ') };
  b.final = { name: b.ult.name, text: `${b.ult.text}${dmgOf(b.ult)}`, shape: 'all' };
}

module.exports = { BOSSES };
