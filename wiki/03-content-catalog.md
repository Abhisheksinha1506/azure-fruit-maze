# Content Catalog

## Core items (bonus.htm, verbatim parameters)

**Good:** PowerGum (12s eat-monsters), Life, Shield (10s
invulnerable-but-can't-eat), Armaggedon (stocked: kill all /
destroy hut), Shockwave (stocked: kill in ~3-square range,
50pts each), StopTime (stocked: halt countdown), HighSpeed
(stocked), UltraPoints (10s: boxes worth 10), Ice (8s: freeze
all monsters, edible), Luck (random good bonus), Azure Fruit Maze by
Night (125s lights-out malus actually listed as timed).

**Bad:** LoseBonus (-150, clears stock), InvertKeys (15s),
Ceiling (75s-ish propel up, can't eat), DeepFog (50s),
MalusMap (150s hides minimap), NegBoxes (-1/box), FreezeTime
(20×time can't move), LowSpeed (10×time), Random bonus picker.

## Systems

- Grid-step movement; 1 square = 3 game units.
- Countdown timer per map; StopTime pauses it (not PowerGum's).
- Priority rules: new bonus replaces old; malus blocks pickup
  of stocked bonus until it ends; PowerGum/Life independent.
- Minimap (TAB): player blue triangle, monsters red diamonds,
  PowerGums green triangles.
- ini options: mouse smoothing/sensitivity, volumes,
  `alternate_controls`, `--nosound` flag, proximity warning.

## Version history (notes_*.htm)

0.6.0–0.6.4 (Aug–Oct 2001): SDL engine, MangoPeeler level
ditor, new geometry for GlowBoxes/winning post, strategic
minimap on HUD, in-game menu, alternate controls, new
textures/music, time-warning sounds, collision fixes.
