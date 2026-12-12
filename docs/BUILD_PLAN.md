# Build Plan — Azure Fruit Maze

Vanilla JS canvas, zero deps, DOM-free sim.

- `js/data.js` — bonus/malus table verbatim from bonus.htm
- `js/level.js` — hand maze + auto GlowBox fill + specials
- `js/sim.js` — grid movement, items, monsters, teleports,
  huts, timer, stocked bonuses, win/lose
- `js/render.js` — top-down view, HUD, minimap, overlays
- `js/game.js` — keyboard shell (arrows/F1-F4/TAB/ESC/Enter)
- `tests/smoke.js` — 17 headless checks
