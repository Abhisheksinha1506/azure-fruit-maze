# Game Design

## design

maze-chase-in-a-maze with a twist: first-person-ish look (mouse)
plus grid-step movement, monster huts, one-way-for-players
teleports, a post-eating goal, a countdown, and a deep
bonus/malus economy with stocked ability slots.

## systems (all rules)

- **Movement**: grid steps at 0.22s; arrows set desired
  direction; smooth continuous motion between cells.
- **GlowBoxes**: fill corridors; 1 pt each (10 under
  UltraPoints, −1 under NegBoxes).
- **PowerGum**: 12s power mode — monsters flee, contact eats
  them for 200 pts, player invulnerable.
- **Shield/Ice**: alternate defenses; Ice freezes monsters
  (visual + AI halt) and makes them edible.
- **Stocked bonuses**: F1 Armaggedon (wipe all monsters;
  destroy hut if used on its square), F2 Shockwave (3-square
  radius kill, 50 pts each), F3 HighSpeed, F4 StopTime.
- **Maluses**: DeepFog, NightFall (darkness), LowSpeed,
  FreezeTime, Ceiling (can't eat), InvertKeys, MalusMap
  (hides minimap), NegBoxes, LoseBonus.
- **Huts**: monsters respawn at their hut after ~5s; Armaggedon
  on the hut square destroys it permanently.
- **Teleports**: whirlpool pairs, players only.
- **Win**: eat all GlowBoxes + PowerGum, then step on the
  winning post ("Here!" marker).
- **Lose**: 3 lives; monster contact (unprotected) costs one;
  countdown reaches zero.

## Invented

Maze layout, item spawn rates, base timer (300s), monster
count/AI weights, all visuals/audio.
