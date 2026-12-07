# SSBU IF

A Toaru IF (A Certain Magical Index: Imaginary Fest)-style lane battler with the Super Smash Bros. Ultimate cast.

- 5 lanes per side, 3 fighters on the field + up to 3 on the bench
- Plan your turn (moves, bench swap, one action per fighter: Attack / Skill / Final Smash / Team Combo), then Lock in
- Playback shows all movement first, then each lane 1 → 5 acts one at a time
- One shared team Smash Meter (max 300%); a Final Smash costs 100% and that fighter can't use another on its next turn
- Attack skills are that fighter's attack for the turn; Support skills replace the attack
- Spirits (one per fighter) boost stats and trigger passive effects; ★ same series = stronger effect, ◆ same type = +50% stat boost
- Arrows (↑ front, ↖ ↗ diagonals), weak sides and Shield Break
- Types: Attack > Grab > Shield > Attack, Light ⇄ Dark
- PvP rooms (4-letter code) and PvE vs CPU (3 waves; CPU fighters fire their Final Smash when their action gauge fills)

Design data lives in the "Smash IF Battler - Fighter Stats" Sheet and is mirrored in `src/data.js`.

## Run

```
npm install
npm start        # http://localhost:3000
npm run sim      # CPU-vs-CPU balance sim
```

Deploys to Render with `render.yaml` (free web service).

## Dex and costumes
- **Dex** (home screen or the builder header): every fighter and Spirit with stats, attack ranges (normal / skill / Final Smash), skills, costumes and same-series links.
- Alternate costumes live in `data/skins.json` with art in `public/images/skins/`. Pick one per fighter in the team builder.
- Spirit art: `public/images/spirits/<spirit id>.webp|png|jpg`.

## Sprite Studio key
Saving in the Studio needs the `STUDIO_KEY` environment variable (set it in Render → Environment). Without it the Studio is view-only. Enter the same key in the Studio's lock box to unlock saving.

## Bosses
`src/bosses.js` defines the 9 bosses (stats, moves, phase-2 moves, ultimate). A boss fills lanes 2–4, telegraphs its next move,
can be Broken to cancel charged moves, and enters phase 2 below half HP. Wave 3 on Normal (50%) / Hard (75%) can be a boss.
Boss Rush (`difficulty: 'rush'`) runs every boss in random order; the boss AI level rises with each boss defeated.
Images: `public/images/bosses/<id>.webp` (boss ids never reuse a fighter id: Boss Ganon is `bossganon`) (Dracula phase 2: `dracula2.png`).
