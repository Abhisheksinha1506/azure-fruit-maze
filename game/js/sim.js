'use strict';
// Azure Fruit Maze — sim core (GF_SIM.step, dt in seconds).
// Faithful to azure-fruit-maze.html + bonus.htm: grid-step movement,
// GlowBoxes, PowerGum/Grumblo eat-or-be-eaten, huts respawn,
// teleports (Grumblos can't use), winning post, stocked
// bonuses F1-F4, countdown timer, bonus/malus priorities.
const SIM = (() => {
  const LV = (typeof require !== 'undefined') ? require('./level.js') : window.LEVEL;
  const { MAZE, W, H } = LV;
  const IT = DATA.items;

  function walkable(x, y) { return x >= 0 && y >= 0 && x < W && y < H && MAZE[y][x] !== '#'; }

  function build(s, levelNum) {
    const grid = MAZE.map(r => r.split(''));
    const ents = { boxes: [], shmix: [], items: [], monsters: [], tele: {}, huts: [], post: null, start: null };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = grid[y][x];
      if (c === 'o') ents.boxes.push({ x, y, ultra: false });
      else if (c === 'O') ents.shmix.push({ x, y });
      else if (c === 'P') ents.start = { x, y };
      else if (c === 'W') ents.post = { x, y };
      else if (c === 'h') ents.huts.push({ x, y });
      else if (c === 's') ents.monsters.push(mkMonster(x, y, true));
      else if (c === '1' || c === '2') (ents.tele[c] = ents.tele[c] || []).push({ x, y });
      else if (c === 'i') ents.items.push({ x, y, name: pickItem() });
    }
    // ensure at least 2 monsters & a hut
    if (ents.monsters.length < 2) ents.monsters.push(mkMonster(ents.start.x + 3, ents.start.y, false));
    if (!ents.huts.length) ents.huts.push({ x: ents.start.x, y: ents.start.y });
    // scatter a few item pedestals on open floor
    for (let i = 0; i < 6; i++) {
      const c = randFloor(grid); if (c) ents.items.push({ x: c.x, y: c.y, name: pickItem() });
    }
    return { grid, ents, levelNum, timeLeft: DATA.baseTime, spawnT: 0, itemT: 8 };
  }

  function randFloor(grid) {
    for (let k = 0; k < 60; k++) {
      const x = (Math.random() * W) | 0, y = (Math.random() * H) | 0;
      if (grid[y][x] === '.') return { x, y };
    }
    return null;
  }
  function pickItem() {
    const bonus = ['PowerGum','Shield','UltraPoints','Ice','Luck','Life'];
    const malus = ['DeepFog','LowSpeed','FreezeTime','NegBoxes','InvertKeys','NightFall','Ceiling','MalusMap','LoseBonus'];
    const stock = ['Armaggedon','Shockwave','HighSpeed','StopTime'];
    const r = Math.random();
    if (r < 0.45) return bonus[(Math.random() * bonus.length) | 0];
    if (r < 0.75) return malus[(Math.random() * malus.length) | 0];
    return stock[(Math.random() * stock.length) | 0];
  }
  function mkMonster(x, y, spawn) {
    return { x, y, px: x, py: y, dir: { x: 0, y: 0 }, t: 0,
      alive: true, respawn: 0, frozen: 0, scared: 0, hut: null };
  }

  function create() {
    return { phase: 'title', score: 0, lives: 3, levelNum: 0,
      level: null, p: null, stock: [], effects: {}, minimap: false,
      msg: '', msgT: 0, deaths: 0, time: 0, won: false };
  }

  function start(s, levelNum) {
    s.levelNum = levelNum || 0;
    s.level = build(s, s.levelNum);
    const st = s.level.ents.start;
    s.p = { x: st.x, y: st.y, px: st.x, py: st.y, dir: { x: 0, y: 0 },
      want: { x: 0, y: 0 }, stepT: 0, alive: true, ceiling: false };
    // assign monsters to huts round-robin
    s.level.ents.monsters.forEach((m, i) => { m.hut = s.level.ents.huts[i % s.level.ents.huts.length]; });
    s.effects = {}; s.stock = []; s.msg = ''; s.msgT = 0; s.won = false;
    s.phase = 'play';
  }

  const DIRS = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
  function teleportExit(lv, x, y) {
    for (const gate of ['1', '2']) for (const g of (lv.ents.tele[gate] || []))
      if (g.x === x && g.y === y) {
        const other = gate === '1' ? '2' : '1';
        const exits = lv.ents.tele[other] || [];
        return exits.length ? exits[0] : null;
      }
    return null;
  }

  function eff(s, name) { return s.effects[name] && s.effects[name] > 0; }
  function tickEffects(s, dt) {
    for (const k of Object.keys(s.effects)) {
      s.effects[k] -= dt;
      if (s.effects[k] <= 0) { delete s.effects[k]; if (k === 'Stocked') s.stock = []; }
    }
  }

  function eatAt(s, x, y) {
    const lv = s.level, p = s.p;
    for (const b of lv.ents.boxes) if (!b.eaten && b.x === x && b.y === y) {
      b.eaten = true;
      const neg = eff(s, 'NegBoxes');
      const pts = eff(s, 'UltraPoints') ? 10 : 1;
      s.score += neg ? -pts : pts;
      return;
    }
    for (const b of lv.ents.shmix) if (!b.eaten && b.x === x && b.y === y) {
      b.eaten = true; s.score += DATA.items.PowerGum.pts;
      s.effects.PowerGum = IT.PowerGum.time;
      return;
    }
    for (const it of lv.ents.items) if (!it.got && it.x === x && it.y === y) {
      it.got = true; applyItem(s, it.name); return;
    }
    // winning post
    if (lv.ents.post && lv.ents.post.x === x && lv.ents.post.y === y && boxesLeft(lv) === 0) {
      s.phase = 'win';
    }
  }
  function boxesLeft(lv) {
    return lv.ents.boxes.filter(b => !b.eaten).length + lv.ents.shmix.filter(b => !b.eaten).length;
  }

  function applyItem(s, name) {
    const d = IT[name]; if (!d) return;
    s.score += d.pts;
    if (name === 'Luck') { applyItem(s, pickItem()); return; }
    if (name === 'Life') { s.lives++; return; }
    if (name === 'Ice') { for (const m of s.level.ents.monsters) if (m.alive) m.frozen = IT.Ice.time; }
    if (d.kind === 'stock') {
      // priority: active bonus replaced by new bonus; malus blocks
      if (hasMalus(s)) { s.msg = 'A malus is active — bonus waits'; s.msgT = 90; return; }
      if (s.stock.length < DATA.stockSlots) s.stock.push(name);
      else s.stock[(Math.random() * DATA.stockSlots) | 0] = name;
      s.msg = `${name} stocked`; s.msgT = 90;
      return;
    }
    if (d.kind === 'malus') {
      // malus replaces active bonus per manual priority rules
      s.effects[name] = d.time || 999;
      s.msg = `MALUS: ${name}`; s.msgT = 120;
      if (name === 'LoseBonus') s.stock = [];
      if (name === 'FreezeTime' || name === 'LowSpeed' || name === 'Ceiling') s.effects[name] = d.time;
      return;
    }
    // bonus: replaces active bonus (except PowerGum independent)
    if (name !== 'PowerGum') clearBonuses(s);
    s.effects[name] = d.time || 999;
    s.msg = `BONUS: ${name}`; s.msgT = 90;
  }
  function hasMalus(s) {
    return Object.keys(s.effects).some(k => IT[k] && IT[k].kind === 'malus');
  }
  function clearBonuses(s) {
    for (const k of Object.keys(s.effects)) if (IT[k] && IT[k].kind === 'bonus' && k !== 'PowerGum') delete s.effects[k];
  }

  function useStock(s, slot) {
    const name = s.stock[slot]; if (!name) return;
    const d = IT[name];
    s.stock.splice(slot, 1);
    if (name === 'Armaggedon') {
      // kills all Grumblos; on a hut square destroys it
      const px = s.p.x, py = s.p.y;
      for (const m of s.level.ents.monsters) if (m.alive) { m.alive = false; m.respawn = 0; }
      for (const h of s.level.ents.huts) if (h.x === px && h.y === py) { h.dead = true; for (const m of s.level.ents.monsters) if (m.hut === h) { m.alive = false; m.respawn = 0; } }
      s.score += 50; s.msg = 'ARMAGGEDON!'; s.msgT = 120;
    } else if (name === 'Shockwave') {
      // range: 1 square = 3 game units; use ~2.5 squares
      let kills = 0;
      for (const m of s.level.ents.monsters) if (m.alive && Math.max(Math.abs(m.x - s.p.x), Math.abs(m.y - s.p.y)) <= 3) { m.alive = false; m.respawn = 6; kills++; }
      s.score += kills * 50; s.msg = `SHOCKWAVE: ${kills} grumblos`;
    } else if (name === 'HighSpeed') {
      s.effects.HighSpeed = 8; s.msg = 'HIGH SPEED!';
    } else if (name === 'StopTime') {
      s.effects.StopTime = 8; s.msg = 'TIME STOPPED';
    }
    s.msgT = 120;
  }

  function step(s, input, dt) {
    s.time += dt;
    if (s.msgT > 0) s.msgT -= dt;
    if (s.phase !== 'play') return;
    const lv = s.level, p = s.p;
    tickEffects(s, dt);

    // countdown (StopTime halts it; manual: doesn't stop PowerGum timer)
    if (!eff(s, 'StopTime')) lv.timeLeft -= dt;
    if (lv.timeLeft <= 0) { s.phase = 'lose'; s.msg = 'TIME UP'; return; }

    // item spawn trickle
    lv.itemT -= dt;
    if (lv.itemT <= 0) { lv.itemT = 12; const c = randFloor(lv.grid); if (c) lv.ents.items.push({ x: c.x, y: c.y, name: pickItem(), got: false }); }

    // player movement: grid steps (FreezeTime/LowSpeed/Ceiling modify)
    const frozen = eff(s, 'FreezeTime'), low = eff(s, 'LowSpeed'), ceiling = eff(s, 'Ceiling');
    const speedMul = eff(s, 'HighSpeed') ? 0.45 : low ? 2.2 : 1;
    const stepDur = DATA.stepTime * speedMul;
    if (!frozen && !ceiling) {
      if (input.want && (input.want.x !== p.want.x || input.want.y !== p.want.y)) p.want = { ...input.want };
      p.stepT += dt;
      while (p.stepT >= stepDur && (p.want.x || p.want.y)) {
        p.stepT -= stepDur;
        const d = invertDir(p.want, s);
        const nx = p.x + d.x, ny = p.y + d.y;
        if (walkable(nx, ny)) {
          p.x = nx; p.y = ny; p.dir = d;
          const tp = teleportExit(lv, nx, ny);
          if (tp) { p.x = tp.x; p.y = tp.y; }
          eatAt(s, p.x, p.y);
        } else p.want = { x: 0, y: 0 };
      }
    }

    // auto-win check: all boxes eaten -> must reach post
    if (boxesLeft(lv) === 0 && !s.won) {
      if (lv.ents.post && p.x === lv.ents.post.x && p.y === lv.ents.post.y) s.phase = 'win';
      else if (s.msgT <= 0) { s.msg = DATA.texts.win; s.msgT = 9999; }
    }

    // monsters AI
    for (const m of lv.ents.monsters) {
      if (!m.alive) {
        if (m.respawn > 0) { m.respawn -= dt; if (m.respawn <= 0 && m.hut && !m.hut.dead) { m.x = m.hut.x; m.y = m.hut.y; m.alive = true; } }
        continue;
      }
      if (m.frozen > 0) { m.frozen -= dt; continue; }
      const scared = eff(s, 'PowerGum') || eff(s, 'Ice');
      m.t += dt * (scared ? 1.6 : 1);
      const mstep = 0.34 / (scared ? 1.6 : 1);
      if (m.t >= mstep) {
        m.t = 0;
        // choose dir: scared -> flee, else chase (no teleport use)
        const opts = DIRS.filter(d => walkable(m.x + d.x, m.y + d.y) && teleportExit(lv, m.x + d.x, m.y + d.y) === null);
        if (!opts.length) continue;
        let best = opts[0], bs = scared ? -1e9 : 1e9;
        for (const d of opts) {
          const nx = m.x + d.x, ny = m.y + d.y;
          // don't reverse unless needed
          if (d.x === -m.dir.x && d.y === -m.dir.y && opts.length > 1) continue;
          const dist = Math.abs(nx - p.x) + Math.abs(ny - p.y);
          const score = scared ? -dist : dist;
          if (scared ? score > bs : score < bs) { bs = score; best = d; }
        }
        m.dir = best; m.x += best.x; m.y += best.y;
      }
      // contact
      const same = m.x === p.x && m.y === p.y;
      if (same) {
        const shield = eff(s, 'Shield') || eff(s, 'PowerGum') || eff(s, 'Ice');
        if (!shield) {
          s.lives--; s.deaths++;
          if (s.lives <= 0) { s.phase = 'gameover'; return; }
          // respawn at start
          const st = lv.ents.start; p.x = st.x; p.y = st.y; p.want = { x: 0, y: 0 };
          s.msg = DATA.texts.dead; s.msgT = 120;
          // brief mercy: monsters reset dirs
          for (const mm of lv.ents.monsters) mm.dir = { x: 0, y: 0 };
        } else if (eff(s, 'PowerGum') || eff(s, 'Ice')) {
          // eat the monster: 200 pts (manual)
          m.alive = false; m.respawn = 5;
          s.score += DATA.grumbloPoints;
        }
      }
    }
  }
  function invertDir(want, s) {
    if (!eff(s, 'InvertKeys')) return want;
    return { x: -want.x, y: -want.y };
  }

  return { create, start, step, build, boxesLeft, useStock, teleportExit, pickItem };
})();
if (typeof module !== 'undefined') module.exports = SIM;
