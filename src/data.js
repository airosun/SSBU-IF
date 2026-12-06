// Game data — mirrors the "Smash IF Battler - Fighter Stats" Sheet.
// Stats are on the Sheet's scale; HP is multiplied by HP_SCALE in battle.

const HP_SCALE = 10;

// [id, name, series, type, dmg, arrows, hp, patk, pdef, satk, sdef, weak, break, art]
const ROWS = [
  ['mario', 'Mario', 'Mario', 'Attack', 'Phys', 'F R', 95, 90, 75, 75, 65, 'Right', 3, 'mario'],
  ['peach', 'Peach', 'Mario', 'Shield', 'Special', 'F', 85, 55, 80, 105, 95, 'Left', 3, 'peach'],
  ['bowser', 'Bowser', 'Mario', 'Grab', 'Phys', 'F', 130, 115, 95, 40, 40, 'Front', 4, 'bowser'],
  ['dk', 'Donkey Kong', 'Donkey Kong', 'Grab', 'Phys', 'F', 125, 110, 85, 45, 55, 'Front', 4, 'dk'],
  ['link', 'Link', 'Zelda', 'Attack', 'Phys', 'F L', 95, 95, 80, 65, 65, 'Left', 3, 'link'],
  ['zelda', 'Zelda', 'Zelda', 'Light', 'Special', 'F L R', 80, 40, 60, 105, 95, 'Right', 2, 'zelda'],
  ['ganon', 'Ganondorf', 'Zelda', 'Dark', 'Phys', 'F', 115, 125, 85, 55, 40, 'Front', 4, 'ganon'],
  ['marth', 'Marth', 'Fire Emblem', 'Attack', 'Phys', 'F', 85, 120, 70, 60, 85, 'Left', 3, 'marth'],
  ['ike', 'Ike', 'Fire Emblem', 'Attack', 'Phys', 'L R', 105, 110, 80, 40, 65, 'Front', 3, 'ike'],
  ['robin', 'Robin', 'Fire Emblem', 'Dark', 'Special', 'F L R', 80, 70, 60, 100, 70, 'Right', 2, 'robin'],
  ['pikachu', 'Pikachu', 'Pokémon', 'Shield', 'Special', 'F L R', 65, 70, 70, 100, 75, 'Left', 2, 'pikachu'],
  ['charizard', 'Charizard', 'Pokémon', 'Attack', 'Phys', 'F L', 110, 90, 75, 80, 45, 'Right', 3, 'pt-charizard'],
  ['lucario', 'Lucario', 'Pokémon', 'Grab', 'Special', 'F', 90, 75, 70, 115, 70, 'Front', 3, 'lucario'],
  ['kirby', 'Kirby', 'Kirby', 'Grab', 'Phys', 'F R', 70, 85, 70, 85, 90, 'Right', 2, 'kirby'],
  ['mk', 'Meta Knight', 'Kirby', 'Dark', 'Phys', 'L R', 75, 105, 85, 50, 85, 'Left', 2, 'mk'],
  ['samus', 'Samus', 'Metroid', 'Shield', 'Special', 'F', 95, 60, 95, 110, 60, 'Front', 3, 'samus'],
  ['ridley', 'Ridley', 'Metroid', 'Dark', 'Phys', 'F L R', 100, 100, 70, 55, 55, 'Left', 3, 'ridley'],
  ['fox', 'Fox', 'Star Fox', 'Attack', 'Special', 'F', 75, 90, 60, 115, 80, 'Right', 2, 'fox'],
  ['falco', 'Falco', 'Star Fox', 'Grab', 'Special', 'F L', 80, 90, 70, 90, 70, 'Left', 2, 'falco'],
  ['ness', 'Ness', 'EarthBound', 'Light', 'Special', 'L R', 80, 65, 65, 110, 80, 'Front', 2, 'ness'],
  ['sonic', 'Sonic', 'Sonic', 'Attack', 'Phys', 'F L R', 75, 95, 75, 50, 85, 'Right', 2, 'sonic'],
  ['megaman', 'Mega Man', 'Mega Man', 'Shield', 'Special', 'F R', 90, 60, 90, 95, 65, 'Left', 3, 'megaman'],
  ['ryu', 'Ryu', 'Street Fighter', 'Grab', 'Phys', 'F', 100, 115, 85, 60, 60, 'Right', 3, 'ryu'],
  ['shulk', 'Shulk', 'Xenoblade', 'Shield', 'Phys', 'L R', 95, 95, 75, 60, 75, 'Front', 3, 'shulk'],
  ['olimar', 'Olimar', 'Pikmin', 'Grab', 'Phys', 'F L R', 70, 90, 70, 75, 75, 'Front', 2, 'olimar'],
  ['palutena', 'Palutena', 'Kid Icarus', 'Light', 'Special', 'F L R', 90, 50, 70, 95, 75, 'Left', 3, 'palutena'],
  ['bayo', 'Bayonetta', 'Bayonetta', 'Dark', 'Special', 'F R', 75, 85, 60, 110, 70, 'Right', 2, 'bayo'],
  ['minmin', 'Min Min', 'ARMS', 'Shield', 'Phys', 'L R', 85, 100, 85, 55, 75, 'Left', 3, 'minmin'],
  ['inkling', 'Inkling', 'Splatoon', 'Light', 'Special', 'F L', 80, 70, 70, 100, 80, 'Front', 2, 'inkling'],
  ['snake', 'Snake', 'Metal Gear', 'Shield', 'Special', 'F L R', 95, 70, 85, 85, 45, 'Right', 3, 'snake'],
];

// id: [skill name, cd, start cd, text, choices?]
const SKILLS = {
  mario: ['Cape', 3, 1, 'Reflects the first Special attack aimed at Mario this enemy turn back at its attacker.'],
  peach: ['Toad', 3, 1, 'Counter: the first attack on Peach this enemy turn is cancelled and she heals 15%.'],
  bowser: ['Tough Guy', 4, 2, 'For 2 turns Bowser takes 40% less damage and can\'t be broken.'],
  dk: ['Hand Slap', 3, 1, 'Replaces his attack: physical hits on the enemies across and on both sides (↖ ↑ ↗); each loses 1 break count.'],
  link: ['Hylian Shield', 3, 1, 'For 2 turns, blocks the first Special attack aimed at Link each enemy turn.'],
  zelda: ['Nayru\'s Love', 4, 2, 'This enemy turn, reflects Special attacks aimed at Zelda or the allies beside her.'],
  ganon: ['Warlock Punch', 4, 2, 'This attack deals +80% and counts as a weak-point hit from any direction.'],
  marth: ['Shield Breaker', 3, 1, 'This attack deals +50% and lowers the target\'s break count by 1 extra.'],
  ike: ['Aether', 3, 1, 'Ike attacks and heals 30% of the damage he deals.'],
  robin: ['Levin Sword', 3, 1, 'Robin attacks; for this turn and next, her attacks also hit adjacent lanes for 30% and cause Zap.'],
  pikachu: ['Thunder', 3, 1, 'Replaces his attack: Special hit on the enemy across only (↑) that causes Zap.'],
  charizard: ['Flare Blitz', 3, 1, 'This attack deals +50% and causes Burn; Charizard takes 10% max HP recoil.'],
  lucario: ['Double Team', 3, 1, 'Dodges the first attack aimed at Lucario this enemy turn and counterattacks. Passive Aura: +1% damage for every 2% HP lost.'],
  kirby: ['Inhale', 4, 3, 'Copies the skill of the enemy across and uses it right away (Kirby only attacks if the copied skill is an Attack skill).'],
  mk: ['Dimensional Cape', 3, 1, 'Takes no damage this enemy turn.'],
  samus: ['Charge Shot', 3, 1, 'Samus skips her attack this turn; her next attack deals +100%.'],
  ridley: ['Skewer', 4, 2, 'This attack deals double damage to broken enemies.'],
  fox: ['Reflector', 2, 0, 'Reflects the first Special attack aimed at Fox this enemy turn.'],
  falco: ['Reflector Throw', 3, 1, 'Replaces his attack: Special hit on the enemy across only (↑); it loses 1 break count and 20% S.Def for 2 turns.'],
  ness: ['PSI Magnet', 3, 1, 'This enemy turn, Special attacks on Ness heal him instead of hurting him.'],
  sonic: ['Spin Dash', 2, 0, 'This attack hits twice at 60% each.'],
  megaman: ['Leaf Shield', 3, 1, 'Mega Man and the allies beside him take 25% less Special damage for 2 turns.'],
  ryu: ['Focus Attack', 3, 1, 'Absorbs the first attack on Ryu this enemy turn; his next attack is a guaranteed crit.'],
  shulk: ['Monado Arts', 2, 0, 'Pick an Art for 2 turns, then attack: Buster (+30% damage, -20% defense), Shield (+40% defense, -20% damage) or Smash (+1 break damage per hit).', ['Buster', 'Shield', 'Smash']],
  olimar: ['Pikmin Order', 3, 1, 'Pick a Pikmin, then attack: Red (Burn), Yellow (Zap), Purple (+1 break damage) or White (Poison).', ['Red', 'Yellow', 'Purple', 'White']],
  palutena: ['Heavenly Light', 3, 1, 'Replaces her attack: allies beside Palutena heal 15%, and every enemy takes light Special damage.'],
  bayo: ['Witch Time', 4, 2, 'If Bayonetta is attacked this enemy turn, the attacker is Slowed.'],
  minmin: ['ARM Swap', 2, 0, 'Pick an ARM for 2 turns, then attack: Ramram (attacks deal Special damage using P.Atk), Megawatt (+40% damage, ↑ only) or Dragon (+1 break damage).', ['Ramram', 'Megawatt', 'Dragon']],
  inkling: ['Ink Up', 3, 1, 'Inkling attacks, and every enemy hit is Inked.'],
  snake: ['C4', 3, 1, 'Plants C4 on the enemy across; it explodes at the start of your next turn for big damage (uses S.Atk).'],
};

const KIND = {
  mario: 'Support', peach: 'Support', bowser: 'Support', dk: 'Attack', link: 'Support', zelda: 'Support', ganon: 'Attack',
  marth: 'Attack', ike: 'Attack', robin: 'Attack', pikachu: 'Attack', charizard: 'Attack', lucario: 'Support', kirby: 'Copy',
  mk: 'Support', samus: 'Support', ridley: 'Attack', fox: 'Support', falco: 'Attack', ness: 'Support', sonic: 'Attack',
  megaman: 'Support', ryu: 'Support', shulk: 'Attack', olimar: 'Attack', palutena: 'Attack', bayo: 'Support', minmin: 'Attack',
  inkling: 'Attack', snake: 'Support',
};

// Final Smash shapes: F = enemy across, arrows = the fighter's own arrows, lane3 = across + both sides, all = every enemy
const FS_SHAPE = {
  mario: 'arrows', peach: 'all', bowser: 'F', dk: 'F', link: 'lane3', zelda: 'all', ganon: 'lane3', marth: 'F', ike: 'arrows',
  robin: 'F', pikachu: 'all', charizard: 'arrows', lucario: 'all', kirby: 'all', mk: 'F', samus: 'lane3', ridley: 'all', fox: 'all',
  falco: 'all', ness: 'all', sonic: 'all', megaman: 'lane3', ryu: 'F', shulk: 'F', olimar: 'all', palutena: 'all', bayo: 'all',
  minmin: 'F', inkling: 'lane3', snake: 'all',
};

// Skill attack patterns that differ from the fighter's own arrows
const SKILL_SHAPE = { dk: 'lane3', pikachu: 'F', falco: 'F', palutena: 'all' };

// id: [final smash name, text, shape]  shape: front | arrows | all | lane3
const FINALS = {
  mario: ['Mario Finale', 'Special hit on every arrow target, plus Burn.'],
  peach: ['Peach Blossom', 'Every enemy falls Asleep; Peach and the allies beside her heal 20%.'],
  bowser: ['Giga Bowser Punch', 'Huge physical hit to the front that ignores half of P.Def.'],
  dk: ['Jungle Rush', 'Massive physical hit to the front; the target is broken instantly.'],
  link: ['Ancient Bow and Arrow', 'Huge physical hit to the front; enemies on either side take half.'],
  zelda: ['Triforce of Wisdom', 'KOs every enemy below 25% HP; the rest take Special damage.'],
  ganon: ['Ganon, the Demon King', 'Huge physical hit to the front; enemies on either side are Stunned.'],
  marth: ['Critical Hit', 'Huge physical hit to the front; always a crit.'],
  ike: ['Great Aether', 'Huge physical hit on every arrow target.'],
  robin: ['Pair Up', 'Huge Special hit to the front, then a physical follow-up on the same target.'],
  pikachu: ['Volt Tackle', 'Special hits on every enemy.'],
  charizard: ['Mega Charizard X', 'Hit on every arrow target, plus Burn.'],
  lucario: ['Mega Lucario', 'Special hits on every enemy, boosted by Aura.'],
  kirby: ['Ultra Sword', 'Physical hits on every enemy.'],
  mk: ['Darkness Illusion', 'Huge physical hit to the front that ignores type disadvantage.'],
  samus: ['Zero Laser', 'Special beam on the enemies across and on both sides.'],
  ridley: ['Plasma Scream', 'Special hits on every enemy; +30% against enemies below 50% HP.'],
  fox: ['Team Star Fox', 'Special hits on every enemy.'],
  falco: ['Team Star Fox', 'Special hits on every enemy.'],
  ness: ['PK Starstorm', 'Special hits on every enemy.'],
  sonic: ['Super Sonic', 'Physical hits on every enemy this turn and next turn.'],
  megaman: ['Mega Legends', 'Special hit on the enemies across and on both sides.'],
  ryu: ['Shin Shoryuken', 'Huge physical hit to the front; the target is broken instantly.'],
  shulk: ['Chain Attack', 'Huge physical hit to the front, with 2 follow-up hits.'],
  olimar: ['End of Day', 'Physical hits on every enemy.'],
  palutena: ['Black Hole Laser', 'Special hits on every enemy.'],
  bayo: ['Infernal Climax', 'Special hits on every enemy; the enemy across takes double.'],
  minmin: ['ARMS Rush', 'Huge physical barrage to the front.'],
  inkling: ['Killer Wail', 'Special hit to the front and on both sides; every target is Inked.'],
  snake: ['Covering Fire', 'Special hits on every enemy this turn and next turn.'],
};

// id: [name, series, trigger, effect, bonus, hp, patk, pdef, satk, sdef, active?]
const ASSISTS = {
  chainChomp: ['Chain Chomp', 'Mario', 'Start of your turn', 'Bites the enemy across for light physical damage.', 'The bite also lowers the target\'s break count by 1.', 5, 10, 5, 0, 0],
  thwomp: ['Thwomp', 'Mario', 'An enemy moves into the slot across', 'That enemy takes physical damage equal to 10% of its max HP.', 'The enemy is also Stunned.', 10, 0, 10, 0, 0],
  hammerBro: ['Hammer Bro', 'Mario', 'This fighter\'s front attack', 'The enemies beside the target take 25% splash damage.', 'Splash rises to 40%.', 5, 10, 0, 5, 0],
  klaptrap: ['Klaptrap', 'Donkey Kong', 'This fighter\'s first hit each turn', 'Lowers the target\'s break count by 1 extra.', 'The target also loses 10% P.Def for 2 turns.', 10, 10, 0, 0, 0],
  ghirahim: ['Ghirahim', 'Zelda', 'This fighter\'s attacks', 'Targets get Bleed.', 'Bleed lasts 1 extra turn.', 0, 10, 5, 5, 0],
  midna: ['Midna', 'Zelda', 'First time this fighter uses its skill', 'Pulls the enemy with the most HP into the lane across from this fighter, swapping places.', 'Both swapped enemies take Special damage.', 0, 0, 0, 10, 10],
  skullKid: ['Skull Kid', 'Zelda', 'First time this fighter uses its skill', 'Flips the enemy formation, so lane 1 becomes lane 5.', 'Every enemy is also Zapped.', 10, 0, 0, 0, 10],
  moon: ['Moon', 'Zelda', 'Start of your 5th turn', 'Special damage to every enemy equal to 20% of their max HP.', 'Falls on your 4th turn instead.', 10, 0, 0, 5, 5],
  lyn: ['Lyn', 'Fire Emblem', 'This fighter\'s first attack of the battle', 'Guaranteed crit.', '+10% crit chance for the rest of the battle.', 5, 15, 0, 0, 0],
  blackKnight: ['Black Knight', 'Fire Emblem', 'Always on', 'This fighter takes 30% less physical damage.', 'This fighter also can\'t be Stunned.', 5, 0, 15, 0, 0],
  tiki: ['Tiki', 'Fire Emblem', 'Always on', 'Fire Emblem allies on the field get +10% P.Atk.', 'They also get +10% P.Def.', 10, 5, 5, 0, 0],
  chef: ['Chef Kawasaki', 'Kirby', 'First time this fighter uses its skill', 'The enemy across is Slowed.', 'That enemy is also Burned.', 10, 0, 0, 0, 10],
  metroid: ['Metroid', 'Metroid', 'Start of the battle', 'Latches onto the enemy across, draining 5% of its max HP each turn to heal this fighter until that enemy is broken.', 'Drain rises to 8%.', 10, 0, 0, 10, 0],
  krystal: ['Krystal', 'Star Fox', 'This fighter breaks an enemy', 'That enemy is also Frozen.', 'The frozen enemy also loses 20% S.Def for 2 turns.', 0, 0, 0, 10, 10],
  shadow: ['Shadow', 'Sonic', 'Start of the battle (and each new PvE wave)', 'Every enemy cooldown goes up by 2 turns.', 'Cooldowns go up by 3 turns instead.', 5, 10, 5, 0, 0],
  wily: ['Wily Capsule', 'Mega Man', 'This fighter\'s attacks (30% chance)', 'Causes Burn, Freeze or Zap at random.', 'Chance rises to 50%.', 0, 0, 0, 15, 5],
  guile: ['Guile', 'Street Fighter', 'First hit on this fighter every 3 turns', 'Blocks that hit completely.', 'After blocking, counters with a Sonic Boom for Special damage.', 10, 0, 10, 0, 0],
  riki: ['Riki', 'Xenoblade', 'End of your turn', 'Allies beside this fighter heal 10% of their max HP.', 'Healing rises to 15%.', 10, 0, 0, 0, 10],
  squid: ['Squid Sisters', 'Splatoon', 'This fighter hits an enemy', 'An enemy left below 15% HP is KO\'d instantly.', 'The KO threshold rises to 20%.', 0, 0, 0, 10, 10],
  phosphora: ['Phosphora', 'Kid Icarus', 'This fighter\'s Special attacks', 'Targets are Zapped.', 'Those attacks also deal +10% damage.', 0, 0, 0, 15, 5],
};

const STATUSES = {
  burn: ['Burn', 'Takes 5% max HP at the start of each of its turns.', 2],
  poison: ['Poison', 'Takes 8% max HP at the start of each of its turns.', 3],
  bleed: ['Bleed', 'Takes 5% max HP each time it attacks.', 3],
  zap: ['Zap', 'Can\'t use its skill.', 1],
  stun: ['Stun', 'Can\'t attack.', 1],
  sleep: ['Sleep', 'Can\'t attack or use skills; wakes up early if hit.', 1],
  freeze: ['Freeze', 'Can\'t attack or use skills, and can\'t be moved.', 1],
  slowed: ['Slowed', 'Loses its next attack.', 1],
  inked: ['Inked', 'Takes 20% more damage.', 2],
  broken: ['Broken', 'Can\'t act and takes more damage; stays broken through its next turn.', 1],
};

const fighters = {};
for (const r of ROWS) {
  const [id, name, series, type, dmg, arrows, hp, patk, pdef, satk, sdef, weak, brk, art] = r;
  const sk = SKILLS[id], fs = FINALS[id];
  fighters[id] = {
    id, name, series, type, dmg, arrows: arrows.split(' '), hp, patk, pdef, satk, sdef, weak, break: brk, art,
    skill: { name: sk[0], cd: sk[1], startCd: sk[2], text: sk[3], choices: sk[4] || null, kind: KIND[id], shape: SKILL_SHAPE[id] || null },
    final: { name: fs[0], text: fs[1], shape: FS_SHAPE[id] },
  };
}

const assists = {};
for (const [id, a] of Object.entries(ASSISTS)) {
  assists[id] = { id, name: a[0], series: a[1], trigger: a[2], effect: a[3], bonus: a[4], hp: a[5], patk: a[6], pdef: a[7], satk: a[8], sdef: a[9] };
}

const statuses = {};
for (const [id, s] of Object.entries(STATUSES)) statuses[id] = { id, name: s[0], text: s[1], turns: s[2] };

module.exports = { fighters, assists, statuses, HP_SCALE };
