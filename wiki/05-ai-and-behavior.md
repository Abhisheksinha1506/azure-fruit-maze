# AI & Behavior

## What survives

The manual only says Grumblos "want to eat you" and flee when PowerGum/Frozen is active.

## Grumblo AI (invented, -consistent)

- Grid-step movement (~0.34s/step), no reversing unless forced.
- **Normal**: greedy chase — pick the walkable neighbor
  minimizing Manhattan distance to the player.
- **Scared** (PowerGum or Ice active): flee — maximize distance.
- **Frozen** (Ice): timer halt, edible on contact.
- **No teleports**: teleport-exit cells excluded from options
  (manual: "Grumblos can't use teleports").
- **Hut respawn**: on death, timer then respawn at assigned
  hut unless hut destroyed.
- Contact resolution: same cell → eat player (unless protected)
  or get eaten (200 pts) when powered.

Verified headlessly: monsters chase, flee, get eaten, respawn,
and can't softlock the sim (30k-tick soak test).
