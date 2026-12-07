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
  ['pt', 'Pokémon Trainer', 'Pokémon', 'Shield', 'Special', 'F', 85, 70, 90, 95, 80, 'Right', 2, 'pt'],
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
  ['luigi', 'Luigi', 'Mario', 'Shield', 'Special', 'F', 90, 80, 75, 95, 80, 'Right', 3, 'luigi'],
  ['yoshi', 'Yoshi', 'Mario', 'Grab', 'Phys', 'F L', 100, 95, 85, 60, 60, 'Left', 3, 'yoshi'],
  ['daisy', 'Daisy', 'Mario', 'Shield', 'Special', 'F R', 85, 70, 80, 95, 70, 'Right', 3, 'daisy'],
  ['bjr', 'Bowser Jr.', 'Mario', 'Attack', 'Special', 'F L R', 90, 70, 85, 85, 50, 'Front', 3, 'bjr'],
  ['wario', 'Wario', 'Wario', 'Grab', 'Phys', 'F', 115, 110, 80, 55, 60, 'Front', 4, 'wario'],
  ['rosa', 'Rosalina', 'Mario', 'Light', 'Special', 'L R', 85, 60, 75, 100, 80, 'Front', 2, 'rosa'],
  ['sheik', 'Sheik', 'Zelda', 'Attack', 'Phys', 'L R', 75, 105, 70, 70, 80, 'Left', 2, 'sheik'],
  ['tlink', 'Toon Link', 'Zelda', 'Attack', 'Phys', 'F L', 85, 90, 75, 75, 75, 'Right', 2, 'tlink'],
  ['zss', 'Zero Suit Samus', 'Metroid', 'Attack', 'Phys', 'F R', 75, 105, 65, 75, 80, 'Left', 2, 'zss'],
  ['dsamus', 'Dark Samus', 'Metroid', 'Dark', 'Special', 'F', 95, 60, 85, 115, 65, 'Front', 3, 'dsamus'],
  ['dedede', 'King Dedede', 'Kirby', 'Grab', 'Phys', 'F', 130, 115, 90, 40, 45, 'Front', 4, 'dedede'],
  ['wolf', 'Wolf', 'Star Fox', 'Dark', 'Special', 'F L', 85, 90, 75, 90, 60, 'Right', 3, 'wolf'],
  ['greninja', 'Greninja', 'Pokémon', 'Attack', 'Special', 'F L R', 70, 85, 65, 90, 70, 'Right', 2, 'greninja'],
  ['mewtwo', 'Mewtwo', 'Pokémon', 'Dark', 'Special', 'F L R', 75, 60, 55, 120, 70, 'Left', 2, 'mewtwo'],
  ['jiggly', 'Jigglypuff', 'Pokémon', 'Light', 'Special', 'F', 100, 70, 70, 90, 90, 'Front', 2, 'jiggly'],
  ['roy', 'Roy', 'Fire Emblem', 'Attack', 'Phys', 'F', 90, 125, 75, 50, 80, 'Right', 3, 'roy'],
  ['lucina', 'Lucina', 'Fire Emblem', 'Attack', 'Phys', 'F R', 85, 105, 70, 60, 80, 'Left', 3, 'lucina'],
  ['corrin', 'Corrin', 'Fire Emblem', 'Dark', 'Phys', 'F L', 95, 95, 80, 65, 65, 'Front', 3, 'corrin'],
  ['lucas', 'Lucas', 'EarthBound', 'Light', 'Special', 'F R', 80, 65, 70, 105, 80, 'Left', 2, 'lucas'],
  ['pit', 'Pit', 'Kid Icarus', 'Light', 'Phys', 'F L R', 80, 85, 75, 70, 70, 'Right', 3, 'pit'],
  ['villager', 'Villager', 'Animal Crossing', 'Shield', 'Phys', 'F', 100, 85, 90, 70, 75, 'Front', 3, 'villager'],
  ['isabelle', 'Isabelle', 'Animal Crossing', 'Shield', 'Special', 'F R', 90, 60, 80, 90, 80, 'Right', 3, 'isabelle'],
  ['falcon', 'Captain Falcon', 'F-Zero', 'Attack', 'Phys', 'F', 95, 125, 70, 50, 80, 'Left', 3, 'falcon'],
  ['pacman', 'Pac-Man', 'Pac-Man', 'Grab', 'Phys', 'F L R', 85, 80, 80, 70, 65, 'Front', 3, 'pacman'],
  ['simon', 'Simon', 'Castlevania', 'Light', 'Phys', 'F L', 105, 100, 85, 60, 50, 'Left', 4, 'simon'],
  ['ken', 'Ken', 'Street Fighter', 'Attack', 'Phys', 'F', 95, 120, 80, 60, 65, 'Right', 3, 'ken'],
  ['pyra', 'Pyra/Mythra', 'Xenoblade', 'Attack', 'Phys', 'F', 95, 120, 85, 60, 60, 'Front', 3, 'pyra'],
  ['cloud', 'Cloud', 'Final Fantasy', 'Attack', 'Phys', 'F L', 90, 115, 75, 55, 65, 'Right', 3, 'cloud'],
  ['hero', 'Hero', 'Dragon Quest', 'Light', 'Special', 'F', 100, 80, 80, 90, 70, 'Left', 3, 'hero'],
  ['joker', 'Joker', 'Persona', 'Dark', 'Special', 'F R', 75, 90, 65, 100, 70, 'Right', 2, 'joker'],
  ['ics', 'Ice Climbers', 'Ice Climber', 'Grab', 'Phys', 'F L', 95, 90, 80, 70, 65, 'Front', 3, 'ics'],
  ['doc', 'Dr. Mario', 'Mario', 'Shield', 'Special', 'F', 95, 85, 85, 85, 70, 'Right', 3, 'doc'],
  ['pichu', 'Pichu', 'Pokémon', 'Attack', 'Special', 'F L R', 60, 75, 60, 110, 75, 'Left', 2, 'pichu'],
  ['ylink', 'Young Link', 'Zelda', 'Attack', 'Phys', 'F R', 85, 95, 75, 75, 70, 'Left', 2, 'ylink'],
  ['chrom', 'Chrom', 'Fire Emblem', 'Attack', 'Phys', 'F L', 95, 110, 75, 45, 75, 'Right', 3, 'chrom'],
  ['gnw', 'Mr. Game & Watch', 'Game & Watch', 'Dark', 'Special', 'F L R', 70, 80, 65, 90, 75, 'Front', 2, 'gnw'],
  ['dpit', 'Dark Pit', 'Kid Icarus', 'Dark', 'Phys', 'F L', 85, 95, 75, 75, 70, 'Left', 3, 'dpit'],
  ['diddy', 'Diddy Kong', 'Donkey Kong', 'Attack', 'Phys', 'F R', 80, 95, 70, 80, 75, 'Right', 2, 'diddy'],
  ['rob', 'R.O.B.', 'R.O.B.', 'Shield', 'Special', 'F', 105, 70, 90, 90, 65, 'Front', 4, 'rob'],
  ['wft', 'Wii Fit Trainer', 'Wii Fit', 'Light', 'Special', 'F R', 90, 70, 80, 90, 70, 'Left', 3, 'wft'],
  ['mac', 'Little Mac', 'Punch-Out!!', 'Attack', 'Phys', 'F', 90, 130, 80, 40, 80, 'Left', 3, 'mac'],
  ['duckhunt', 'Duck Hunt', 'Duck Hunt', 'Grab', 'Special', 'F L R', 75, 70, 65, 95, 75, 'Front', 2, 'duckhunt'],
  ['richter', 'Richter', 'Castlevania', 'Light', 'Phys', 'F L', 100, 100, 80, 65, 55, 'Right', 4, 'richter'],
  ['krool', 'King K. Rool', 'Donkey Kong', 'Grab', 'Phys', 'F', 130, 115, 95, 40, 40, 'Front', 4, 'krool'],
  ['incin', 'Incineroar', 'Pokémon', 'Dark', 'Phys', 'F', 120, 115, 85, 50, 50, 'Front', 4, 'incin'],
  ['plant', 'Piranha Plant', 'Mario', 'Grab', 'Special', 'F R', 95, 75, 85, 85, 60, 'Left', 3, 'plant'],
  ['banjo', 'Banjo & Kazooie', 'Banjo-Kazooie', 'Attack', 'Phys', 'F L', 95, 95, 80, 65, 65, 'Right', 3, 'banjo'],
  ['terry', 'Terry', 'Fatal Fury', 'Attack', 'Phys', 'F', 100, 120, 80, 50, 70, 'Left', 3, 'terry'],
  ['byleth', 'Byleth', 'Fire Emblem', 'Shield', 'Phys', 'F L R', 90, 85, 75, 65, 65, 'Right', 3, 'byleth'],
  ['steve', 'Steve', 'Minecraft', 'Shield', 'Phys', 'F', 100, 95, 95, 60, 70, 'Front', 3, 'steve'],
  ['seph', 'Sephiroth', 'Final Fantasy', 'Dark', 'Phys', 'F L R', 80, 100, 65, 75, 60, 'Left', 3, 'seph'],
  ['kazuya', 'Kazuya', 'Tekken', 'Dark', 'Phys', 'F', 105, 120, 85, 50, 60, 'Right', 4, 'kazuya'],
  ['sora', 'Sora', 'Kingdom Hearts', 'Light', 'Phys', 'F L', 90, 95, 75, 80, 60, 'Front', 3, 'sora'],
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
  pt: ['Pokémon Change', 2, 0, 'Swap to the next Pokémon (Squirtle → Ivysaur → Charizard → Squirtle), keeping HP %, then it attacks. Squirtle: Shield · Special · ↑. Ivysaur: Grab · Physical · ↖ ↑. Charizard: Attack · Physical · ↖ ↑.'],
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
  luigi: ['Luigi Cyclone', 3, 1, 'Replaces his attack: physical hits on the enemies across and on both sides (↖ ↑ ↗).'],
  yoshi: ['Egg Lay', 3, 1, 'Replaces his attack: physical hit on the enemy across only (↑) that Stuns it.'],
  daisy: ['Vegetable', 3, 1, 'Replaces her attack: Special hit on the enemy across only (↑); it loses 20% S.Def for 2 turns.'],
  bjr: ['Mechakoopa', 3, 1, 'Sends a Mechakoopa at the enemy across; it explodes at the start of your next turn (uses S.Atk).'],
  wario: ['Wario Waft', 4, 3, 'Replaces his attack: physical hits on the enemies across and on both sides (↖ ↑ ↗) that Poison them.'],
  rosa: ['Gravitational Pull', 3, 1, 'This enemy turn, every Special attack aimed at Rosalina is reflected back.'],
  sheik: ['Needle Storm', 2, 0, 'This attack hits twice at 60% each.'],
  tlink: ['Bomb', 3, 1, 'Replaces his attack: light physical hits on the enemies across and on both sides (↖ ↑ ↗) that Burn them.'],
  zss: ['Paralyzer', 3, 1, 'Replaces her attack: Special hit on the enemy across only (↑) that Stuns it.'],
  dsamus: ['Phazon Blast', 3, 1, 'This attack deals +40% and Poisons.'],
  dedede: ['Jet Hammer', 4, 2, 'This attack deals +70% and lowers the target\'s break count by 1 extra.'],
  wolf: ['Wolf Flash', 3, 1, 'This attack deals +30% and ignores type disadvantage.'],
  greninja: ['Substitute', 3, 1, 'Dodges the first attack aimed at Greninja this enemy turn and counterattacks.'],
  mewtwo: ['Disable', 3, 1, 'Replaces his attack: Special hit on the enemy across only (↑); its skill cooldown goes up by 2.'],
  jiggly: ['Sing', 3, 1, 'The enemies across and on both sides fall Asleep. No damage.'],
  roy: ['Blazer', 3, 1, 'This attack deals +40% and Burns.'],
  lucina: ['Counter', 3, 1, 'Dodges the first attack aimed at Lucina this enemy turn and counterattacks.'],
  corrin: ['Dragon Fang Shot', 3, 1, 'Replaces his attack: Special hit on the enemy across only (↑) that causes Bleed.'],
  lucas: ['PK Freeze', 3, 1, 'Replaces his attack: Special hit on the enemy across only (↑) that Freezes it.'],
  pit: ['Guardian Orbitars', 3, 1, 'Reflects the first Special attack aimed at Pit this enemy turn.'],
  villager: ['Timber', 4, 2, 'Replaces his attack: a falling tree hits the enemy across only (↑) for +80% damage.'],
  isabelle: ['Party Ball', 3, 1, 'Allies beside Isabelle heal 20% of their max HP. No attack.'],
  falcon: ['Falcon Punch', 4, 2, 'This attack deals +100%.'],
  pacman: ['Bonus Fruit', 3, 1, 'Pick a fruit, then attack: Cherry (heal 15% first), Bell (targets are Stunned) or Key (+60% damage).', ['Cherry', 'Bell', 'Key']],
  simon: ['Holy Water', 3, 1, 'This attack Burns and deals +50% to Dark enemies.'],
  ken: ['Shoryuken', 3, 1, 'This attack is a guaranteed crit and Burns.'],
  pyra: ['Blade Swap', 2, 0, 'Switch Blades (Pyra ⇄ Mythra), keeping HP %, then attack. Pyra: Attack · Physical · ↑. Mythra: Light · Physical · ↑ ↗.'],
  cloud: ['Limit Break', 4, 2, 'Cloud doesn\'t attack this turn; his next attack deals +100% and counts as a weak-point hit.'],
  hero: ['Command Selection', 3, 1, 'Pick a spell, then attack: Kazap (+60% and Zap), Bang (light hits on the enemies across and on both sides) or Heal (heal 25% first).', ['Kazap', 'Bang', 'Heal']],
  joker: ['Tetrakarn', 3, 1, 'Reflects the first attack aimed at Joker this enemy turn, Physical or Special.'],
  ics: ['Blizzard', 4, 2, 'This attack Freezes every enemy it hits.'],
  doc: ['Megavitamins', 3, 1, 'This attack deals Special damage at +30%, and Dr. Mario heals 10% first.'],
  pichu: ['Thunder Jolt', 3, 1, 'This attack deals +50% and Zaps; Pichu takes 8% max HP recoil.'],
  ylink: ['Fire Arrow', 3, 1, 'Replaces his attack: Special hit on the enemy across only (↑) that Burns it.'],
  chrom: ['Soaring Slash', 3, 1, 'This attack deals +60%; Chrom takes 5% max HP recoil.'],
  gnw: ['Judge', 3, 1, 'Rolls 1–9: this attack deals ×0.2 per number (1 = ×0.2, 9 = ×1.8). A 9 also Stuns.'],
  dpit: ['Electroshock Arm', 3, 1, 'Replaces his attack: hit on the enemy across only (↑) at +50% that Zaps it.'],
  diddy: ['Banana Peel', 3, 1, 'The enemy across slips on a banana and is Slowed. No attack.'],
  rob: ['Robo Beam', 3, 1, 'Replaces his attack: Special hit on the enemy across only (↑) at +50%.'],
  wft: ['Deep Breathing', 4, 2, 'Heals 25% and gets +30% P.Atk and S.Atk for 2 turns. No attack.'],
  mac: ['KO Uppercut', 4, 2, 'This attack deals +80% and is a guaranteed crit.'],
  duckhunt: ['Wild Gunman', 3, 1, 'Replaces its attack: the gunmen shoot every enemy for light Special damage.'],
  richter: ['Cross', 3, 1, 'Replaces his attack: a thrown cross hits the enemies across and on both sides (↖ ↑ ↗).'],
  krool: ['Gut Check', 3, 1, 'The first physical attack on King K. Rool this enemy turn is cancelled and countered for big damage. No attack.'],
  incin: ['Revenge', 3, 1, 'Each hit Incineroar takes this enemy turn adds +25% to his next attack (up to +100%). No attack.'],
  plant: ['Poison Breath', 3, 1, 'Replaces its attack: Special hit on the enemy across only (↑) that Poisons it.'],
  banjo: ['Wonderwing', 4, 2, 'This attack deals +60%, and Banjo & Kazooie can\'t be broken until your next turn.'],
  terry: ['Power Geyser', 3, 1, 'Replaces his attack: physical hits on the enemies across and on both sides (↖ ↑ ↗); +50% if Terry is below 50% HP.'],
  byleth: ['Sword of the Creator', 3, 1, 'This attack causes Bleed, and Byleth heals 20% of the damage dealt.'],
  steve: ['Create Block', 3, 1, 'Steve and the allies beside him take 30% less damage until your next turn. No attack.'],
  seph: ['Shadow Flare', 3, 1, 'Plants a dark orb on the enemy across; it explodes at the start of your next turn (uses S.Atk). No attack.'],
  kazuya: ['Rage Drive', 4, 2, 'This attack deals +50%; below 50% HP it deals +100% and is a guaranteed crit.'],
  sora: ['Magic', 3, 1, 'Pick a spell, then attack: Firaga (Burn), Blizzaga (Freeze the enemy across) or Thundaga (light hits on the enemies across and on both sides).', ['Firaga', 'Blizzaga', 'Thundaga']],
};

const KIND = {
  pt: 'Attack',
  mario: 'Support', peach: 'Support', bowser: 'Support', dk: 'Attack', link: 'Support', zelda: 'Support', ganon: 'Attack',
  marth: 'Attack', ike: 'Attack', robin: 'Attack', pikachu: 'Attack', lucario: 'Support', kirby: 'Copy',
  mk: 'Support', samus: 'Support', ridley: 'Attack', fox: 'Support', falco: 'Attack', ness: 'Support', sonic: 'Attack',
  megaman: 'Support', ryu: 'Support', shulk: 'Attack', olimar: 'Attack', palutena: 'Attack', bayo: 'Support', minmin: 'Attack',
  inkling: 'Attack', snake: 'Support',
  luigi: 'Attack', yoshi: 'Attack', daisy: 'Attack', bjr: 'Support', wario: 'Attack', rosa: 'Support', sheik: 'Attack', tlink: 'Attack',
  zss: 'Attack', dsamus: 'Attack', dedede: 'Attack', wolf: 'Attack', greninja: 'Support', mewtwo: 'Attack', jiggly: 'Support', roy: 'Attack',
  lucina: 'Support', corrin: 'Attack', lucas: 'Attack', pit: 'Support', villager: 'Attack', isabelle: 'Support', falcon: 'Attack', pacman: 'Attack',
  simon: 'Attack', ken: 'Attack', pyra: 'Attack', cloud: 'Support', hero: 'Attack', joker: 'Support',
  ics: 'Attack', doc: 'Attack', pichu: 'Attack', ylink: 'Attack', chrom: 'Attack', gnw: 'Attack', dpit: 'Attack',
  diddy: 'Support', rob: 'Attack', wft: 'Support', mac: 'Attack',
  duckhunt: 'Attack', richter: 'Attack', krool: 'Support', incin: 'Support', plant: 'Attack', banjo: 'Attack', terry: 'Attack',
  byleth: 'Attack', steve: 'Support', seph: 'Support', kazuya: 'Attack', sora: 'Attack',
};

// Final Smash shapes: F = enemy across, arrows = the fighter's own arrows, lane3 = across + both sides, all = every enemy
const FS_SHAPE = {
  pt: 'all',
  mario: 'arrows', peach: 'all', bowser: 'F', dk: 'F', link: 'lane3', zelda: 'all', ganon: 'lane3', marth: 'F', ike: 'arrows',
  robin: 'F', pikachu: 'all', lucario: 'all', kirby: 'all', mk: 'F', samus: 'lane3', ridley: 'all', fox: 'all',
  falco: 'all', ness: 'all', sonic: 'all', megaman: 'lane3', ryu: 'F', shulk: 'F', olimar: 'all', palutena: 'all', bayo: 'all',
  minmin: 'F', inkling: 'lane3', snake: 'all',
  luigi: 'lane3', yoshi: 'all', daisy: 'all', bjr: 'all', wario: 'F', rosa: 'all', sheik: 'lane3', tlink: 'F', zss: 'lane3', dsamus: 'lane3',
  dedede: 'F', wolf: 'all', greninja: 'F', mewtwo: 'all', jiggly: 'all', roy: 'F', lucina: 'F', corrin: 'lane3', lucas: 'all', pit: 'F',
  villager: 'F', isabelle: 'all', falcon: 'F', pacman: 'all', simon: 'lane3', ken: 'F', pyra: 'lane3', cloud: 'F', hero: 'all', joker: 'all',
  ics: 'all', doc: 'lane3', pichu: 'all', ylink: 'F', chrom: 'F', gnw: 'all', dpit: 'F', diddy: 'lane3',
  rob: 'lane3', wft: 'all', mac: 'F', duckhunt: 'all', richter: 'lane3', krool: 'all', incin: 'F',
  plant: 'lane3', banjo: 'all', terry: 'lane3', byleth: 'all', steve: 'lane3', seph: 'all', kazuya: 'F', sora: 'all',
};

// Skill attack patterns that differ from the fighter's own arrows
const SKILL_SHAPE = { dk: 'lane3', pikachu: 'F', falco: 'F', palutena: 'all', luigi: 'lane3', yoshi: 'F', daisy: 'F', wario: 'lane3', tlink: 'lane3', zss: 'F', mewtwo: 'F', corrin: 'F', lucas: 'F', villager: 'F', ylink: 'F', dpit: 'F', rob: 'F', duckhunt: 'all', richter: 'lane3', plant: 'F', terry: 'lane3' };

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
  pt: ['Triple Finish', 'Squirtle, Ivysaur and Charizard hit every enemy with Special damage.'],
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
  luigi: ['Poltergust G-00.0', 'Special hits on the enemies across and on both sides; they are Stunned.'],
  yoshi: ['Stampede!', 'Physical hits on every enemy.'],
  daisy: ['Daisy Blossom', 'Every enemy falls Asleep; Daisy and the allies beside her heal 20%.'],
  bjr: ['Shadow Mario Paint', 'Special hits on every enemy.'],
  wario: ['Wario-Man', 'Massive physical hit to the front.'],
  rosa: ['Power Star', 'Special hits on every enemy.'],
  sheik: ['Sheikah Sweep', 'Physical hits on the enemies across and on both sides.'],
  tlink: ['Triforce Slash', 'Huge physical hit to the front.'],
  zss: ['Gunship', 'Special hits on the enemies across and on both sides.'],
  dsamus: ['Phazon Laser', 'Special beam on the enemies across and on both sides.'],
  dedede: ['Dede-Rush', 'Massive physical hit to the front.'],
  wolf: ['Team Star Wolf', 'Special hits on every enemy.'],
  greninja: ['Secret Ninja Attack', 'Huge Special hit to the front.'],
  mewtwo: ['Psystrike', 'Special hits on every enemy that ignore half of S.Def.'],
  jiggly: ['Puff Up', 'Special hits on every enemy.'],
  roy: ['Critical Hit', 'Huge physical hit to the front; always a crit.'],
  lucina: ['Critical Hit', 'Huge physical hit to the front; always a crit.'],
  corrin: ['Torrential Roar', 'Physical hits on the enemies across and on both sides; each loses 1 break count.'],
  lucas: ['PK Starstorm', 'Special hits on every enemy.'],
  pit: ['Lightning Chariot', 'Huge physical hit to the front.'],
  villager: ['Dream Home', 'Huge physical hit to the front; Villager heals 20%.'],
  isabelle: ['Dream Town Hall', 'Special hits on every enemy; your whole team heals 10%.'],
  falcon: ['Blue Falcon', 'Massive physical hit to the front.'],
  pacman: ['Super Pac-Man', 'Physical hits on every enemy.'],
  simon: ['Grand Cross', 'Special hits on the enemies across and on both sides.'],
  ken: ['Shinryuken', 'Huge physical hit to the front; the target is broken instantly.'],
  pyra: ['Burning Sword / Sacred Arrow', 'Depends on who is out. Pyra: a huge Physical slash across + Burn. Mythra: Special arrows on every enemy.'],
  cloud: ['Omnislash', 'Massive physical hit to the front.'],
  hero: ['Gigaslash', 'Special hits on every enemy.'],
  joker: ['All-Out Attack', 'Special hits on every enemy.'],
  ics: ['Iceberg', 'Special hits on every enemy; each has a 30% chance to be Frozen.'],
  doc: ['Doctor Finale', 'Special hits on the enemies across and on both sides that Burn them.'],
  pichu: ['Volt Tackle', 'Special hits on every enemy.'],
  ylink: ['Triforce Slash', 'Huge physical hit to the front.'],
  chrom: ['Awakening Aether', 'Huge physical hit to the front; Chrom heals 20%.'],
  gnw: ['Octopus', 'Physical hits on every enemy.'],
  dpit: ['Dark Pit Staff', 'Huge Special hit to the front.'],
  diddy: ['Hyper Bombastic Jetpack', 'Physical hits on the enemies across and on both sides.'],
  rob: ['Guidance Robo Beam', 'Special beam on the enemies across and on both sides.'],
  wft: ['Wii Fit', 'Special hits on every enemy.'],
  mac: ['Giga Mac Rush', 'Massive physical barrage to the front.'],
  duckhunt: ['NES Zapper Posse', 'Special hits on every enemy.'],
  richter: ['Grand Cross', 'Special hits on the enemies across and on both sides.'],
  krool: ['Blast-o-Matic', 'Physical hits on every enemy.'],
  incin: ['Max Malicious Moonsault', 'Massive physical hit to the front; the target is broken instantly.'],
  plant: ['Petey Piranha', 'Physical hits on the enemies across and on both sides.'],
  banjo: ['The Mighty Jinjonator', 'Physical hits on every enemy.'],
  terry: ['Triple Wolf', 'Physical hits on the enemies across and on both sides.'],
  byleth: ['Progenitor God Kh\'aos Reborn', 'Physical hits on every enemy.'],
  steve: ['House of Boom', 'Physical hits on the enemies across and on both sides that lower break count by 1.'],
  seph: ['Supernova', 'Special hits on every enemy; each gets a random status.'],
  kazuya: ['Final Blaster', 'Massive physical hit to the front.'],
  sora: ['Kingdom Hearts', 'Special hits on every enemy.'],
};

// id: [name, series, trigger, effect, bonus, hp, patk, pdef, satk, sdef, active?]
// Effect templates (ids are used by the engine). Text: [name, series, trigger, effect, bonus, hp, patk, pdef, satk, sdef]
const EFFECTS = {
  chainChomp: ['Chain Chomp', 'Mario', 'Start of your turn', 'Bites the enemy across for light physical damage.', 'The bite also lowers the target\'s break count by 1.', 5, 10, 5, 0, 0],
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
  akira: ['Akira', 'Virtua Fighter', 'This fighter\'s first hit each turn', 'Deals +20% damage.', 'No fighter from this series yet.', 5, 15, 0, 0, 0],
  alucard: ['Alucard', 'Castlevania', 'This fighter\'s hits', 'Heals this fighter for 20% of the damage dealt.', 'Healing rises to 30%.', 10, 5, 0, 5, 0],
  andross: ['Andross', 'Star Fox', 'Start of your turn', 'Light Special damage to every enemy.', 'The hits deal 50% more damage.', 0, 0, 0, 15, 5],
  arcadeBunny: ['Arcade Bunny', 'Nintendo Badge Arcade', 'First time this fighter uses its skill', 'The claw grabs the enemy with the lowest HP and Stuns it.', 'No fighter from this series yet.', 5, 5, 5, 0, 5],
  ashley: ['Ashley', 'Wario', 'Start of your 2nd turn', 'Every enemy gets a random status: Zap, Slowed or Inked.', 'Enemies also lose 10% S.Def for 2 turns.', 0, 0, 0, 10, 10],
  bomberman: ['Bomberman', 'Bomberman', 'This fighter is KO\'d', 'A bomb deals big Special damage to the enemies across and on both sides.', 'No fighter from this series yet.', 5, 5, 0, 10, 0],
  snagret: ['Burrowing Snagret', 'Pikmin', 'Start of your turn', 'Pecks a random enemy for physical damage.', 'The peck also lowers its break count by 1.', 10, 10, 0, 0, 0],
  colorTV: ['Color TV-Game 15', 'Color TV-Game', 'Start of your turn', 'A ball hits a random enemy twice for light Special damage.', 'No fighter from this series yet.', 0, 0, 10, 10, 0],
  devil: ['Devil', 'Devil World', 'Start of your 3rd turn', 'Shifts the whole enemy formation one lane to the right (lane 5 wraps to lane 1).', 'No fighter from this series yet.', 10, 0, 0, 0, 10],
  dillon: ['Dillon', 'Dillon\'s Rolling Western', 'First hit on this fighter each enemy turn', 'Takes 40% less damage.', 'No fighter from this series yet.', 10, 0, 10, 0, 0],
  kawashima: ['Dr. Kawashima', 'Brain Age', 'Start of your turn', 'Every enemy below 50% HP takes damage equal to 10% of its max HP.', 'No fighter from this series yet.', 5, 0, 5, 10, 0],
  wright: ['Dr. Wright', 'SimCity', 'Start of your 2nd turn', 'Buildings burst up under every enemy for physical damage.', 'No fighter from this series yet.', 10, 10, 0, 0, 0],
  fliesHand: ['Flies & Hand', 'Mario', 'Start of your turn', 'Swats the enemy across for light physical damage; 25% chance to Stun.', 'Stun chance rises to 50%.', 5, 10, 5, 0, 0],
  ghosts: ['Ghosts', 'Pac-Man', 'Start of your turn', 'Four ghosts each hit a random enemy for light damage.', 'The ghosts deal 50% more damage.', 5, 5, 0, 5, 5],
  grayFox: ['Gray Fox', 'Metal Gear', 'Every enemy turn', 'Reflects the first Special attack aimed at this fighter.', 'Also slashes back at the first physical attacker for light damage.', 5, 10, 5, 0, 0],
  isaac: ['Isaac', 'Golden Sun', 'Start of your turn', 'Move Psynergy shoves the enemy across one lane to the left (swapping with whatever is there).', 'No fighter from this series yet.', 0, 0, 5, 10, 5],
  jeff: ['Jeff', 'EarthBound', 'Start of your turn', 'Fires a rocket at the enemy with the lowest HP for Special damage.', 'The rocket deals 50% more damage.', 0, 0, 0, 15, 5],
  kappn: ['Kapp\'n', 'Animal Crossing', 'First time this fighter uses its skill', 'The bus drives off with the enemy across: it\'s swapped to the bench if possible, otherwise Slowed.', 'The enemy also loses 10% of its max HP.', 10, 0, 5, 0, 5],
  knuckleJoe: ['Knuckle Joe', 'Kirby', 'This fighter\'s attacks', 'Vulcan Jab: each hit lands 3 times at 40% power.', 'Each jab lands at 45% power.', 5, 15, 0, 0, 0],
  knuckles: ['Knuckles', 'Sonic', 'This fighter\'s attacks', 'Burrow past defenses: attacks ignore counters, reflects and blocks.', 'Attacks also deal +10% damage.', 5, 10, 5, 0, 0],
  motherBrain: ['Mother Brain', 'Metroid', 'Start of your 3rd turn', 'A laser hits the enemies across and on both sides for big Special damage.', 'Fires again every 3rd turn.', 10, 0, 0, 10, 0],
  nightmare: ['Nightmare', 'Kirby', 'Start of the battle', 'Darkness: every enemy deals 20% less damage for 2 turns.', 'Enemies deal 30% less instead.', 5, 0, 5, 5, 5],
  nikki: ['Nikki', 'Swapnote', 'First time this fighter uses its skill', 'Doodles a wall: this fighter and the allies beside it take 30% less damage until your next turn.', 'No fighter from this series yet.', 10, 0, 5, 0, 5],
  nintendog: ['Nintendog', 'Nintendogs', 'Every attack on this fighter', 'Blocks the view: 25% chance the attack misses.', 'No fighter from this series yet.', 10, 0, 5, 0, 5],
  rathalos: ['Rathalos', 'Monster Hunter', 'Start of your 1st turn', 'Roars to Stun the enemy across, then Burns it.', 'No fighter from this series yet.', 5, 10, 5, 0, 0],
  rodin: ['Rodin', 'Bayonetta', 'First time this fighter uses its skill', 'This fighter gets +30% P.Atk and S.Atk for 3 turns.', 'The boost rises to +50%.', 0, 10, 0, 10, 0],
  sable: ['Sablé Prince', 'Kaeru no Tame ni Kane wa Naru', 'Every attack on this fighter', 'Turns into a snake: 30% chance to Poison the attacker.', 'No fighter from this series yet.', 10, 0, 5, 0, 5],
  goroh: ['Samurai Goroh', 'F-Zero', 'This fighter\'s hits', 'Deals +25% damage to enemies below 50% HP.', 'The bonus rises to +40%.', 5, 15, 0, 0, 0],
  sheriff: ['Sheriff', 'Sheriff', 'Start of your turn', 'Shoots the enemies across and on both sides for light Special damage.', 'No fighter from this series yet.', 0, 0, 0, 15, 5],
  shovelKnight: ['Shovel Knight', 'Shovel Knight', 'This fighter KOs an enemy', 'Digs up treasure: this fighter heals 25% of its max HP.', 'No fighter from this series yet.', 10, 5, 5, 0, 0],
  springMan: ['Spring Man', 'ARMS', 'This fighter\'s first attack each turn', 'Deals +30% to the enemy across.', 'The bonus rises to +45%.', 5, 15, 0, 0, 0],
  starfy: ['Starfy', 'The Legendary Starfy', 'This fighter takes a hit', 'Spins back at the attacker for light damage.', 'No fighter from this series yet.', 10, 0, 10, 0, 0],
  sukapon: ['Sukapon', 'Joy Mech Fight', 'This fighter\'s hits', '25% chance to Stun.', 'No fighter from this series yet.', 5, 10, 5, 0, 0],
  takamaru: ['Takamaru', 'The Mysterious Murasame Castle', 'First time this fighter uses its skill', 'Throws knives at every enemy for light physical damage.', 'No fighter from this series yet.', 5, 15, 0, 0, 0],
  vince: ['Vince', 'Art Academy', 'Start of your turn', 'A drawing chases the enemy with the most HP, dealing 5% of its max HP.', 'No fighter from this series yet.', 5, 0, 5, 10, 0],
  waluigi: ['Waluigi', 'Mario', 'This fighter\'s hits', 'Targets lose 10% P.Def for 2 turns.', 'Targets lose 20% instead.', 5, 10, 5, 0, 0],
  yuri: ['Yuri Kozukata', 'Fatal Frame', 'First time this fighter uses its skill', 'The camera flash Stuns and Poisons the enemy across.', 'No fighter from this series yet.', 0, 0, 0, 10, 10],
  heal_start: ['', '', 'Start of your turn', 'This fighter heals 8% of its max HP.', 'Healing rises to 12%.', 10, 0, 5, 0, 5],
  stat_up_turn: ['', '', 'Start of your turn', 'This fighter gets +5% P.Atk and S.Atk, stacking up to +25%.', 'Stacks +8% at a time, up to +40%.', 0, 10, 0, 10, 0],
  meter_gain: ['', '', 'Start of your turn', 'Your team gains 5% Smash Meter.', 'Gains 8% instead.', 10, 0, 5, 0, 5],
  cd_reduce: ['', '', 'This fighter uses its skill', 'Its skill cooldown is 1 turn shorter.', 'The skill is also ready on turn 1.', 5, 5, 5, 5, 0],
  sdef_down: ['', '', 'This fighter\'s hits', 'Targets lose 15% S.Def for 2 turns.', 'Targets lose 25% instead.', 5, 5, 0, 10, 0],
  aura_sdef: ['', '', 'Always on', 'Allies beside this fighter take 20% less Special damage.', 'The cut rises to 30%.', 5, 0, 0, 5, 10],
  team_heal_start: ['', '', 'Start of your turn', 'Your whole team on the field heals 5%.', 'Healing rises to 8%.', 5, 0, 5, 5, 5],
  spook: ['', '', 'Every hit on this fighter', 'The attacker is spooked: -10% P.Atk for 2 turns.', 'The attacker loses 20% instead.', 10, 0, 5, 0, 5],
  rest: ['', '', 'Once, when this fighter drops below 30% HP', 'Rest: heals 30% of its max HP and falls Asleep.', 'Heals 45% instead.', 15, 0, 5, 0, 0],
  team_up: ['', '', 'While in a Team Combo', 'Everyone in this fighter\'s combo lane deals +20% damage.', 'The bonus rises to +30%.', 5, 10, 5, 0, 0],
  stomp: ['', '', 'Start of your turn', '30% chance to Stun the enemy across.', 'Chance rises to 45%.', 5, 10, 5, 0, 0],
  feed: ['', '', 'Start of your turn', 'The ally on the field with the lowest HP heals 10%.', 'Healing rises to 15%.', 10, 0, 5, 0, 5],
  charge: ['', '', 'This fighter is hit by a Special attack', 'Gains +20% S.Atk for 2 turns (stacks).', 'Gains +30% instead.', 0, 0, 0, 10, 10],
  full_hp: ['', '', 'While this fighter is at full HP', 'Takes 30% less damage.', 'Takes 40% less instead.', 10, 0, 10, 0, 0],
  coach: ['', '', 'Once, when this fighter drops below 50% HP', 'Heals 20% and gets +20% P.Atk for 3 turns.', 'Heals 30% instead.', 10, 5, 5, 0, 0],
  weaken_start: ['', '', 'Start of the battle', 'One random enemy loses 20% of all its stats for 3 turns.', 'Two enemies are weakened instead.', 5, 0, 0, 10, 5],
  volley: ['', '', 'Start of your 2nd and 4th turns', 'Shoots every enemy for light Special damage.', 'The shots deal 50% more damage.', 0, 0, 5, 10, 5],
  team_heal_skill: ['', '', 'First time this fighter uses its skill', 'Heals every ally on the field 15%.', 'Healing rises to 25%.', 10, 0, 0, 5, 5],
  counter_throw: ['', '', 'First physical hit on this fighter each enemy turn', 'Throws the attacker back for half the damage taken.', 'Throws back the full damage instead.', 5, 10, 5, 0, 0],
  vs_broken: ['', '', 'This fighter\'s hits', 'Deals +30% to dizzy (broken) enemies.', 'The bonus rises to +50%.', 5, 15, 0, 0, 0],
  dark_firaga: ['', '', 'Start of your 3rd turn', 'Special hits on every enemy that Burn them.', 'Also fires on your 6th turn.', 5, 0, 0, 15, 0],
  cd_team: ['', '', 'Start of your 3rd turn', 'Every ally\'s skill cooldown drops by 1.', 'Drops by 2 instead.', 10, 0, 5, 0, 5],
  limit: ['', '', 'After this fighter is hit 3 times', 'Its next attack deals +60%.', 'The bonus rises to +90%.', 5, 10, 5, 0, 0],
  bulk: ['', '', 'Always on', 'This fighter has +15% max HP.', 'Has +25% max HP instead.', 10, 0, 5, 0, 5],
  aura_satk: ['', '', 'Always on', 'Allies beside this fighter get +10% S.Atk.', 'The boost rises to +15%.', 0, 0, 5, 10, 5],
  disguise: ['', '', 'First hit on this fighter in the battle', 'Its disguise takes the hit: no damage.', 'The first two hits deal no damage.', 10, 0, 5, 0, 5],
  vampire: ['', '', 'This fighter KOs an enemy', 'Its max HP and HP rise by 15%.', 'They rise by 25% instead.', 10, 5, 0, 5, 0],
  cleanse: ['', '', 'Start of your turn', 'Removes one status from every ally on the field.', 'Allies also heal 3%.', 5, 0, 5, 5, 5],
  soul: ['', '', 'Any enemy is KO\'d', 'This fighter gets +15% P.Atk and S.Atk for the rest of the battle.', 'Gets +25% instead.', 0, 10, 0, 10, 0],
  burn_hits: ['', '', 'This fighter\'s hits', 'Targets are Burned.', 'Burn lasts 1 extra turn.', 0, 10, 0, 10, 0],
  curse: ['', '', 'Start of your 2nd turn', 'The enemy across is Slowed and Inked.', 'It\'s also Poisoned.', 0, 0, 5, 10, 5],
  thwomp: ['Thwomp', 'Mario', 'An enemy moves into the slot across', 'That enemy takes physical damage equal to 10% of its max HP.', 'The enemy is also Stunned.', 10, 0, 10, 0, 0],
  hammerBro: ['Hammer Bro', 'Mario', 'This fighter\'s front attack', 'The enemies beside the target take 25% splash damage.', 'Splash rises to 40%.', 5, 10, 0, 5, 0],
  starman: ['Starman', 'EarthBound', 'Start of your turn', 'PK Beam hits the enemy across for Special damage.', 'The beam also Zaps.', 0, 0, 0, 15, 5],
  zero: ['Zero', 'Mega Man', 'After this fighter attacks', 'Z-Saber slash on the enemy across for physical damage.', 'The slash deals 50% more damage.', 5, 15, 0, 0, 0],
};

// Spirits: [name, series, type, effect id, trigger?, effect text?, bonus text?]
// Stat boosts come from the effect template; a Spirit whose type matches its fighter gives +50% of that boost.
const SPIRITS = {
  toad: ['Toad', 'Mario', 'Shield', 'meter_gain', 'Start of your turn', 'Cheers the team on: your team gains 5% Smash Meter.', 'Gains 8% instead.'],
  captainToad: ['Captain Toad', 'Mario', 'Shield', 'nintendog', 'Every attack on this fighter', 'Ducks behind his pack: 25% chance the attack misses.', 'Miss chance rises to 35%.'],
  boo: ['Boo', 'Mario', 'Dark', 'spook'],
  kamek: ['Kamek', 'Mario', 'Dark', 'isaac', 'Start of your turn', 'Magic shoves the enemy across one lane to the left (swapping with whatever is there).', 'The shoved enemy is also Zapped.'],
  chainChomp: ['Chain Chomp', 'Mario', 'Attack', 'chainChomp'],
  waluigi: ['Waluigi', 'Mario', 'Grab', 'waluigi'],
  egadd: ['Professor E. Gadd', 'Mario', 'Light', 'arcadeBunny', 'First time this fighter uses its skill', 'The Poltergust grabs the enemy with the lowest HP and Stuns it.', 'The grabbed enemy also loses 10% of its max HP.'],
  petey: ['Petey Piranha', 'Mario', 'Attack', 'wright', 'Start of your 2nd turn', 'A ground pound hits every enemy for physical damage.', 'The ground pound deals 50% more damage.'],
  cranky: ['Cranky Kong', 'Donkey Kong', 'Grab', 'nikki', 'First time this fighter uses its skill', 'This fighter and the allies beside it take 30% less damage until your next turn.', 'The cut rises to 40%.'],
  funky: ['Funky Kong', 'Donkey Kong', 'Grab', 'sheriff', 'Start of your turn', 'Fires on the enemies across and on both sides for light Special damage.', 'The shots deal 50% more damage.'],
  dixie: ['Dixie Kong', 'Donkey Kong', 'Attack', 'team_up', 'While in a Team Combo', 'Kong team-up: everyone in this fighter\'s combo lane deals +20% damage.', 'The bonus rises to +30%.'],
  impa: ['Impa', 'Zelda', 'Shield', 'takamaru', 'First time this fighter uses its skill', 'Throws knives at every enemy for light physical damage.', 'The knives deal 50% more damage.'],
  midna: ['Midna', 'Zelda', 'Dark', 'midna'],
  skullKid: ['Skull Kid', 'Zelda', 'Dark', 'skullKid'],
  fi: ['Fi', 'Zelda', 'Light', 'sukapon', 'This fighter\'s hits', '25% chance to Stun.', 'Stun chance rises to 35%.'],
  metroid: ['Metroid', 'Metroid', 'Grab', 'metroid'],
  motherBrain: ['Mother Brain', 'Metroid', 'Dark', 'motherBrain'],
  kraid: ['Kraid', 'Metroid', 'Grab', 'starfy', 'This fighter takes a hit', 'Belly spikes hit the attacker back for light damage.', 'The spikes deal 50% more damage.'],
  lyn: ['Lyn', 'Fire Emblem', 'Attack', 'lyn'],
  tiki: ['Tiki', 'Fire Emblem', 'Shield', 'tiki'],
  blackKnight: ['Black Knight', 'Fire Emblem', 'Shield', 'blackKnight'],
  hector: ['Hector', 'Fire Emblem', 'Attack', 'dillon', 'First hit on this fighter each enemy turn', 'Takes 40% less damage.', 'Takes 50% less instead.'],
  camilla: ['Camilla', 'Fire Emblem', 'Dark', 'sdef_down', 'This fighter\'s hits', 'Dark magic: targets lose 15% S.Def for 2 turns.', 'Targets lose 25% instead.'],
  mew: ['Mew', 'Pokémon', 'Light', 'stat_up_turn'],
  snorlax: ['Snorlax', 'Pokémon', 'Grab', 'rest'],
  gengar: ['Gengar', 'Pokémon', 'Dark', 'sable', 'Every attack on this fighter', 'Curse: 30% chance to Poison the attacker.', 'Chance rises to 45%.'],
  gardevoir: ['Gardevoir', 'Pokémon', 'Light', 'aura_sdef', 'Always on', 'Light Screen: allies beside this fighter take 20% less Special damage.', 'The cut rises to 30%.'],
  eevee: ['Eevee', 'Pokémon', 'Light', 'heal_start'],
  lugia: ['Lugia', 'Pokémon', 'Light', 'moon', 'Start of your 5th turn', 'Aeroblast: Special damage to every enemy equal to 20% of their max HP.', 'Fires on your 4th turn instead.'],
  bandanaDee: ['Bandana Waddle Dee', 'Kirby', 'Grab', 'fliesHand', 'Start of your turn', 'Spear jab on the enemy across for light physical damage; 25% chance to Stun.', 'Stun chance rises to 50%.'],
  magolor: ['Magolor', 'Kirby', 'Light', 'devil', 'Start of your 3rd turn', 'Opens a portal that shifts the whole enemy formation one lane to the right (lane 5 wraps to lane 1).', 'The shifted enemies are also Zapped.'],
  knuckleJoe: ['Knuckle Joe', 'Kirby', 'Grab', 'knuckleJoe'],
  krystal: ['Krystal', 'Star Fox', 'Light', 'krystal'],
  andross: ['Andross', 'Star Fox', 'Dark', 'andross'],
  paula: ['Paula', 'EarthBound', 'Light', 'rathalos', 'Start of your 1st turn', 'PK Fire Stuns the enemy across and Burns it.', 'The fire also deals Special damage.'],
  jeff: ['Jeff', 'EarthBound', 'Light', 'jeff'],
  mrSaturn: ['Mr. Saturn', 'EarthBound', 'Shield', 'colorTV', 'Start of your turn', 'Bonks a random enemy twice for light Special damage.', 'The bonks deal 50% more damage.'],
  shadow: ['Shadow', 'Sonic', 'Dark', 'shadow'],
  tails: ['Tails', 'Sonic', 'Shield', 'cd_reduce'],
  knuckles: ['Knuckles', 'Sonic', 'Attack', 'knuckles'],
  zero: ['Zero', 'Mega Man', 'Attack', 'zero'],
  protoMan: ['Proto Man', 'Mega Man', 'Shield', 'wily', 'This fighter\'s attacks (30% chance)', 'Charged shot: causes Burn, Freeze or Zap at random.', 'Chance rises to 50%.'],
  guile: ['Guile', 'Street Fighter', 'Attack', 'guile'],
  chunLi: ['Chun-Li', 'Street Fighter', 'Attack', 'klaptrap', 'This fighter\'s first hit each turn', 'Lowers the target\'s break count by 1 extra.', 'The target also loses 10% P.Def for 2 turns.'],
  riki: ['Riki', 'Xenoblade', 'Shield', 'riki'],
  fiora: ['Fiora', 'Xenoblade', 'Attack', 'akira', 'This fighter\'s first hit each turn', 'Deals +20% damage.', 'The bonus rises to +35%.'],
  louie: ['Louie', 'Pikmin', 'Shield', 'shovelKnight', 'This fighter KOs an enemy', 'Finds treasure: this fighter heals 25% of its max HP.', 'Healing rises to 40%.'],
  snagret: ['Burrowing Snagret', 'Pikmin', 'Grab', 'snagret'],
  phosphora: ['Phosphora', 'Kid Icarus', 'Light', 'phosphora'],
  viridi: ['Viridi', 'Kid Icarus', 'Light', 'team_heal_start', 'Start of your turn', 'Nature\'s blessing: your whole team on the field heals 5%.', 'Healing rises to 8%.'],
  rodin: ['Rodin', 'Bayonetta', 'Dark', 'rodin'],
  springMan: ['Spring Man', 'ARMS', 'Attack', 'springMan'],
  squid: ['Squid Sisters', 'Splatoon', 'Shield', 'squid'],
  grayFox: ['Gray Fox', 'Metal Gear', 'Shield', 'grayFox'],
  ashley: ['Ashley', 'Wario', 'Dark', 'ashley'],
  tomNook: ['Tom Nook', 'Animal Crossing', 'Grab', 'vince', 'Start of your turn', 'Collects interest: the enemy with the most HP loses 5% of its max HP.', 'Interest rises to 8%.'],
  kappn: ['Kapp\'n', 'Animal Crossing', 'Grab', 'kappn'],
  goroh: ['Samurai Goroh', 'F-Zero', 'Attack', 'goroh'],
  ghosts: ['Ghosts', 'Pac-Man', 'Grab', 'ghosts'],
  alucard: ['Alucard', 'Castlevania', 'Dark', 'alucard'],
  polarBear: ['Polar Bear', 'Ice Climber', 'Attack', 'stomp'],
  chefGW: ['Chef (Game & Watch)', 'Game & Watch', 'Shield', 'feed'],
  gyromite: ['Gyromite', 'R.O.B.', 'Grab', 'charge'],
  balanceBoard: ['Wii Balance Board', 'Wii Fit', 'Shield', 'full_hp'],
  docLouis: ['Doc Louis', 'Punch-Out!!', 'Shield', 'coach'],
  wildGunman: ['Wild Gunman', 'Duck Hunt', 'Shield', 'volley'],
  mumbo: ['Mumbo Jumbo', 'Banjo-Kazooie', 'Light', 'team_heal_skill'],
  gruntilda: ['Gruntilda', 'Banjo-Kazooie', 'Dark', 'curse'],
  geese: ['Geese Howard', 'Fatal Fury', 'Attack', 'counter_throw'],
  creeper: ['Creeper', 'Minecraft', 'Grab', 'bomberman', 'This fighter is KO\'d', 'Explodes, dealing big Special damage to the enemies across and on both sides.', 'The blast deals 50% more damage.'],
  heihachi: ['Heihachi Mishima', 'Tekken', 'Attack', 'vs_broken'],
  riku: ['Riku', 'Kingdom Hearts', 'Light', 'dark_firaga'],
  morgana: ['Morgana', 'Persona', 'Light', 'cd_team'],
  tifa: ['Tifa', 'Final Fantasy', 'Attack', 'limit'],
  ifrit: ['Ifrit', 'Final Fantasy', 'Attack', 'burn_hits'],
  kingSlime: ['King Slime', 'Dragon Quest', 'Grab', 'bulk'],
  mimikyu: ['Mimikyu', 'Pokémon', 'Shield', 'disguise'],
  ghirahim: ['Ghirahim', 'Zelda', 'Dark', 'ghirahim'],
  chefKawasaki: ['Chef Kawasaki', 'Kirby', 'Grab', 'chef'],
  nightmare: ['Nightmare', 'Kirby', 'Dark', 'nightmare'],
  dracula: ['Dracula', 'Castlevania', 'Dark', 'vampire'],
  kkSlider: ['K.K. Slider', 'Animal Crossing', 'Shield', 'cleanse'],
  hades: ['Hades', 'Kid Icarus', 'Dark', 'soul'],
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

// Pokémon Trainer forms: [type, dmg, arrows, hp, patk, pdef, satk, sdef, weak, break, art]
const FORMS = {
  pt: {
    Squirtle: ['Shield', 'Special', 'F', 85, 70, 90, 95, 80, 'Right', 2, 'pt-squirtle'],
    Ivysaur: ['Grab', 'Phys', 'F L', 95, 85, 80, 75, 65, 'Front', 3, 'pt-ivysaur'],
    Charizard: ['Attack', 'Phys', 'F L', 110, 90, 75, 80, 45, 'Right', 3, 'pt-charizard'],
  },
  pyra: {
    Pyra: ['Attack', 'Phys', 'F', 95, 120, 85, 60, 60, 'Front', 3, 'pyra-pyra'],
    Mythra: ['Light', 'Phys', 'F R', 80, 100, 65, 80, 75, 'Right', 2, 'pyra-mythra'],
  },
};
// per-form Final Smash overrides: [name, text, shape]
const FORM_FINALS = {
  pyra: {
    Pyra: ['Burning Sword', 'A huge Physical slash on the enemy across that inflicts Burn.', 'F'],
    Mythra: ['Sacred Arrow', 'Special light arrows hit every enemy.', 'all'],
  },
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
  if (FORMS[id]) {
    fighters[id].forms = {};
    for (const [fn, v] of Object.entries(FORMS[id])) {
      fighters[id].forms[fn] = { type: v[0], dmg: v[1], arrows: v[2].split(' '), hp: v[3], patk: v[4], pdef: v[5], satk: v[6], sdef: v[7], weak: v[8], break: v[9], art: v[10] };
      const ff = FORM_FINALS[id] && FORM_FINALS[id][fn];
      if (ff) fighters[id].forms[fn].final = { name: ff[0], text: ff[1], shape: ff[2] };
    }
    fighters[id].formOrder = Object.keys(FORMS[id]);
    fighters[id].startForm = Object.keys(FORMS[id])[0];
  }
}
// fighter data with a form applied (Pokémon Trainer)
const formCache = {};
const { BOSSES } = require('./bosses');
function formOf(fid, form) {
  if (BOSSES[fid]) { // bosses: form 'p2' is phase 2
    const b = BOSSES[fid];
    if (form !== 'p2' || !b.p2name) return b;
    return formCache['boss:' + fid] || (formCache['boss:' + fid] = { ...b, name: b.p2name, ...(b.p2img ? { img: b.p2img, art: b.p2art } : {}) });
  }
  const f = fighters[fid];
  if (!form || !f.forms || !f.forms[form]) return f;
  const k = fid + ':' + form;
  if (!formCache[k]) formCache[k] = { ...f, ...f.forms[form], name: `${f.name} (${form})`, form, cardArt: f.forms[form].art };
  return formCache[k];
}

const assists = {}; // Spirits (kept under the internal name "assists")
for (const [id, sp] of Object.entries(SPIRITS)) {
  const [name, series, type, effect, trigger, text, bonusText] = sp;
  const e = EFFECTS[effect];
  if (!e) throw new Error('Unknown effect ' + effect);
  assists[id] = { id, art: id, name, series, type, effect, trigger: trigger || e[2], effect_text: text || e[3], bonus: bonusText || e[4], hp: e[5], patk: e[6], pdef: e[7], satk: e[8], sdef: e[9] };
  assists[id].effectText = assists[id].effect_text;
  delete assists[id].effect_text;
}
// skill names announced when a Spirit activates
const SKILL_NAMES = {
  meter_gain: 'Cheer Squad',
  nintendog: 'Pack Dodge',
  spook: 'Spook',
  isaac: 'Magikoopa Shove',
  chainChomp: 'Chomp',
  waluigi: 'Wah Kick',
  arcadeBunny: 'Poltergust',
  wright: 'Ground Pound',
  nikki: 'Cane Guard',
  sheriff: 'Funky Barrage',
  team_up: 'Kong Team-Up',
  takamaru: 'Sheikah Knives',
  midna: 'Twilight Pull',
  skullKid: 'Mischief Flip',
  sukapon: 'Stun Blade',
  metroid: 'Energy Drain',
  motherBrain: 'Brain Beam',
  starfy: 'Belly Spikes',
  lyn: 'Lightning Slash',
  tiki: 'Divine Dragon',
  blackKnight: 'Blessed Armor',
  dillon: 'Iron Wall',
  sdef_down: 'Dark Magic',
  stat_up_turn: 'Ancient Power',
  rest: 'Rest',
  sable: 'Curse',
  aura_sdef: 'Light Screen',
  heal_start: 'Wish',
  moon: 'Aeroblast',
  fliesHand: 'Spear Jab',
  devil: 'Dimension Rift',
  knuckleJoe: 'Vulcan Jab',
  krystal: 'Ice Staff',
  andross: 'Polygon Storm',
  rathalos: 'PK Fire',
  jeff: 'Bottle Rocket',
  colorTV: 'Saturn Bonk',
  shadow: 'Chaos Control',
  cd_reduce: 'Tail Spin',
  knuckles: 'Burrow',
  zero: 'Z-Saber',
  wily: 'Charged Shot',
  guile: 'Sonic Guard',
  klaptrap: 'Spinning Bird Kick',
  riki: 'Heropon Heal',
  akira: 'Monado Edge',
  shovelKnight: 'Treasure Find',
  snagret: 'Snagret Peck',
  phosphora: 'Lightning Bolt',
  team_heal_start: "Nature's Blessing",
  rodin: 'Infernal Forge',
  springMan: 'Spring Punch',
  squid: 'Splat Finish',
  grayFox: 'Cyborg Reflect',
  ashley: 'Dark Spell',
  vince: 'Collect Interest',
  kappn: 'Bus Ride',
  goroh: 'Samurai Slash',
  ghosts: 'Ghost Swarm',
  alucard: 'Soul Steal',
  stomp: 'Ice Stomp',
  feed: 'Fresh Meal',
  charge: 'Gyro Charge',
  full_hp: 'Balance Stance',
  coach: 'Pep Talk',
  volley: 'Quick Draw',
  team_heal_skill: 'Mumbo Magic',
  curse: 'Witch Hex',
  counter_throw: 'Deadly Rave',
  bomberman: 'Creeper Blast',
  vs_broken: 'Demon Fist',
  dark_firaga: 'Dark Firaga',
  cd_team: 'Phantom Thief',
  limit: 'Limit Break',
  burn_hits: 'Hellfire',
  bulk: 'Slime Bulk',
  disguise: 'Disguise',
  ghirahim: 'Demon Blade',
  chef: 'Cook-Off',
  nightmare: 'Darkness',
  vampire: 'Vampire Rise',
  cleanse: 'Aircheck',
  soul: 'Underworld Soul',
};
for (const a of Object.values(assists)) a.skillName = SKILL_NAMES[a.effect] || a.name;
// Spirit image file (public/images/spirits/<id>.webp|png|jpg)
{
  const fs = require('fs'), path = require('path');
  const dir = path.join(__dirname, '..', 'public', 'images', 'spirits');
  let files = [];
  try { files = fs.readdirSync(dir); } catch (e) { /* no folder */ }
  for (const a of Object.values(assists)) a.img = files.find((f) => f.replace(/\.[^.]+$/, '') === a.art) || null;
}
const TYPE_BONUS = 1.5; // a Spirit whose type matches its fighter gives +50% of its stat boost

const statuses = {};
for (const [id, s] of Object.entries(STATUSES)) statuses[id] = { id, name: s[0], text: s[1], turns: s[2] };

// alternate costumes (data/skins.json, art in public/images/skins)
{
  let SK = {};
  try { SK = require('../data/skins.json'); } catch (e) { /* none */ }
  const defs = SK._defaults || {};
  for (const f of Object.values(fighters)) {
    f.skins = (SK[f.id] || []).map((x) => ({ id: x.id, name: x.name, display: x.display || null, art: x.art }));
    f.defaultSkin = defs[f.id] || 'Default';
  }
}
// Smash Ultimate fighter numbers (an Echo is "e", sorted right after its original) and Spirit numbers
{
  const FN = `mario:1 dk:2 link:3 samus:4 dsamus:4e yoshi:5 kirby:6 fox:7 pikachu:8 luigi:9 ness:10 falcon:11 jiggly:12 peach:13 daisy:13e
bowser:14 ics:15 sheik:16 zelda:17 doc:18 pichu:19 falco:20 marth:21 lucina:21e ylink:22 ganon:23 mewtwo:24 roy:25 chrom:25e gnw:26
mk:27 pit:28 dpit:28e zss:29 wario:30 snake:31 ike:32 pt:33 diddy:36 lucas:37 sonic:38 dedede:39 olimar:40 lucario:41 rob:42 tlink:43
wolf:44 villager:45 megaman:46 wft:47 rosa:48 mac:49 greninja:50 palutena:54 pacman:55 robin:56 shulk:57 bjr:58 duckhunt:59 ryu:60
ken:60e cloud:61 corrin:62 bayo:63 inkling:64 ridley:65 simon:66 richter:66e krool:67 isabelle:68 incin:69 plant:70 joker:71 hero:72
banjo:73 terry:74 byleth:75 minmin:76 steve:77 seph:78 pyra:79 kazuya:81 sora:82`;
  for (const pair of FN.split(/\s+/)) {
    const [id, n] = pair.split(':');
    if (!fighters[id]) continue;
    const echo = n.endsWith('e');
    fighters[id].no = parseInt(n, 10) + (echo ? 0.5 : 0);
    fighters[id].noLabel = echo ? `${parseInt(n, 10)}ε` : n;
  }
  const SN = `toad:31 captainToad:32 waluigi:35 boo:48 chainChomp:51 petey:54 kamek:61 egadd:120 cranky:140 funky:141 dixie:145 impa:193
skullKid:205 midna:222 fi:227 ghirahim:228 metroid:277 motherBrain:278 kraid:283 nightmare:341 magolor:355 bandanaDee:361
chefKawasaki:378 knuckleJoe:379 krystal:387 andross:400 gengar:443 eevee:459 snorlax:461 mew:465 lugia:484 gardevoir:488
mimikyu:555 paula:572 jeff:573 mrSaturn:577 goroh:594 polarBear:608 tiki:630 lyn:645 blackKnight:665 camilla:683 chefGW:699
hades:717 viridi:723 phosphora:724 ashley:739 grayFox:751 tails:777 knuckles:781 shadow:788 louie:800 snagret:813 gyromite:824
tomNook:828 kkSlider:832 kappn:846 protoMan:865 zero:907 balanceBoard:923 docLouis:934 ghosts:948 fiora:952 riki:958
wildGunman:975 chunLi:980 guile:984 rodin:1012 squid:1030 alucard:1055 hector:1063 dracula:1075 springMan:1287 morgana:1309
kingSlime:1331 mumbo:1340 gruntilda:1344 geese:1360 creeper:1431 tifa:1440 ifrit:1452 heihachi:1476 riku:1505`;
  for (const pair of SN.split(/\s+/)) {
    const [id, n] = pair.split(':');
    if (assists[id]) assists[id].no = +n;
  }
}
for (const id of Object.keys(BOSSES)) if (fighters[id]) throw new Error(`Boss id "${id}" clashes with a fighter id`);
module.exports = { fighters, assists, statuses, bosses: BOSSES, HP_SCALE, TYPE_BONUS, formOf };
