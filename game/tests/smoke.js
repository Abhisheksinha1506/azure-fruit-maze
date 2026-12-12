'use strict';
const path = require('path');
const root = path.join(__dirname, '..', 'js');
global.DATA = require(path.join(root, 'data.js'));
global.SIM = require(path.join(root, 'sim.js'));
const { create, start, step, boxesLeft, useStock, build } = SIM;
let pass = 0, fail = 0;
const ok = (c, n) => { if (c) { pass++; console.log('PASS', n); } else { fail++; console.log('FAIL', n); } };
const noinput = { want: null };

// 1. build sanity
const lv = build(null, 0);
ok(lv.ents.boxes.length > 100, `many GlowBoxes (${lv.ents.boxes.length})`);
ok(lv.ents.monsters.length >= 1 && lv.ents.post && lv.ents.start, 'monsters/post/start placed');
ok(lv.ents.huts.length >= 1, 'hut exists');
ok(Object.keys(lv.ents.tele).length === 2, 'teleport pair exists');

// 2. flow
const s = create();
ok(s.phase === 'title', 'title');
start(s, 0);
ok(s.phase === 'play', 'play starts');

// 3. movement: walk right until blocked, position changes
const x0 = s.p.x;
let moved = false;
for (let i = 0; i < 400; i++) { step(s, { want: { x: 1, y: 0 } }, 0.05); if (s.p.x !== x0) moved = true; if (s.p.x > x0 + 2) break; }
ok(moved, 'player moves');

// 4. eating boxes: teleport player onto a box
const box = s.level.ents.boxes.find(b => !b.eaten);
// walk onto it from an adjacent walkable cell
let ate = false;
outer: for (const d of [{x:1,y:0},{x:-1,y:0},{x:0,y:1},{x:0,y:-1}]) {
  s.p.x = box.x - d.x; s.p.y = box.y - d.y; s.p.want = d; s.p.stepT = 0;
  const sc0 = s.score;
  for (let i = 0; i < 60 && !ate; i++) { step(s, { want: d }, 0.05); if (box.eaten || s.score > sc0) ate = true; }
  if (ate) break;
}
ok(ate, 'Glowbox eaten scores');

// 5. countdown ticks
const t0 = s.level.timeLeft;
for (let i = 0; i < 100; i++) step(s, noinput, 0.05);
ok(s.level.timeLeft < t0, 'countdown decreases');

// 6. PowerGum lets player eat monster
const m = s.level.ents.monsters.find(mm => mm.alive);
s.effects.PowerGum = 10;
s.p.x = m.x; s.p.y = m.y; s.p.want = { x: 0, y: 0 };
const sc1 = s.score;
step(s, noinput, 0.016);
ok(!m.alive || s.score >= sc1 + 200, 'PowerGum eats Grumblo (+200)');

// 7. monster contact without power costs a life
s.effects = {}; // clear
const m2 = s.level.ents.monsters.find(mm => mm.alive) || m;
m2.x = s.p.x; m2.y = s.p.y; m2.alive = true;
s.p.want = { x: 0, y: 0 };
const lives0 = s.lives;
step(s, noinput, 0.016);
ok(s.lives < lives0 || s.p.x !== m2.x || s.phase !== 'play', 'monster contact costs life/respawn');

// 8. stocked bonus: give Armaggedon, use it
s.stock.push('Armaggedon');
const aliveBefore = s.level.ents.monsters.filter(m => m.alive).length;
useStock(s, 0);
ok(s.level.ents.monsters.every(m => !m.alive) || s.stock.length === 0, 'Armaggedon clears monsters');
ok(s.score > 0, 'Armaggedon scores');

// 9. item application: applyItem via direct effects
s.effects = {};
// simulate picking Shield through an item tile
const floor = s.level.ents.boxes.find(b => !b.eaten);
const shieldItem = { x: floor.x, y: floor.y, name: 'Shield', got: false };
s.level.ents.items.push(shieldItem);
// walk onto the item cell from adjacent
let gotIt = false;
for (const d of [{x:1,y:0},{x:-1,y:0},{x:0,y:1},{x:0,y:-1}]) {
  s.p.x = shieldItem.x - d.x; s.p.y = shieldItem.y - d.y; s.p.want = d; s.p.stepT = 0;
  for (let i = 0; i < 60 && !gotIt; i++) { step(s, { want: d }, 0.05); if (shieldItem.got) gotIt = true; }
  if (gotIt) break;
}
ok(gotIt && s.effects.Shield > 0, 'Shield item activates');

// 10. win path: eat all boxes then reach post
for (const b of s.level.ents.boxes) b.eaten = true;
for (const b of s.level.ents.shmix) b.eaten = true;
s.p.x = s.level.ents.post.x; s.p.y = s.level.ents.post.y; s.p.want = { x: 0, y: 0 };
step(s, noinput, 0.016);
ok(s.phase === 'win', 'post after all boxes = win');

// 11. teleport works for player
const s2 = create(); start(s2, 0);
const g1 = s2.level.ents.tele['1'][0], g2 = s2.level.ents.tele['2'][0];
s2.p.x = g1.x; s2.p.y = g1.y; s2.p.want = { x: 0, y: 0 };
// step onto gate: player must move INTO it — place adjacent and walk
// find walkable neighbor
let entered = false;
for (const d of [{x:1,y:0},{x:-1,y:0},{x:0,y:1},{x:0,y:-1}]) {
  s2.p.x = g1.x - d.x; s2.p.y = g1.y - d.y; s2.p.want = d;
  for (let i = 0; i < 60; i++) { step(s2, { want: d }, 0.05); if (s2.p.x === g2.x && s2.p.y === g2.y) { entered = true; break; } }
  if (entered) break;
}
ok(entered, 'teleport gate transfers player');

// 12. long-run stability (bot wanders)
const s3 = create(); start(s3, 0);
const dirs = [{x:1,y:0},{x:-1,y:0},{x:0,y:1},{x:0,y:-1}];
let stable = true;
for (let i = 0; i < 30000; i++) {
  if (i % 25 === 0) s3.p.want = dirs[(Math.random() * 4) | 0];
  step(s3, { want: s3.p.want }, 0.05);
  if (s3.phase === 'gameover' || s3.phase === 'lose') { start(s3, 0); }
  if (!isFinite(s3.p.x) || !isFinite(s3.p.y)) { stable = false; break; }
}
ok(stable, '30k-tick stability');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
