# SSBU IF

A Toaru IF (A Certain Magical Index: Imaginary Fest)-style lane battler with the Super Smash Bros. Ultimate cast.

- 5 lanes per side, 3 fighters on the field + up to 3 on the bench
- Move freely, use cooldown skills, Final Smashes (Smash Meter, up to 300%), Assist Trophies and Team Combos, then attack — lanes fire 1 → 5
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
