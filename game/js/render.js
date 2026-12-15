'use strict';
// Azure Fruit Maze — canvas renderer: sunny hedge maze on a lagoon island.
const RENDER = (() => {
  const { W, H } = (typeof require !== 'undefined') ? require('./level.js') : window.LEVEL;
  const CELL = 54, RISE = 18;        // cell size on the stage; height of a hedge
  const FONT = "'Arial Rounded MT Bold','Trebuchet MS',sans-serif";
  const INK = '#12313a';
  const KIND = { bonus: ['#5fe0ff', '#1478c8'], stock: ['#ffe07a', '#e08a1a'], malus: ['#e88aff', '#7a2aa8'] };
  const NAMES = { PowerGum: 'Power gum', Armaggedon: 'Armageddon', StopTime: 'Stop time', HighSpeed: 'High speed', UltraPoints: 'Ultra points', NightFall: 'Nightfall', LoseBonus: 'Lost bonuses', InvertKeys: 'Inverted keys', Ceiling: 'Stuck on ceiling', DeepFog: 'Deep fog', MalusMap: 'No map', NegBoxes: 'Negative boxes', FreezeTime: 'Frozen', LowSpeed: 'Low speed' };
  const nice = n => NAMES[n] || n;
  const cam = { x: 0, y: 0, on: null };
  const note = { text: '', t: 0 };
  let prev = null, shake = 0;

  // ---------- island ----------
  function hedge(g, x, y, below, seed) {
    if (!below) { // front face is visible only above open floor
      g.fillStyle = FX.fade(g, 0, y + CELL - RISE, 0, y + CELL, ['#1c7a52', '#0c4a3c']); g.fillRect(x, y + CELL - RISE, CELL + 0.5, RISE);
      for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? 'rgba(120,230,140,.35)' : 'rgba(0,40,40,.3)'; FX.disc(g, x + FX.rnd(seed + i) * CELL, y + CELL - RISE + 4 + FX.rnd(seed + i * 3) * 12, 5, 3); g.fill(); }
      g.fillStyle = 'rgba(0,50,60,.28)'; g.fillRect(x, y + CELL, CELL + 0.5, 9);
    }
    const top = y - RISE; g.fillStyle = '#2a9a58'; g.fillRect(x - 0.5, top - 0.5, CELL + 1, CELL + 1);
    for (let i = 0; i < 16; i++) { const q = FX.rnd(seed + i * 1.7); g.fillStyle = ['#36b062', '#23894e', '#4cc46c', '#1d7c4a'][i % 4]; g.save(); g.translate(x + FX.rnd(seed + i) * CELL, top + FX.rnd(seed + i * 2.3) * CELL); g.rotate(q * 6); FX.disc(g, 0, 0, 8 + q * 4, 4.6); g.fill(); g.restore(); }
    if (seed * 7 % 1 > 0.66) fruit(g, x + 14 + FX.rnd(seed) * 26, top + 16 + FX.rnd(seed + 5) * 20, 0.62);
    else if (seed * 5 % 1 > 0.72) { const c = seed * 3 % 1 > 0.5 ? '#ff7aa0' : '#fff0a0'; for (let i = 0; i < 5; i++) { FX.disc(g, x + 27 + Math.cos(i * 1.257) * 5, top + 27 + Math.sin(i * 1.257) * 5, 4); g.fillStyle = c; g.fill(); } FX.disc(g, x + 27, top + 27, 3); g.fillStyle = '#ffb02a'; g.fill(); }
  }
  function fruit(g, x, y, s) {
    g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.moveTo(0, -15); g.bezierCurveTo(17, -15, 18, 8, 5, 15); g.bezierCurveTo(-8, 19, -18, 6, -13, -5); g.bezierCurveTo(-10, -12, -6, -15, 0, -15);
    FX.ink(g, FX.fade(g, -12, -12, 10, 14, ['#8ff0ff', '#2a9af0', '#2450c0']), 2, INK); g.fillStyle = 'rgba(255,255,255,.7)'; g.save(); g.translate(-5, -6); g.rotate(0.6); FX.disc(g, 0, 0, 2.6, 5); g.fill(); g.restore();
    g.beginPath(); g.moveTo(0, -14); g.quadraticCurveTo(10, -26, 20, -19); g.quadraticCurveTo(12, -11, 0, -14); FX.ink(g, '#6ad85a', 1.8, INK); g.restore();
  }

  function island(grid) {
    const pad = 3;
    return FX.layer('island', (W + pad * 2) * CELL, (H + pad * 2) * CELL, (g, w, h) => {
      g.fillStyle = '#2ab8c8'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(255,255,255,${0.12 + FX.rnd(i) * 0.16})`; g.lineWidth = 3; const x = FX.rnd(i + 3) * w, y = FX.rnd(i + 9) * h; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 14, y - 7, x + 28, y); g.stroke(); }
      const o = pad * CELL; g.fillStyle = 'rgba(255,255,255,.5)'; FX.box(g, o - 52, o - 70, W * CELL + 104, H * CELL + 130, 70); g.fill(); g.fillStyle = '#f4dda0'; FX.box(g, o - 40, o - 58, W * CELL + 80, H * CELL + 106, 60); g.fill();
      g.translate(o, o);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (grid[y][x] !== '#') {
        const q = FX.rnd(x * 5 + y * 11), X = x * CELL, Y = y * CELL; g.fillStyle = (x + y) % 2 ? '#f2e2b4' : '#e8d4a0'; g.fillRect(X, Y, CELL + 0.5, CELL + 0.5);
        g.strokeStyle = 'rgba(150,110,50,.2)'; g.lineWidth = 2; FX.box(g, X + 3, Y + 3, CELL - 6, CELL - 6, 8); g.stroke(); g.fillStyle = 'rgba(150,110,50,.16)'; FX.disc(g, X + 10 + q * 30, Y + 12 + q * 26, 3 + q * 3, 2); g.fill();
      }
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (grid[y][x] === '#') hedge(g, x * CELL, y * CELL, y + 1 < H && grid[y + 1][x] === '#', FX.rnd(x * 13 + y * 37));
    }, Math.min(FX.view.k, 1.7));
  }

  // ---------- objects; each is centred on the origin ----------
  function glowBox(ctx, t, ultra) {
    FX.glow(ctx, 0, 0, 24, ultra ? '#ffc040' : '#38c8ff', 0.75 + Math.sin(t * 4) * 0.2); const a = ultra ? ['#fff6c0', '#ffc22e', '#d8801a'] : ['#e0fbff', '#4cc8ff', '#1c78d8'];
    FX.poly(ctx, [0, -10, 9, -5, 9, 5, 0, 10, -9, 5, -9, -5]); FX.ink(ctx, a[1], 1.6, INK); FX.poly(ctx, [0, -10, 9, -5, 0, 0, -9, -5]); ctx.fillStyle = a[0]; ctx.fill(); FX.poly(ctx, [0, 0, 9, -5, 9, 5, 0, 10]); ctx.fillStyle = a[2]; ctx.fill();
  }
  function gum(ctx, t) { FX.glow(ctx, 0, 0, 40, '#ff5ab0', 0.6); for (const d of [-1, 1]) { FX.poly(ctx, [d * 12, 0, d * 22, -8, d * 21, 8]); FX.ink(ctx, '#ffd0ea', 1.6, INK); } FX.disc(ctx, 0, 0, 14); FX.ink(ctx, '#ff5aa8', 2, INK); ctx.save(); ctx.clip(); ctx.rotate(t * 1.5); ctx.strokeStyle = '#ffe0f0'; ctx.lineWidth = 4; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(8, 8, 2, 18); ctx.stroke(); ctx.rotate(Math.PI / 2); } ctx.restore(); }

  function glyph(ctx, n) {
    ctx.fillStyle = ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.6; const line = (...a) => { FX.poly(ctx, a, false); ctx.stroke(); }, fill = (...a) => { FX.poly(ctx, a); ctx.fill(); };
    if (n === 'Life') { ctx.beginPath(); ctx.moveTo(0, 8); ctx.bezierCurveTo(-14, -2, -7, -11, 0, -4); ctx.bezierCurveTo(7, -11, 14, -2, 0, 8); ctx.fill(); }
    else if (n === 'Shield') fill(0, -9, 8, -6, 7, 3, 0, 9, -7, 3, -8, -6);
    else if (n === 'Ice') for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; line(Math.cos(a) * -9, Math.sin(a) * -9, Math.cos(a) * 9, Math.sin(a) * 9); }
    else if (n === 'HighSpeed') fill(2, -10, -6, 2, -1, 2, -2, 10, 6, -3, 1, -3);
    else if (n === 'UltraPoints') { const p = []; for (let i = 0; i < 10; i++) p.push(Math.sin(i * Math.PI / 5) * (i % 2 ? 4 : 10), -Math.cos(i * Math.PI / 5) * (i % 2 ? 4 : 10)); fill(...p); }
    else if (n === 'StopTime') { FX.disc(ctx, 0, 0, 8); ctx.stroke(); line(0, -5, 0, 0, 4, 2); }
    else if (n === 'Shockwave') { FX.disc(ctx, 0, 0, 3); ctx.fill(); for (const r of [6.5, 10]) { FX.disc(ctx, 0, 0, r); ctx.lineWidth = 2; ctx.stroke(); } }
    else if (n === 'Armaggedon') { FX.disc(ctx, -1, 2, 7); ctx.fill(); line(4, -4, 8, -9); }
    else if (n === 'NightFall') { ctx.beginPath(); ctx.arc(0, 0, 9, 0.6, 5.2); ctx.quadraticCurveTo(-3, 0, 7.4, 5); ctx.fill(); }
    else if (n === 'DeepFog') for (const [y, x] of [[-5, 6], [0, 9], [5, 6]]) line(-x, y, x, y);
    else if (n === 'LowSpeed') { line(-6, -8, 0, -2, 6, -8); line(-6, 1, 0, 7, 6, 1); }
    else if (n === 'FreezeTime') { ctx.fillRect(-7, -8, 5, 16); ctx.fillRect(2, -8, 5, 16); }
    else if (n === 'InvertKeys') { fill(-9, -4, -2, -9, -2, 1); fill(9, 4, 2, -1, 2, 9); }
    else if (n === 'Ceiling') { fill(0, -9, 8, 0, -8, 0); ctx.fillRect(-2.5, 0, 5, 9); }
    else if (n === 'NegBoxes') ctx.fillRect(-8, -2.5, 16, 5);
    else if (n === 'LoseBonus') { line(-7, -7, 7, 7); line(7, -7, -7, 7); }
    else if (n === 'MalusMap') { FX.box(ctx, -8, -7, 16, 14, 2); ctx.stroke(); line(-9, 9, 9, -9); }
    else FX.text(ctx, '?', 0, 1, { size: 20, font: FONT });
  }
  function badge(ctx, n, r) {
    const d = DATA.items[n]; if (!d) return; const c = KIND[d.kind]; ctx.save(); ctx.scale(r / 15, r / 15);
    if (d.kind === 'malus') { const p = []; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; p.push(Math.cos(a) * (i % 2 ? 14 : 18), Math.sin(a) * (i % 2 ? 14 : 18)); } FX.poly(ctx, p); } else if (d.kind === 'stock') FX.box(ctx, -15, -15, 30, 30, 7); else FX.disc(ctx, 0, 0, 16);
    FX.ink(ctx, FX.fade(ctx, 0, -15, 0, 15, c), 2.2, INK); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.6; ctx.stroke(); glyph(ctx, n); ctx.restore();
  }
  function whirl(ctx, t) { FX.disc(ctx, 0, 0, 23, 20); FX.ink(ctx, '#0c4a7a', 3, '#d8f8ff'); ctx.lineWidth = 3.4; for (let i = 0; i < 3; i++) { ctx.strokeStyle = ['#6ae8ff', '#b8f8ff', '#38a8e8'][i]; ctx.beginPath(); for (let k = 0; k < 14; k++) { const a = t * -4 + i * 2.1 + k * 0.32, r = 2 + k * 1.35; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.86); } ctx.stroke(); } FX.glow(ctx, 0, 0, 40, '#38d8ff', 0.5); }
  function hut(ctx) { FX.shadow(ctx, 0, 20, 25, 8); FX.box(ctx, -18, -8, 36, 28, 5); FX.ink(ctx, '#a86a3a', 2.2, INK); ctx.beginPath(); ctx.moveTo(-9, 20); ctx.lineTo(-9, 6); ctx.arc(0, 6, 9, Math.PI, 0); ctx.lineTo(9, 20); ctx.closePath(); ctx.fillStyle = '#2c1420'; ctx.fill(); for (const d of [-3.4, 3.4]) { FX.disc(ctx, d, 8, 2); ctx.fillStyle = '#ffd040'; ctx.fill(); } ctx.beginPath(); ctx.moveTo(-26, -5); ctx.quadraticCurveTo(-6, -16, 0, -32); ctx.quadraticCurveTo(6, -16, 26, -5); ctx.quadraticCurveTo(0, 3, -26, -5); FX.ink(ctx, '#e8b84a', 2.2, INK); ctx.strokeStyle = 'rgba(130,80,20,.5)'; ctx.lineWidth = 1.6; for (const d of [-12, -4, 4, 12]) { ctx.beginPath(); ctx.moveTo(d * 0.2, -22); ctx.lineTo(d * 1.5, -4); ctx.stroke(); } }
  function post(ctx, t, open) {
    if (open) FX.glow(ctx, 0, -10, 70 + Math.sin(t * 5) * 6, '#ffe060', 0.8); FX.shadow(ctx, 0, 20, 16, 6); FX.box(ctx, -3.5, -38, 7, 58, 3); FX.ink(ctx, '#c88a4a', 2, INK); const w = Math.sin(t * 4) * 3;
    ctx.beginPath(); ctx.moveTo(3, -38); ctx.quadraticCurveTo(16, -44 + w, 30, -36); ctx.lineTo(30, -16); ctx.quadraticCurveTo(16, -24 + w, 3, -17); ctx.closePath(); FX.ink(ctx, open ? '#ffcc2e' : '#9ab4b8', 2, INK); ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 8; i++) ctx.fillRect(3 + (i % 4) * 7, -42 + (i % 2) * 7 + (i > 3 ? 14 : 0), 7, 7); ctx.restore();
  }

  /** Grumblo: a grumpy fur ball. `mood`: 0 hunting, 1 afraid, 2 frozen. */
  function grumblo(ctx, t, dir, mood) {
    const hop = mood === 2 ? 0 : Math.abs(Math.sin(t * 7)) * 5, c = mood === 2 ? ['#d8f6ff', '#6ab4e0'] : mood === 1 ? ['#a8f0c0', '#3aa878'] : ['#ff7a5a', '#b81c48']; FX.shadow(ctx, 0, 18, 17 - hop * 0.6, 6);
    ctx.save(); ctx.translate(mood === 1 ? Math.sin(t * 40) : 0, -hop); for (const d of [-1, 1]) { FX.disc(ctx, d * 8, 17, 6, 4); FX.ink(ctx, c[1], 1.8, INK); ctx.beginPath(); ctx.moveTo(d * 8, -13); ctx.quadraticCurveTo(d * 18, -16, d * 16, -27); ctx.quadraticCurveTo(d * 9, -20, d * 3, -17); ctx.closePath(); FX.ink(ctx, '#fff0c8', 1.8, INK); }
    ctx.beginPath(); for (let i = 0; i <= 26; i++) { const a = i / 26 * FX.TAU, r = i % 2 ? 17 : 21; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.92); } ctx.closePath(); FX.ink(ctx, FX.fade(ctx, 0, -18, 0, 18, c), 2, INK);
    const lx = dir.x * 3, ly = dir.y * 2; for (const d of [-1, 1]) { FX.disc(ctx, d * 6.5 + lx, -3 + ly, 5.6, mood === 1 ? 7 : 5.6); FX.ink(ctx, '#fff', 1.4, INK); FX.disc(ctx, d * 6.5 + lx * 1.7, -2 + ly * 1.7, 2.4); ctx.fillStyle = INK; ctx.fill(); if (!mood) { ctx.strokeStyle = INK; ctx.lineWidth = 3.6; ctx.beginPath(); ctx.moveTo(d * 13 + lx, -12 + ly); ctx.lineTo(d * 2 + lx, -6 + ly); ctx.stroke(); } }
    ctx.beginPath(); if (mood) { FX.disc(ctx, lx, 9 + ly, 3, 4); ctx.fillStyle = INK; ctx.fill(); } else { ctx.moveTo(-8 + lx, 10 + ly); ctx.quadraticCurveTo(lx, 4 + ly, 8 + lx, 10 + ly); ctx.quadraticCurveTo(lx, 13 + ly, -8 + lx, 10 + ly); FX.ink(ctx, '#4a0c20', 1.4, INK); ctx.fillStyle = '#fff'; for (const d of [-4, 3]) { FX.poly(ctx, [d + lx - 2, 8 + ly, d + lx + 2, 8 + ly, d + lx, 12.5 + ly]); ctx.fill(); } }
    if (mood === 2) { FX.box(ctx, -22, -24, 44, 46, 8); ctx.fillStyle = 'rgba(180,235,255,.45)'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); } ctx.restore();
  }
  /** The hero: a small blue mango with legs. */
  function hero(ctx, t, dir, walking) {
    const s = walking ? Math.sin(t * 18) : 0, hop = Math.abs(s) * 3, side = dir.x || 0, back = dir.y < 0 && !dir.x; FX.shadow(ctx, 0, 19, 14, 5); ctx.save(); ctx.translate(0, -hop);
    for (const d of [-1, 1]) { ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(d * 6, 9); ctx.lineTo(d * 6 + s * d * 2, 17 + hop); ctx.stroke(); FX.disc(ctx, d * 6 + s * d * 2 + side * 2, 17.5 + hop - Math.max(0, s * d) * 5, 5.4, 3.6); FX.ink(ctx, '#ff8a3a', 1.6, INK); }
    ctx.save(); ctx.rotate(side * 0.12 + s * 0.05); ctx.beginPath(); ctx.moveTo(1, -20); ctx.bezierCurveTo(20, -20, 21, 6, 7, 13); ctx.bezierCurveTo(-8, 18, -20, 6, -16, -7); ctx.bezierCurveTo(-13, -16, -7, -20, 1, -20); FX.ink(ctx, FX.fade(ctx, -14, -16, 12, 14, ['#a8f4ff', '#34a4f4', '#2a50c8']), 2.2, INK);
    ctx.beginPath(); ctx.moveTo(1, -19); ctx.quadraticCurveTo(10, -34 + s * 2, 23, -27); ctx.quadraticCurveTo(15, -16, 1, -19); FX.ink(ctx, '#74e05a', 2, INK); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(1, -19); ctx.lineTo(-2, -25); ctx.stroke();
    if (!back) { const lx = side * 5; for (const d of [-1, 1]) { FX.disc(ctx, d * 5.6 + lx, -5, 4.6, 5.8); FX.ink(ctx, '#fff', 1.4, INK); FX.disc(ctx, d * 5.6 + lx * 1.3, -4 + dir.y, 2.3, 3); ctx.fillStyle = INK; ctx.fill(); FX.disc(ctx, d * 5.6 + lx * 1.3 - 0.8, -5.4 + dir.y, 0.9); ctx.fillStyle = '#fff'; ctx.fill(); } ctx.beginPath(); ctx.moveTo(-4 + lx, 4); ctx.quadraticCurveTo(lx, 11, 4 + lx, 4); ctx.closePath(); FX.ink(ctx, '#c02848', 1.4, INK); } else { ctx.fillStyle = 'rgba(255,255,255,.35)'; FX.disc(ctx, -7, -6, 3, 6); ctx.fill(); }
    ctx.restore(); ctx.restore();
  }

  // ---------- play view ----------
  function react(s) {
    const lv = s.level, e = lv.ents;
    if (!prev || prev.lv !== lv) { prev = { lv, ate: new Set(), dead: new Set(), lives: s.lives, x: s.p.x, y: s.p.y }; cam.on = null; FX.clear(); shake = 0; note.t = 0; }
    const px = s.p.x * CELL + CELL / 2, py = s.p.y * CELL + CELL / 2;
    for (const b of [...e.boxes, ...e.shmix]) if (b.eaten && !prev.ate.has(b)) { prev.ate.add(b); FX.burst(7, 120, { kind: 'spark', x: b.x * CELL + 27, y: b.y * CELL + 27, life: 0.4, size: 3, color: '#8af0ff' }); }
    for (const b of e.items) if (b.got && !prev.ate.has(b)) { prev.ate.add(b); const c = KIND[(DATA.items[b.name] || { kind: 'bonus' }).kind][0]; FX.burst(14, 160, { kind: 'spark', x: px, y: py, life: 0.5, size: 4, color: c }); FX.emit({ kind: 'ring', x: px, y: py, life: 0.4, size: 12, grow: 120, color: c }); }
    for (const m of e.monsters) { if (!m.alive && !prev.dead.has(m)) { prev.dead.add(m); FX.burst(14, 170, { kind: 'chunk', x: m.x * CELL + 27, y: m.y * CELL + 27, life: 0.6, size: 4, color: '#ff6a5a', g: 300 }); FX.burst(6, 50, { kind: 'smoke', x: m.x * CELL + 27, y: m.y * CELL + 27, life: 0.5, size: 10, grow: 24, color: '#fff' }); } else if (m.alive) prev.dead.delete(m); }
    if (s.lives < prev.lives) { shake = 12; FX.burst(18, 200, { kind: 'chunk', x: prev.x * CELL + 27, y: prev.y * CELL + 27, life: 0.7, size: 4, color: '#3aa8f4', g: 300 }); }
    prev.lives = s.lives; prev.x = s.p.x; prev.y = s.p.y;
  }

  function veil(ctx, v, x, y, color, radius) { // hides all but a circle around the hero
    const g = ctx.createRadialGradient(x, y, radius * 0.45, x, y, radius); g.addColorStop(0, color.replace('A', '0')); g.addColorStop(1, color.replace('A', '.93')); ctx.fillStyle = g; ctx.fillRect(v.x, v.y, v.w, v.h);
  }

  function world(ctx, v, s, vw, vh) {
    react(s); const lv = s.level, e = lv.ents, p = s.p, m = FX.follow(p, 16, 2.5), hx = m.x * CELL + CELL / 2, hy = m.y * CELL + CELL / 2;
    if (cam.on !== lv) { cam.on = lv; cam.x = hx; cam.y = hy; } cam.x += (hx - cam.x) * FX.ease(6); cam.y += (hy - cam.y) * FX.ease(6); shake = Math.max(0, shake - v.dt * 30);
    const q = v.calm ? 0 : shake, hud = 26; ctx.save(); ctx.translate(vw / 2 - cam.x + (Math.random() - 0.5) * q, vh / 2 + hud - cam.y + (Math.random() - 0.5) * q);
    ctx.fillStyle = '#2ab8c8'; ctx.fillRect(cam.x - v.w, cam.y - v.h, v.w * 2, v.h * 2); ctx.drawImage(island(lv.grid), -3 * CELL, -3 * CELL, (W + 6) * CELL, (H + 6) * CELL);
    const on = o => Math.abs(o.x * CELL - cam.x) < v.w / 2 + 70 && Math.abs(o.y * CELL - cam.y) < v.h / 2 + 100, put = (o, dy, f) => { ctx.save(); ctx.translate(o.x * CELL + CELL / 2, o.y * CELL + CELL / 2 + dy); f(); ctx.restore(); };
    for (const id of ['1', '2']) for (const g of e.tele[id] || []) if (on(g)) put(g, 0, () => whirl(ctx, v.t));
    for (const b of e.boxes) if (!b.eaten && on(b)) put(b, Math.sin(v.t * 3 + b.x + b.y) * 2, () => glowBox(ctx, v.t + b.x, s.effects.UltraPoints));
    for (const b of e.shmix) if (!b.eaten && on(b)) put(b, Math.sin(v.t * 3) * 3, () => gum(ctx, v.t));
    for (const b of e.items) if (!b.got && on(b)) put(b, Math.sin(v.t * 2.6 + b.x) * 3 - 3, () => { FX.shadow(ctx, 0, 21, 12, 4, 0.25); FX.glow(ctx, 0, 0, 34, KIND[(DATA.items[b.name] || { kind: 'bonus' }).kind][0], 0.5); badge(ctx, b.name, 14); });
    const cast = e.huts.filter(h => !h.dead && on(h)).map(h => ({ y: h.y, f: () => put(h, 0, () => hut(ctx)) })); if (e.post) cast.push({ y: e.post.y, f: () => put(e.post, 0, () => post(ctx, v.t, SIM.boxesLeft(lv) === 0)) });
    for (const o of e.monsters) if (o.alive) { const f = FX.follow(o, 10, 2.5); if (on(f)) cast.push({ y: f.y, f: () => put(f, -2, () => grumblo(ctx, v.t + o.hut.x, o.dir, o.frozen > 0 ? 2 : s.effects.PowerGum || s.effects.Ice ? 1 : 0)) }); }
    cast.push({ y: m.y + 0.01, f: () => put(m, s.effects.Ceiling ? -26 : -2, () => {
      const moving = Math.hypot(m.x - p.x, m.y - p.y) > 0.04; if (s.effects.PowerGum) FX.glow(ctx, 0, 0, 56, '#ff5ab0', 0.7 + Math.sin(v.t * 9) * 0.2); hero(ctx, v.t, p.dir, moving);
      if (s.effects.Shield) { FX.disc(ctx, 0, -2, 28); ctx.fillStyle = 'rgba(140,235,255,.28)'; ctx.fill(); ctx.strokeStyle = '#e8fcff'; ctx.lineWidth = 3; ctx.stroke(); } if (s.effects.FreezeTime) { FX.box(ctx, -22, -28, 44, 52, 8); ctx.fillStyle = 'rgba(190,240,255,.5)'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
      if (s.effects.HighSpeed && moving && !v.calm) FX.emit({ kind: 'smoke', x: hx, y: hy, vx: 0, vy: 0, life: 0.3, size: 12, color: '#fff', alpha: 0.4 });
    }) });
    cast.sort((a, b) => a.y - b.y).forEach(c => c.f()); FX.particles(ctx); ctx.restore();
    const sx = vw / 2 - cam.x + hx, sy = vh / 2 + hud - cam.y + hy; if (s.effects.NightFall) veil(ctx, v, sx, sy, 'rgba(8,10,40,A)', 210); if (s.effects.DeepFog) veil(ctx, v, sx, sy, 'rgba(214,228,232,A)', 230);
    FX.vignette(ctx, 0.35, '#043040');
  }

  // ---------- screens ----------
  const say = (ctx, str, x, y, o) => FX.text(ctx, str, x, y, Object.assign({ font: FONT, line: 'rgba(8,44,58,.9)', width: 5 }, o));
  function hud(ctx, v, s, vw, vh) {
    const L = v.x + 18, R = v.x + v.w - 18, T = v.y + 14, B = v.y + v.h - 18; FX.box(ctx, L - 4, T - 4, 232, 46, 23); FX.ink(ctx, 'rgba(8,60,78,.82)', 2.4, 'rgba(255,255,255,.65)');
    fruit(ctx, L + 22, T + 20, 0.85); say(ctx, '× ' + s.lives, L + 44, T + 20, { size: 22, align: 'left' }); say(ctx, String(s.score), L + 214, T + 20, { size: 24, align: 'right', color: '#ffe27a' });
    const tl = Math.max(0, Math.ceil(s.level.timeLeft)); say(ctx, `${Math.floor(tl / 60)}:${String(tl % 60).padStart(2, '0')}`, vw / 2, T + 20, { size: 34, color: tl < 30 ? '#ff8a7a' : '#fff', width: 7 }); const left = SIM.boxesLeft(s.level); say(ctx, left ? left + ' boxes left' : 'Run to the flag!', vw / 2, T + 50, { size: 16, color: left ? '#d8fbff' : '#ffe27a' });
    for (let i = 0; i < DATA.stockSlots; i++) { const x = R - (DATA.stockSlots - i) * 50 + 6, n = s.stock[i]; FX.box(ctx, x, T - 4, 44, 46, 10); FX.ink(ctx, 'rgba(8,60,78,.82)', 2.4, n ? '#ffe07a' : 'rgba(255,255,255,.4)'); if (n) { ctx.save(); ctx.translate(x + 22, T + 14); badge(ctx, n, 13); ctx.restore(); } say(ctx, 'F' + (i + 1), x + 22, T + 34, { size: 11, width: 3 }); }
    let y = B - 8; for (const k of Object.keys(s.effects)) { const d = DATA.items[k]; if (!d || s.effects[k] > 900) continue; const c = KIND[d.kind]; ctx.save(); ctx.translate(L + 14, y - 6); badge(ctx, k, 12); ctx.restore(); say(ctx, nice(k), L + 36, y - 11, { size: 13, align: 'left', width: 3 }); FX.bar(ctx, L + 36, y - 2, 110, 8, s.effects[k] / (d.time || 8), c); y -= 36; }
    if (s.msg !== note.text) { note.text = s.msg; note.t = 2.6; } note.t -= v.dt; // logic keeps messages far longer than is readable
    if (note.t > 0 && s.msg) { const str = s.msg.replace(/^(BONUS|MALUS): (\w+)$/, (_, a, b) => (a === 'BONUS' ? '' : 'Oh no: ') + nice(b) + '!').replace(/^(\w+) stocked$/, (_, b) => nice(b) + ' stocked').replace('ALL GLOWBOXES EATEN — reach the winning post!', 'All boxes eaten. Run to the flag!').replace('A GRUMBLO ATE YOU', 'A Grumblo got you!'); ctx.globalAlpha = FX.clamp(note.t * 2, 0, 1); say(ctx, str, vw / 2, vh * 0.27, { size: 30, color: '#ffe27a', width: 8, fit: 700 }); ctx.globalAlpha = 1; }
    if (s.minimap && !s.effects.MalusMap) minimap(ctx, s, R, B);
  }
  function minimap(ctx, s, R, B) {
    const k = 6, x0 = R - W * k, y0 = B - H * k - 12, lv = s.level; FX.box(ctx, x0 - 8, y0 - 8, W * k + 16, H * k + 16, 10); FX.ink(ctx, 'rgba(8,60,78,.88)', 2.4, 'rgba(255,255,255,.6)'); ctx.fillStyle = '#3ab86a'; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (lv.grid[y][x] === '#') ctx.fillRect(x0 + x * k, y0 + y * k, k, k);
    const dot = (o, c, r) => { FX.disc(ctx, x0 + (o.x + 0.5) * k, y0 + (o.y + 0.5) * k, r); ctx.fillStyle = c; ctx.fill(); }; for (const b of lv.ents.shmix) if (!b.eaten) dot(b, '#ff7ac0', 3); if (lv.ents.post) dot(lv.ents.post, '#ffe060', 3.6); for (const m of lv.ents.monsters) if (m.alive) dot(m, '#ff5a4a', 3.6); dot(s.p, '#fff', 4.2);
  }

  function title(ctx, v, vw, vh) {
    const t = v.t, hz = vh * 0.5; ctx.drawImage(FX.layer('sky', v.w, v.h, (g, w, h) => {
      const top = -v.y, y0 = top + hz; g.fillStyle = FX.fade(g, 0, 0, 0, y0, ['#2a9ae8', '#8ae4f8', '#fff4d0']); g.fillRect(0, 0, w, y0); FX.glow(g, w * 0.78, y0 * 0.42, 220, '#fff0b0', 0.9); FX.disc(g, w * 0.78, y0 * 0.42, 46); g.fillStyle = '#fff8d8'; g.fill();
      for (let i = 0; i < 5; i++) { const x = FX.rnd(i + 2) * w, y = 60 + FX.rnd(i + 7) * y0 * 0.5; g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); for (const [a, b, r] of [[-40, 0, 20], [-14, -12, 28], [18, -8, 25], [44, 0, 18]]) { g.moveTo(x + a + r, y + b); g.arc(x + a, y + b, r, 0, FX.TAU); } g.fill(); }
      g.fillStyle = FX.fade(g, 0, y0, 0, h, ['#4ad8d8', '#1a90b8']); g.fillRect(0, y0, w, h); for (const [x, k, c] of [[0.08, 1.2, '#3a9a8a'], [0.9, 1, '#4aa88a']]) { g.fillStyle = c; g.beginPath(); g.moveTo(w * x - 190 * k, y0 + 2); g.quadraticCurveTo(w * x - 60, y0 - 120 * k, w * x + 20, y0 - 60 * k); g.quadraticCurveTo(w * x + 110, y0 - 80 * k, w * x + 210 * k, y0 + 2); g.fill(); }
      g.fillStyle = '#fff'; FX.disc(g, w / 2, top + vh + 40, w * 0.6, 172); g.fill(); g.fillStyle = '#f6e0a4'; FX.disc(g, w / 2, top + vh + 50, w * 0.58, 168); g.fill(); g.translate(-v.x, top);
      for (let i = -1; i < 22; i++) for (let r = 0; r < 2; r++) { const x = -260 + i * 64 + r * 30, y = 440 + r * 22 + Math.abs(x - 450) * 0.06; if (Math.abs(x + 30 - 450) < 220) continue; g.save(); g.translate(x, y); g.scale(1.2, 1.2); hedge(g, 0, 0, false, FX.rnd(i + r * 40)); g.restore(); }
    }), v.x, v.y, v.w, v.h);
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 3; for (let i = 0; i < 18; i++) { const x = v.x + FX.rnd(i) * v.w + Math.sin(t + i) * 12, y = hz + 12 + FX.rnd(i + 30) * 80; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 24, y); ctx.stroke(); }
    const at = (x, y, k, f) => { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); f(); ctx.restore(); }; at(200, 470, 2.4, () => grumblo(ctx, t * 0.5, { x: 1, y: 0 }, 0)); at(716, 474, 2.4, () => grumblo(ctx, t * 0.5 + 1, { x: -1, y: 0 }, 0)); [330, 570].forEach((x, i) => at(x, 486 + Math.sin(t * 2 + i) * 6, 2, () => glowBox(ctx, t + i))); at(vw / 2, 440, 4, () => hero(ctx, v.calm ? 0 : t * 0.35, { x: Math.sin(t * 0.8) > 0 ? 0.6 : -0.6, y: 0 }, true));
    ctx.save(); ctx.translate(vw / 2, 128); ctx.rotate(-0.025); say(ctx, 'AZURE', 0, -46, { size: 92, color: FX.fade(ctx, 0, -88, 0, -6, ['#e8fdff', '#38b4f8', '#2458d0']), line: '#0c3a6a', width: 20 }); say(ctx, 'FRUIT MAZE', 0, 42, { size: 80, color: FX.fade(ctx, 0, 6, 0, 78, ['#fff8b0', '#ffb42a']), line: '#7a3410', width: 18 }); ctx.restore();
    say(ctx, 'Eat the glowing boxes. Dodge the Grumblos.', vw / 2, 232, { size: 22 }); say(ctx, 'Press Enter to start', vw / 2, vh - 54, { size: 26, color: '#ffe27a', width: 7 }); say(ctx, 'Arrows to move   Tab for map   F1 to F4 for stocked bonuses', vw / 2, vh - 22, { size: 15 });
  }
  function panel(ctx, v, head, color, rows, vw, vh) {
    ctx.fillStyle = 'rgba(4,40,56,.62)'; ctx.fillRect(v.x, v.y, v.w, v.h); const y = vh / 2 - 130; FX.box(ctx, vw / 2 - 250, y, 500, 260, 28); FX.ink(ctx, FX.fade(ctx, 0, y, 0, y + 260, ['#1a98b8', '#0c5478']), 6, '#fff'); fruit(ctx, vw / 2, y - 4, 2.1);
    say(ctx, head, vw / 2, y + 82, { size: 46, color, width: 9, fit: 440 }); rows.forEach((r, i) => say(ctx, r, vw / 2, y + 146 + i * 46, { size: i ? 18 : 26 }));
  }

  function draw(ctx, s, vw, vh) {
    const v = FX.begin(ctx, vw, vh); if (!s.level || s.phase === 'title') { prev = null; title(ctx, v, vw, vh); return; }
    world(ctx, v, s, vw, vh); hud(ctx, v, s, vw, vh);
    if (s.phase === 'win') panel(ctx, v, 'Map cleared!', '#ffe27a', ['Score ' + s.score, 'Enter for next map   Esc for title'], vw, vh);
    else if (s.phase === 'gameover' || s.phase === 'lose') panel(ctx, v, s.phase === 'lose' ? 'Time is up!' : 'The Grumblos win', '#ffb09a', ['Score ' + s.score, 'Enter to try again   Esc for title'], vw, vh);
  }
  return { draw };
})();
if (typeof module !== 'undefined') module.exports = RENDER;
