# Azure Fruit Maze

![Concept art: A cheerful blue mango gobbles glowing blue boxes in a hedge labyrinth while purple monsters prowl.](docs/concept-art.svg)

Guide a blue fruit through a labyrinth, collect glowing boxes and turn the hunt on the monsters.

> Inspired by an older game. It is not affiliated with or endorsed by that game's creators or rights holders.

**Play it:** https://azure-fruit-maze.vercel.app

![azure-fruit-maze Architecture](docs/architecture.svg)

<details>
<summary>Technical Architecture &amp; Audit Flowchart (Mermaid)</summary>

```mermaid
flowchart TB
    subgraph Entry["1. Entry & Interface (JavaScript/HTML)"]
        UI["render.js, sim.js"]
    end
    subgraph Core["2. Audited Code Modules"]
        Logic["hedge, fruit, island, glowBox"]
    end
    subgraph Data["3. State, Assets & Integrations"]
        Store["Local Runtime"]
        Audit["[AUDIT] No CI/CD workflow (.github/workflows)"]
    end
    UI -->|"Invokes / Events"| Logic
    Logic -->|"Reads / Writes"| Store
    Logic -.->|"Audit Finding"| Audit
```

</details>

## Features

- **Grid-step movement** — smooth steps at the manual's
  grid cadence with wall collision and teleport transfers.
- **Grumblo AI** — greedy chase when hostile, flee when
  PowerGum/Ice is active, frozen under Ice, hut respawn timers,
  and no teleport usage (all manual-stated behaviors).
- **Full item system** — every bonus and malus in the manual's
  table is implemented and drawn as a floor pickup; stocked
  abilities occupy four F-key slots.
- **HUD** — score, lives, countdown (red under 30 s), active
  effect timers, stock slots, and the TAB strategic minimap
  with the manual's glyph legend (blue triangle you, red
  diamonds monsters, green triangles PowerGums).
- **Headless-testable sim** — `tests/smoke.js` runs 17 checks:
  level build, movement, eating, power mode, monster contact,
  stocked bonuses, item pickup, win path, teleports, and a
  30,000-tick stability soak.
- **Zero dependencies** — plain HTML5 canvas and vanilla JS.

## How to play / controls

Open `game/index.html` directly in any modern browser — no
server required.

| Action | Keys |
|---|---|
| Move (grid steps) | Arrow keys |
| Toggle minimap | TAB |
| Use stocked bonus | F1–F4 |
| Start / advance | Enter |
| Menu | ESC |

Eat all blue GlowBoxes, then step onto the POST to win. Green
PowerGums let you hunt red Grumblos; circles are item
pedestals — green/blue are bonuses, red are maluses, gold are
stockables. Don't let the countdown hit zero.

## Getting started

1. Clone or download this repository.
2. Open `game/index.html` in a browser, or run
   `python3 -m http.server` inside `game/` and visit
   `http://localhost:8000`.
3. Press Enter and play.

To verify the simulation without a browser:

```
node game/tests/smoke.js
```

To lint all JavaScript:

```
for f in game/js/*.js game/tests/*.js; do node --check "$f"; done
```

## Game content

Four Grumblos patrol (from spawn markers plus hut assignments) with chase/flee AI. The countdown starts at 300 seconds; StopTime freezes it, PowerGum's own timer keeps running — per the manual.

## Project structure

```
game/            Playable browser game (static site)
  index.html     Entry point
  css/style.css  Page styling
  js/data.js     Bonus/malus table (from bonus.htm)
  js/level.js    Maze + auto-fill + specials extraction
  js/sim.js      Movement, items, monsters, timer, win/lose
  js/render.js   Top-down view, HUD, minimap, overlays
  js/game.js     Keyboard input shell
  tests/smoke.js Headless Node smoke test (17 checks)
wiki/            Documentation wiki (open wiki/index.html)
  01-overview.md … 06-faq.md
docs/            Build plan, playtest notes, known issues
TITLE.txt        Canonical game title
DESCRIPTION.txt  One-line repo description
TOPICS.txt       GitHub topics
LICENSE          MIT license
TODO.md          Future work
BUILD_COMMANDS.txt  Lint/smoke commands used by the build gate
```

## Roadmap / known issues

See `docs/KNOWN_ISSUES.md` and `TODO.md`.

## Credits

- Code, art and text in this repository: the project author, with AI assistance.

## License

MIT, see [LICENSE](LICENSE). It covers this project's own code, art and text.
