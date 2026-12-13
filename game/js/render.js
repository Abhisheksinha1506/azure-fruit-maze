'use strict';
// Azure Fruit Maze — canvas renderer.
// Moonlit hedge-maze: textured walls, glowing orbs, creature sprites,
// particles, fog/night effects, minimap, styled HUD. Responsive.
const RENDER = (() => {
  const { W, H, TILE } = (() => { const l = (typeof require !== 'undefined') ? require('./level.js') : window.LEVEL; return l; })();

  // ---------- decor particles (world px space; camera applied at draw) ----------
  let decor = [];
  let lastScore = -1, lastLives = -1, T = 0;
  function stepDecor(s, vw, vh, dt, camPx) {
    T += dt;
    // drifting spores / fireflies across the view
    if (FX.motion() && Math.random() < 0.2) {
      decor.push({ x: camPx.x - 10 + Math.random() * (vw + 20), y: camPx.y + vh + 6, vx: (Math.random() - 0.5) * 14, vy: -(8 + Math.random() * 18),
        life: 5, ttl: 5, r: 1 + Math.random() * 1.6, color: Math.random() < 0.6 ? '#7fd0ff' : '#9fe8a0', kind: 'glow', drag: 1, grav: -2 });
    }
    // pickup sparkle when score jumps
    if (s.score != null && lastScore >= 0 && s.score > lastScore) {
      const p = s.p;
      if (p) FX.burst(decor, (p.x + 0.5) * TILE * scNow, (p.y + 0.5) * TILE * scNow, FX.motion() ? 8 : 3, { color: '#7fd0ff', speed: 90, life: 0.5, r: 2.5, kind: 'glow', grav: 0 });
    }
    if (s.lives != null && lastLives >= 0 && s.lives < lastLives) {
      const p = s.p;
      if (p) FX.burst(decor, (p.x + 0.5) * TILE * scNow, (p.y + 0.5) * TILE * scNow, 14, { color: '#ff6655', speed: 160, life: 0.7, r: 3 });
    }
    lastScore = s.score; lastLives = s.lives;
    FX.stepParts(decor, dt);
    decor = decor.filter(d => d.x > camPx.x - 60 && d.x < camPx.x + vw + 60 && d.y > camPx.y - 60 && d.y < camPx.y + vh + 60 && d.life > 0);
  }
  let scNow = 1;

  // ---------- tiles ----------
  function drawFloorTile(ctx, x, y, tx, ty, night) {
    // dark soil with subtle texture
    const g = ctx.createLinearGradient(x, y, x + TILE, y + TILE);
    g.addColorStop(0, night ? '#08130c' : '#0a1c12');
    g.addColorStop(1, night ? '#060e08' : '#081810');
    ctx.fillStyle = g; ctx.fillRect(x, y, TILE, TILE);
    // speckles (deterministic)
    const h = (tx * 73 + ty * 41) % 5;
    ctx.fillStyle = night ? 'rgba(120,180,140,0.05)' : 'rgba(140,220,160,0.07)';
    ctx.fillRect(x + 4 + h * 3, y + 5 + (h * 7) % 14, 2, 2);
    ctx.fillRect(x + 12 + (h * 5) % 10, y + 18 - (h * 3) % 8, 2, 2);
  }
  function drawWallTile(ctx, x, y, tx, ty, night) {
    // hedge block: deep green with leaf bumps + moonlit top edge
    const g = ctx.createLinearGradient(x, y, x, y + TILE);
    g.addColorStop(0, night ? '#0e1a10' : '#12301c');
    g.addColorStop(1, night ? '#081008' : '#0a2414');
    ctx.fillStyle = g; ctx.fillRect(x, y, TILE, TILE);
    // leaf clusters
    const h = (tx * 31 + ty * 17) % 4;
    ctx.fillStyle = night ? 'rgba(90,160,100,0.20)' : 'rgba(110,200,120,0.28)';
    for (let i = 0; i < 3; i++) {
      const lx = x + 4 + ((h * 11 + i * 9) % (TILE - 10)), ly = y + 4 + ((h * 7 + i * 8) % (TILE - 10));
      ctx.beginPath(); ctx.arc(lx, ly, 3.5, 0, 7); ctx.fill();
    }
    // top highlight (moonlit hedge edge)
    ctx.fillStyle = night ? 'rgba(140,220,160,0.25)' : 'rgba(160,240,180,0.35)';
    ctx.fillRect(x, y, TILE, 3);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(x, y + TILE - 3, TILE, 3);
  }

  function drawGlowOrb(ctx, x, y, ultra, t) {
    const pulse = 0.75 + Math.sin(t * 4 + x * 0.13) * 0.25;
    FX.glow(ctx, x, y, ultra ? 22 : 16, ultra ? '#ffe27a' : '#4ad0ff', 0.55 * pulse);
    ctx.fillStyle = ultra ? '#ffe9a0' : '#8ae2ff';
    ctx.beginPath(); ctx.arc(x, y, ultra ? 7 : 5.5, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(x - 1.5, y - 1.5, ultra ? 2.6 : 2, 0, 7); ctx.fill();
  }
  function drawGrumblo(ctx, x, y, m, s, t) {
    const sq = 1 + Math.sin(t * 6 + m.x * 2) * 0.08;
    ctx.save(); ctx.translate(x, y); ctx.scale(sq, sq);
    if (m.frozen > 0) {
      // ice block
      ctx.fillStyle = 'rgba(140,210,255,0.85)';
      ctx.beginPath(); ctx.arc(0, 0, 11, 0, 7); ctx.fill();
      ctx.strokeStyle = '#dff4ff'; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(0, 2); ctx.lineTo(5, -5); ctx.stroke();
    } else {
      const edible = s.effects && (s.effects.PowerGum || s.effects.Ice);
      const col = edible ? '#4fe08a' : '#ff4a5e';
      const dark = FX.shade(col, -0.4);
      // spiky blob body
      ctx.fillStyle = col;
      ctx.beginPath();
      const spikes = 10;
      for (let i = 0; i <= spikes * 2; i++) {
        const a = i / (spikes * 2) * Math.PI * 2;
        const r = i % 2 ? 12 : 8.5;
        const px = Math.cos(a) * r, py = Math.sin(a) * r;
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = dark; ctx.lineWidth = 1.8; ctx.stroke();
      // face
      const la = m.dir ? Math.atan2(m.dir.y, m.dir.x) : 0;
      const ex = Math.cos(la) * 3, ey = Math.sin(la) * 3;
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(-3 + ex, -2 + ey, 3, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(3 + ex, -2 + ey, 3, 0, 7); ctx.fill();
      ctx.fillStyle = '#2a0a10';
      ctx.beginPath(); ctx.arc(-3 + ex * 1.4, -2 + ey * 1.4, 1.4, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(3 + ex * 1.4, -2 + ey * 1.4, 1.4, 0, 7); ctx.fill();
      // jagged mouth
      ctx.strokeStyle = dark; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-4, 4); ctx.lineTo(-1, 6); ctx.lineTo(2, 4); ctx.lineTo(5, 6); ctx.stroke();
    }
    ctx.restore();
  }
  function drawItemIcon(ctx, name, x, y, t) {
    const d = DATA.items[name]; if (!d) return;
    const bob = Math.sin(t * 3 + x * 0.2) * 2;
    y += bob;
    FX.glow(ctx, x, y, 14, d.kind === 'malus' ? '#ff5566' : d.kind === 'stock' ? '#ffd977' : '#4ad0ff', 0.5);
    ctx.fillStyle = 'rgba(8,14,10,0.9)';
    ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill();
    ctx.strokeStyle = d.kind === 'malus' ? '#ff5566' : d.kind === 'stock' ? '#ffd977' : '#4ad0ff';
    ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = ctx.strokeStyle; ctx.font = 'bold 10px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(name[0], x, y + 0.5);
    ctx.textBaseline = 'alphabetic';
  }
  function drawTeleport(ctx, x, y, other, t) {
    // swirling portal
    ctx.save(); ctx.translate(x, y);
    FX.glow(ctx, 0, 0, 18, '#66ddff', 0.5);
    ctx.strokeStyle = '#66ddff'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const a0 = t * 3 + i * 2.1;
      ctx.beginPath(); ctx.arc(0, 0, 9, a0, a0 + 1.8); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(120,230,255,0.25)';
    ctx.beginPath(); ctx.arc(0, 0, 7, 0, 7); ctx.fill();
    ctx.restore();
  }
  function drawHut(ctx, x, y, dead) {
    ctx.save(); ctx.translate(x, y);
    if (dead) { ctx.globalAlpha = 0.35; }
    // little burrow hut
    ctx.fillStyle = '#4a3520';
    ctx.beginPath(); ctx.ellipse(0, 2, 11, 8, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#2e2010'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#6a4a2a';
    ctx.beginPath(); ctx.ellipse(0, -2, 9, 6, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#1a0f06';
    ctx.beginPath(); ctx.arc(0, 1, 3.4, 0, 7); ctx.fill();
    ctx.restore();
  }
  function drawPost(ctx, x, y, t, ready) {
    ctx.save(); ctx.translate(x, y);
    // golden flag post
    ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(0, -14); ctx.stroke();
    const wv = Math.sin(t * 5) * 3;
    ctx.fillStyle = ready ? '#ffd977' : '#c8b060';
    ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(14 + wv, -9); ctx.lineTo(0, -4); ctx.closePath(); ctx.fill();
    if (ready) FX.glow(ctx, 0, -8, 20, '#ffd977', 0.6);
    // base mound
    ctx.fillStyle = '#3a2c18';
    ctx.beginPath(); ctx.ellipse(0, 13, 9, 4, 0, 0, 7); ctx.fill();
    ctx.restore();
  }

  // ---------- main draw ----------
  function draw(ctx, s, vw, vh) {
    const dt = 1 / 60;
    const lv = s.level;
    const night = s.effects && s.effects.NightFall;
    const fog = s.effects && s.effects.DeepFog;

    if (!lv || s.phase === 'title') {
      // decor needs a camera-ish anchor for ambient spawn; use screen space approx
      stepDecor(s, vw, vh, dt, { x: 0, y: 0 });
      drawTitle(ctx, s, vw, vh);
      ctx.save(); FX.drawParts(ctx, decor); ctx.restore();
      return;
    }

    // adaptive tile size: ~16 tiles across the smaller dimension
    const tilePx = Math.max(24, Math.min(64, Math.min(vw, vh) / 15));
    scNow = tilePx / TILE;
    // camera centers player
    const cx = s.p ? s.p.x + 0.5 : W / 2, cy = s.p ? s.p.y + 0.5 : H / 2;
    const viewW = vw / tilePx, viewH = vh / tilePx;
    const camX = cx - viewW / 2, camY = cy - viewH / 2;
    const camPx = { x: camX * tilePx, y: camY * tilePx };
    stepDecor(s, vw, vh, dt, camPx);
    const tx0 = Math.max(0, Math.floor(camX)), ty0 = Math.max(0, Math.floor(camY));
    const tx1 = Math.min(W - 1, Math.ceil(camX + viewW)), ty1 = Math.min(H - 1, Math.ceil(camY + viewH));
    const SX = tx => (tx - camX) * tilePx, SY = ty => (ty - camY) * tilePx;

    // floor under everything visible
    ctx.fillStyle = night ? '#050b07' : '#06130b';
    ctx.fillRect(0, 0, vw, vh);

    // tiles
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
      const x = SX(tx), y = SY(ty);
      if (lv.grid[ty][tx] === '#') drawWallTile(ctx, x, y, tx, ty, night);
      else drawFloorTile(ctx, x, y, tx, ty, night);
    }

    // entities on floor tiles
    const t = T;
    const boxesLeft = lv.ents.boxes.filter(b => !b.eaten).length + lv.ents.shmix.filter(b => !b.eaten).length;
    for (const b of lv.ents.boxes) if (!b.eaten && b.x >= tx0 && b.x <= tx1 && b.y >= ty0 && b.y <= ty1)
      drawGlowOrb(ctx, SX(b.x) + tilePx / 2, SY(b.y) + tilePx / 2, false, t);
    for (const b of lv.ents.shmix) if (!b.eaten && b.x >= tx0 && b.x <= tx1 && b.y >= ty0 && b.y <= ty1)
      drawGlowOrb(ctx, SX(b.x) + tilePx / 2, SY(b.y) + tilePx / 2, true, t);
    for (const it of lv.ents.items) if (!it.got && it.x >= tx0 && it.x <= tx1 && it.y >= ty0 && it.y <= ty1)
      drawItemIcon(ctx, it.name, SX(it.x) + tilePx / 2, SY(it.y) + tilePx / 2, t);
    for (const gate of ['1', '2']) for (const g of (lv.ents.tele[gate] || []))
      if (g.x >= tx0 && g.x <= tx1 && g.y >= ty0 && g.y <= ty1) drawTeleport(ctx, SX(g.x) + tilePx / 2, SY(g.y) + tilePx / 2, gate, t);
    for (const h of lv.ents.huts) if (h.x >= tx0 && h.x <= tx1 && h.y >= ty0 && h.y <= ty1) drawHut(ctx, SX(h.x) + tilePx / 2, SY(h.y) + tilePx / 2, h.dead);
    if (lv.ents.post && lv.ents.post.x >= tx0 && lv.ents.post.x <= tx1 && lv.ents.post.y >= ty0 && lv.ents.post.y <= ty1)
      drawPost(ctx, SX(lv.ents.post.x) + tilePx / 2, SY(lv.ents.post.y) + tilePx / 2, t, boxesLeft === 0);

    // monsters
    const edible = s.effects && (s.effects.PowerGum || s.effects.Ice);
    for (const m of lv.ents.monsters) {
      if (!m.alive || m.x < tx0 || m.x > tx1 || m.y < ty0 || m.y > ty1) continue;
      drawGrumblo(ctx, SX(m.x) + tilePx / 2, SY(m.y) + tilePx / 2, m, s, t);
    }
    // player — smooth step interpolation
    if (s.p) {
      let px = s.p.x + 0.5, py = s.p.y + 0.5;
      const stepDur = DATA.stepTime;
      if (s.p.stepT > 0 && (s.p.want.x || s.p.want.y)) {
        const k = Math.min(1, s.p.stepT / stepDur);
        px += s.p.want.x * k; py += s.p.want.y * k;
      }
      const X = (px - camX) * tilePx, Y = (py - camY) * tilePx;
      drawPlayer(ctx, X, Y, s, tilePx, t);
    }

    // lighting overlays
    if (fog) { ctx.fillStyle = 'rgba(70,70,85,0.55)'; ctx.fillRect(0, 0, vw, vh); }
    if (night) {
      ctx.fillStyle = 'rgba(2,6,14,0.78)'; ctx.fillRect(0, 0, vw, vh);
      // player carries a small lantern
      if (s.p) {
        const lx = (s.p.x + 0.5 - camX) * tilePx, ly = (s.p.y + 0.5 - camY) * tilePx;
        const g = ctx.createRadialGradient(lx, ly, tilePx, lx, ly, tilePx * 6);
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(2,6,14,0.85)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, vw, vh);
        FX.glow(ctx, lx, ly, tilePx * 1.6, '#ffe9a0', 0.35);
      }
    }

    ctx.save(); ctx.translate(-camPx.x, -camPx.y); FX.drawParts(ctx, decor); ctx.restore();
    drawHUD(ctx, s, vw, vh, t);
    if (s.minimap && !(s.effects && s.effects.MalusMap)) drawMinimap(ctx, s, vw, vh);
    drawOverlays(ctx, s, vw, vh);
    FX.vignette(ctx, vw, vh, 0.35, night ? '2,8,20' : '0,10,5');
  }

  function drawPlayer(ctx, X, Y, s, tilePx, t) {
    const r = tilePx * 0.36;
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath(); ctx.ellipse(X, Y + r * 0.5, r * 0.9, r * 0.35, 0, 0, 7); ctx.fill();
    // body: round explorer with hood
    const ceiling = s.effects && s.effects.Ceiling;
    const bodyCol = ceiling ? '#9aa4b0' : '#4a90d9';
    ctx.fillStyle = bodyCol;
    ctx.beginPath(); ctx.arc(X, Y, r, 0, 7); ctx.fill();
    ctx.strokeStyle = FX.shade(bodyCol, -0.4); ctx.lineWidth = 1.8; ctx.stroke();
    // hood highlight
    ctx.fillStyle = FX.shade(bodyCol, 0.3);
    ctx.beginPath(); ctx.arc(X - r * 0.25, Y - r * 0.3, r * 0.5, 0, 7); ctx.fill();
    // face direction
    const d = s.p.dir;
    if (d.x || d.y) {
      const a = Math.atan2(d.y, d.x);
      ctx.fillStyle = '#ffe9c8';
      ctx.beginPath(); ctx.arc(X + Math.cos(a) * r * 0.45, Y + Math.sin(a) * r * 0.45, r * 0.3, 0, 7); ctx.fill();
    }
    // eyes
    ctx.fillStyle = '#1a2430';
    ctx.beginPath(); ctx.arc(X - r * 0.18, Y - r * 0.15, r * 0.09, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(X + r * 0.18, Y - r * 0.15, r * 0.09, 0, 7); ctx.fill();
  }

  // ---------- HUD ----------
  function drawHUD(ctx, s, vw, vh, t) {
    const u = Math.min(vw / 900, vh / 620);
    // top-left panel
    FX.panel(ctx, 10, 10, Math.max(170, 210 * u), Math.max(64, 78 * u), { radius: 12 });
    FX.text(ctx, `SCORE ${s.score}`, 22, 26 * u + 8, Math.max(13, 17 * u), '#7fd0ff', { align: 'left', bold: true });
    FX.text(ctx, `LIVES ${s.lives}`, 22, 48 * u + 8, Math.max(12, 15 * u), '#ff9a8a', { align: 'left' });
    const tl = Math.max(0, Math.ceil(s.level ? s.level.timeLeft : 0));
    const tc = tl < 30 ? '#ff6655' : '#bfe8ff';
    FX.text(ctx, `TIME ${Math.floor(tl / 60)}:${String(tl % 60).padStart(2, '0')}`, 22, 68 * u + 8, Math.max(11, 14 * u), tc, { align: 'left' });
    // effects row (top-center)
    let ex = vw / 2 - 60 * u;
    if (s.effects) for (const k of Object.keys(s.effects)) {
      const malus = DATA.items[k] && DATA.items[k].kind === 'malus';
      const label = `${k} ${Math.ceil(s.effects[k])}s`;
      FX.text(ctx, label, ex, 22 * u + 8, Math.max(10, 12 * u), malus ? '#ff8899' : '#7fe8a8', { stroke: true, strokeColor: 'rgba(0,0,0,0.8)' });
      ex += (label.length * 7 + 14) * u;
    }
    // stock slots top-right F1-F4
    for (let i = 0; i < DATA.stockSlots; i++) {
      const nm = s.stock[i];
      const w = Math.max(36, 44 * u), x = vw - 16 - w * (DATA.stockSlots - i) - 6 * u * (DATA.stockSlots - 1 - i), y = 10;
      FX.panel(ctx, x, y, w, Math.max(30, 38 * u), { radius: 8, fill: nm ? 'rgba(60,50,10,0.85)' : 'rgba(10,16,24,0.7)', border: nm ? 'rgba(255,217,119,0.6)' : 'rgba(255,255,255,0.15)' });
      FX.text(ctx, nm ? nm[0] : `F${i + 1}`, x + w / 2, y + Math.max(18, 23 * u), Math.max(12, 15 * u), nm ? '#ffd977' : '#5a6a80', { bold: !!nm });
      FX.text(ctx, `${i + 1}`, x + w / 2, y + Math.max(28, 34 * u), Math.max(8, 10 * u), '#7a8aa8');
    }
    // toast
    if (s.msgT > 0 && s.msg) {
      FX.text(ctx, s.msg, vw / 2, Math.max(50, 66 * u), Math.max(15, 20 * u), '#ffd977', { bold: true, alpha: Math.min(1, s.msgT), stroke: true, strokeColor: 'rgba(0,0,0,0.85)' });
    }
  }

  function drawMinimap(ctx, s, vw, vh) {
    const mw = W * 3, mh = H * 3, pad = 12;
    const ox = pad, oy = Math.max(110, 120 * Math.min(vw / 900, vh / 620)) + pad;
    FX.panel(ctx, ox - 6, oy - 6, mw + 12, mh + 12, { radius: 8, fill: 'rgba(4,10,8,0.8)' });
    const lv = s.level;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (lv.grid[y][x] === '#') { ctx.fillStyle = '#1d4a30'; ctx.fillRect(ox + x * 3, oy + y * 3, 3, 3); }
    }
    for (const b of lv.ents.shmix) if (!b.eaten) { ctx.fillStyle = '#39e07a'; ctx.fillRect(ox + b.x * 3, oy + b.y * 3, 3, 3); }
    for (const m of lv.ents.monsters) if (m.alive) { ctx.fillStyle = '#ff4455'; ctx.fillRect(ox + m.x * 3 - 1, oy + m.y * 3 - 1, 5, 5); }
    if (s.p) { ctx.fillStyle = '#4488ff'; ctx.beginPath(); ctx.arc(ox + s.p.x * 3, oy + s.p.y * 3, 3, 0, 7); ctx.fill(); }
    FX.text(ctx, 'TAB hide', ox, oy - 10, 10, '#7a9aaa', { align: 'left' });
  }

  // ---------- screens ----------
  function drawTitle(ctx, s, vw, vh) {
    // hedge-maze backdrop: gradient + hedge wall border + floating orbs
    const g = ctx.createLinearGradient(0, 0, 0, vh);
    g.addColorStop(0, '#0a1a10'); g.addColorStop(1, '#050d08');
    ctx.fillStyle = g; ctx.fillRect(0, 0, vw, vh);
    // hedge border pattern
    const rng = FX.rng(7);
    ctx.fillStyle = '#0e2a18';
    const bh = Math.min(90, vh * 0.14);
    for (let x = 0; x < vw; x += 54) {
      ctx.beginPath(); ctx.arc(x + 27, bh * 0.5 + rng() * 6, 26, Math.PI, 0); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 27, vh - bh * 0.5 - rng() * 6, 26, 0, Math.PI); ctx.fill();
    }
    for (let y = 0; y < vh; y += 54) {
      ctx.beginPath(); ctx.arc(27, y + 27, 26, Math.PI / 2, Math.PI * 1.5); ctx.fill();
      ctx.beginPath(); ctx.arc(vw - 27, y + 27, 26, -Math.PI / 2, Math.PI / 2); ctx.fill();
    }
    // floating glow orbs
    for (let i = 0; i < 14; i++) {
      const fx = rng() * vw, fy = rng() * vh;
      FX.glow(ctx, fx, fy, 8 + rng() * 14, i % 3 ? '#4ad0ff' : '#ffe27a', 0.3 + rng() * 0.3);
    }
    const u = Math.min(vw / 900, vh / 620);
    FX.text(ctx, DATA.texts.title, vw / 2, vh * 0.30, Math.max(26, 54 * u), '#7fd0ff', { bold: true, stroke: true, strokeColor: 'rgba(0,0,0,0.8)', shadow: true });
    FX.text(ctx, DATA.texts.sub, vw / 2, vh * 0.385, Math.max(12, 18 * u), '#9fd8c0');
    FX.text(ctx, 'ARROWS move · MOUSE look · TAB minimap · F1-F4 stocked bonus · ESC menu', vw / 2, vh * 0.62, Math.max(11, 14 * u), '#7a9aaa');
    FX.text(ctx, 'eat all GlowBoxes, then reach the POST', vw / 2, vh * 0.67, Math.max(11, 14 * u), '#7a9aaa');
    FX.text(ctx, 'ENTER — start      M — reduce motion', vw / 2, vh * 0.78, Math.max(12, 16 * u), '#cfe8d8', { stroke: true, strokeColor: 'rgba(0,0,0,0.8)' });
    FX.vignette(ctx, vw, vh, 0.45);
  }

  function drawOverlays(ctx, s, vw, vh) {
    const u = Math.min(vw / 900, vh / 620);
    if (s.phase === 'title') { drawTitle(ctx, s, vw, vh); return; }
    if (s.phase === 'win') {
      FX.darkness(ctx, vw, vh, 0.8);
      FX.panel(ctx, vw / 2 - 220 * u, vh / 2 - 90 * u, 440 * u, 180 * u, { radius: 16, fill: 'rgba(8,24,14,0.95)', border: 'rgba(127,232,162,0.4)' });
      FX.text(ctx, 'MAP CLEARED!', vw / 2, vh / 2 - 40 * u, Math.max(22, 36 * u), '#7fe89a', { bold: true });
      FX.text(ctx, `score ${s.score} · time left bonus`, vw / 2, vh / 2 + 6 * u, Math.max(13, 18 * u), '#cfe');
      FX.text(ctx, 'ENTER — next map · ESC — menu', vw / 2, vh / 2 + 52 * u, Math.max(12, 15 * u), '#9fd8c0');
    } else if (s.phase === 'gameover' || s.phase === 'lose') {
      FX.darkness(ctx, vw, vh, 0.8);
      const lose = s.phase === 'lose';
      FX.panel(ctx, vw / 2 - 220 * u, vh / 2 - 80 * u, 440 * u, 160 * u, { radius: 16, fill: 'rgba(30,8,8,0.95)', border: 'rgba(255,120,110,0.4)' });
      FX.text(ctx, lose ? 'TIME UP!' : DATA.texts.dead, vw / 2, vh / 2 - 34 * u, Math.max(20, 32 * u), '#ff8877', { bold: true });
      FX.text(ctx, `score ${s.score}`, vw / 2, vh / 2 + 8 * u, Math.max(13, 18 * u), '#cfe');
      FX.text(ctx, 'ENTER — retry · ESC — menu', vw / 2, vh / 2 + 48 * u, Math.max(12, 15 * u), '#e8b8b0');
    }
  }

  return { draw };
})();
if (typeof module !== 'undefined') module.exports = RENDER;
