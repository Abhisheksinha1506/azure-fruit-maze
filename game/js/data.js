'use strict';
// Azure Fruit Maze — data from the official manuals (azure-fruit-maze.html,
// bonus.htm) and release notes 0.6.4. French freeware by Clément
const DATA = {
  // Movement: grid steps; 1 square = 3 game units (manual).
  stepTime: 0.22,          // seconds per grid step
  baseTime: 300,           // countdown seconds per map (invented; original map-defined)
  points: { glowbox: 1, glowboxUltra: 10, grumblo: 200, life: 25 },
  // Bonus & malus table — verbatim parameters from bonus.htm
  items: {
    PowerGum:  { kind: 'bonus', time: 12,  desc: 'eat Grumblos, unvulnerable', pts: 50 },
    Life:      { kind: 'bonus', time: 0,   desc: 'new life', pts: 25 },
    Shield:    { kind: 'bonus', time: 10,  desc: "can't be eaten (can't eat them either)", pts: 25 },
    Armaggedon:{ kind: 'stock', time: 0,   desc: 'kills ALL Grumblos; on a hut destroys it', pts: 50 },
    Shockwave: { kind: 'stock', time: 0,   desc: 'kills Grumblos in range (3u/square)', pts: 50 },
    StopTime:  { kind: 'stock', time: 0,   desc: 'stops countdown (not PowerGum timer)', pts: -50 },
    HighSpeed: { kind: 'stock', time: 0,   desc: 'run very fast', pts: 50 },
    UltraPoints:{kind:'bonus', time: 10,   desc: 'Glowboxes give 10 pts', pts: 25 },
    Ice:       { kind: 'bonus', time: 8,   desc: 'freeze all Grumblos; eat them', pts: 25 },
    Luck:      { kind: 'bonus', time: 0,   desc: 'random good bonus', pts: 50 },
    NightFall:{ kind: 'malus', time: 20,  desc: 'lights off', pts: 0 },
    LoseBonus: { kind: 'malus', time: 0,   desc: 'lose all stocked bonus', pts: -150 },
    InvertKeys:{ kind: 'malus', time: 15,  desc: 'invert direction keys', pts: 0 },
    Ceiling:   { kind: 'malus', time: 12,  desc: 'propelled to ceiling, cannot eat', pts: 0 },
    DeepFog:   { kind: 'malus', time: 15,  desc: 'gray fog hides the map', pts: 0 },
    MalusMap:  { kind: 'malus', time: 25,  desc: 'hides minimap', pts: 0 },
    NegBoxes:  { kind: 'malus', time: 0,   desc: 'Glowboxes cost points', pts: 0 },
    FreezeTime:{ kind: 'malus', time: 6,   desc: "can't move (can look)", pts: 0 },
    LowSpeed:  { kind: 'malus', time: 10,  desc: 'walk very slowly', pts: 0 },
  },
  stockSlots: 4, // F1=Armaggedon F2=Shockwave F3=HighSpeed F4=StopTime (manual 6.1)
  grumbloPoints: 200,
  texts: {
    title: 'AZURE FRUIT MAZE',
    sub: 'a maze-chase-style labyrinth — eat GlowBoxes, dodge Grumblos',
    win: 'ALL GLOWBOXES EATEN — reach the winning post!',
    dead: 'A GRUMBLO ATE YOU',
  },
};
if (typeof module !== 'undefined') module.exports = DATA;
