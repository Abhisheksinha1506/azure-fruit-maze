'use strict';
// Azure Fruit Maze — canvas renderer: top-down labyrinth view.
const RENDER = (() => {
  const { W, H, TILE } = (() => { const l = (typeof require !== 'undefined') ? require('./level.js') : window.LEVEL; return l; })();
  const VIEW = 15; // tiles visible

  function draw(ctx, s, vw, vh) {
    ctx.fillStyle = '#04140c'; ctx.fillRect(0, 0, vw, vh);
    const lv = s.level;
    const fog = s.effects && s.effects.DeepFog;
    const night = s.effects && s.effects.NightFall;
    if (!lv) { title(ctx, s, vw, vh); return; }

    // camera centers player
    const px = s.p ? s.p.x : W / 2, py = s.p ? s.p.y : H / 2;
    const camX = (px - VIEW / 2) * TILE, camY = (py - VIEW / 2) * TILE;

    const tx0 = Math.max(0, Math.floor(camX / TILE)), ty0 = Math.max(0, Math.floor(camY / TILE));
    const tx1 = Math.min(W - 1, tx0 + VIEW + 2), ty1 = Math.min(H - 1, ty0 + VIEW + 2);

    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
      const sx = tx * TILE - camX, sy = ty * TILE - camY;
      const wall = lv.grid[ty][tx] === '#';
      if (wall) {
        ctx.fillStyle = night ? '#0c1410' : '#123322'; ctx.fillRect(sx, sy, TILE, TILE);
        ctx.fillStyle = '#1d4a30'; ctx.fillRect(sx, sy, TILE, 4);
      } else {
        ctx.fillStyle = night ? '#061008' : ((tx + ty) % 2 ? '#0a2013' : '#0c2417');
        ctx.fillRect(sx, sy, TILE, TILE);
        // GlowBox
        for (const b of lv.ents.boxes) if (!b.eaten && b.x === tx && b.y === ty) {
          ctx.fillStyle = '#4aa8ff'; ctx.fillRect(sx + 8, sy + 8, 12, 12);
          ctx.fillStyle = '#bfe0ff'; ctx.fillRect(sx + 10, sy + 10, 4, 4);
        }
        for (const b of lv.ents.shmix) if (!b.eaten && b.x === tx && b.y === ty) {
          ctx.fillStyle = '#39e07a'; ctx.beginPath(); ctx.arc(sx + 14, sy + 14, 9, 0, 7); ctx.fill();
        }
        for (const it of lv.ents.items) if (!it.got && it.x === tx && it.y === ty) drawItem(ctx, it.name, sx + 14, sy + 14);
        // teleport whirlpool
        for (const gate of ['1', '2']) for (const g of (lv.ents.tele[gate] || []))
          if (g.x === tx && g.y === ty) { ctx.strokeStyle = '#66ddff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx + 14, sy + 14, 10, s.time * 3, s.time * 3 + 4); ctx.stroke(); }
        for (const h of lv.ents.huts) if (h.x === tx && h.y === ty && !h.dead) {
          ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(sx + 14, sy + 14, 10, 0, 7); ctx.fill();
          ctx.fillStyle = '#553'; ctx.beginPath(); ctx.arc(sx + 14, sy + 14, 6, 0, 7); ctx.fill();
        }
        if (lv.ents.post && lv.ents.post.x === tx && lv.ents.post.y === ty) {
          ctx.fillStyle = '#ffd977'; ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center';
          ctx.fillText('POST', sx + 14, sy + 15);
        }
      }
    }

    // monsters (red diamonds; blue when edible)
    const edible = s.effects && (s.effects.PowerGum || s.effects.Ice);
    for (const m of lv.ents.monsters) {
      if (!m.alive) continue;
      const sx = m.x * TILE - camX + 14, sy = m.y * TILE - camY + 14;
      if (sx < -20 || sy < -20 || sx > vw + 20 || sy > vh + 20) continue;
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = m.frozen > 0 ? '#88ddff' : edible ? '#55ff99' : '#ff4455';
      const r = 10 + Math.sin(s.time * 6 + m.x) * 1.5;
      ctx.fillRect(-r, -r, r * 2, r * 2); ctx.restore();
    }
    // player (blue triangle per manual minimap legend)
    if (s.p) {
      const sx = s.p.x * TILE - camX + 14, sy = s.p.y * TILE - camY + 14;
      ctx.save(); ctx.translate(sx, sy);
      const a = Math.atan2(s.p.dir.y, s.p.dir.x);
      ctx.rotate(a);
      ctx.fillStyle = effColor(s, 'Ceiling') ? '#aaa' : '#4488ff';
      ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(-8, -9); ctx.lineTo(-8, 9); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    // fog overlay
    if (fog) { ctx.fillStyle = 'rgba(60,60,70,0.55)'; ctx.fillRect(0, 0, vw, vh); }
    if (night) { ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(0, 0, vw, vh); }

    hud(ctx, s, vw, vh);
    if (s.minimap && !s.effects.MalusMap) minimap(ctx, s);
    overlays(ctx, s, vw, vh);
  }

  function effColor(s, n) { return s.effects && s.effects[n]; }
  function drawItem(ctx, name, x, y) {
    const d = DATA.items[name]; if (!d) return;
    ctx.fillStyle = d.kind === 'malus' ? '#cc3333' : d.kind === 'stock' ? '#ddaa33' : '#33bbff';
    ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '8px monospace'; ctx.textAlign = 'center'; ctx.fillText(name[0], x, y + 3);
  }

  function hud(ctx, s, vw, vh) {
    ctx.textAlign = 'left'; ctx.font = '13px monospace';
    ctx.fillStyle = '#bfe8ff'; ctx.fillText(`SCORE ${s.score}`, 10, 20);
    ctx.fillText(`LIVES ${s.lives}`, 10, 38);
    const tl = Math.max(0, Math.ceil(s.level ? s.level.timeLeft : 0));
    ctx.fillStyle = tl < 30 ? '#ff6655' : '#bfe8ff';
    ctx.fillText(`TIME ${Math.floor(tl / 60)}:${String(tl % 60).padStart(2, '0')}`, 10, 56);
    // effects
    let ex = 10;
    if (s.effects) for (const k of Object.keys(s.effects)) {
      ctx.fillStyle = DATA.items[k] && DATA.items[k].kind === 'malus' ? '#ff7777' : '#77ffbb';
      ctx.fillText(`${k} ${Math.ceil(s.effects[k])}s`, ex, vh - 14); ex += ctx.measureText(`${k} ${Math.ceil(s.effects[k])}s`).width + 14;
    }
    // stock slots F1-F4
    for (let i = 0; i < DATA.stockSlots; i++) {
      const nm = s.stock[i];
      ctx.strokeStyle = nm ? '#ffd977' : '#335'; ctx.strokeRect(vw - 190 + i * 44, 10, 40, 20);
      ctx.fillStyle = nm ? '#ffd977' : '#557'; ctx.font = '11px monospace'; ctx.textAlign = 'center';
      ctx.fillText(nm ? nm[0] : `F${i + 1}`, vw - 170 + i * 44, 24);
    }
    if (s.msgT > 0 && s.msg) { ctx.fillStyle = '#ffd977'; ctx.font = '16px monospace'; ctx.textAlign = 'center'; ctx.fillText(s.msg, vw / 2, 60); }
    ctx.textAlign = 'left';
  }

  function minimap(ctx, s) {
    const mw = W * 3, mh = H * 3, ox = 10, oy = 80;
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(ox - 4, oy - 4, mw + 8, mh + 8);
    const lv = s.level;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (lv.grid[y][x] === '#') { ctx.fillStyle = '#2a5a3a'; ctx.fillRect(ox + x * 3, oy + y * 3, 3, 3); }
    }
    for (const b of lv.ents.shmix) if (!b.eaten) { ctx.fillStyle = '#39e07a'; ctx.fillRect(ox + b.x * 3, oy + b.y * 3, 3, 3); }
    for (const m of lv.ents.monsters) if (m.alive) { ctx.fillStyle = '#ff4455'; ctx.fillRect(ox + m.x * 3 - 1, oy + m.y * 3 - 1, 5, 5); }
    if (s.p) { ctx.fillStyle = '#4488ff'; ctx.beginPath(); ctx.arc(ox + s.p.x * 3, oy + s.p.y * 3, 3, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#9fd'; ctx.font = '10px monospace'; ctx.fillText('TAB hide', ox, oy - 8);
  }

  function overlays(ctx, s, vw, vh) {
    if (s.phase === 'title') {
      ctx.fillStyle = 'rgba(0,0,0,0.8)'; ctx.fillRect(0, 0, vw, vh);
      ctx.fillStyle = '#7fd0ff'; ctx.font = '34px monospace'; ctx.textAlign = 'center';
      ctx.fillText(DATA.texts.title, vw / 2, vh / 2 - 60);
      ctx.fillStyle = '#9fd'; ctx.font = '15px monospace';
      ctx.fillText(DATA.texts.sub, vw / 2, vh / 2 - 25);
      ctx.fillText('ARROWS move · MOUSE look · TAB minimap · F1-F4 stocked bonus · ESC menu', vw / 2, vh / 2 + 30);
      ctx.fillText('eat all GlowBoxes, then reach the POST', vw / 2, vh / 2 + 60);
      ctx.fillText('ENTER — start', vw / 2, vh / 2 + 100);
    } else if (s.phase === 'win') {
      ctx.fillStyle = 'rgba(0,20,10,0.85)'; ctx.fillRect(0, 0, vw, vh);
      ctx.fillStyle = '#7fe89a'; ctx.font = '32px monospace'; ctx.textAlign = 'center';
      ctx.fillText('MAP CLEARED!', vw / 2, vh / 2 - 20);
      ctx.fillStyle = '#cfe'; ctx.font = '16px monospace';
      ctx.fillText(`score ${s.score} · time left bonus`, vw / 2, vh / 2 + 20);
      ctx.fillText('ENTER — next map · ESC — menu', vw / 2, vh / 2 + 60);
    } else if (s.phase === 'gameover' || s.phase === 'lose') {
      ctx.fillStyle = 'rgba(30,0,0,0.85)'; ctx.fillRect(0, 0, vw, vh);
      ctx.fillStyle = '#ff8877'; ctx.font = '32px monospace'; ctx.textAlign = 'center';
      ctx.fillText(s.phase === 'lose' ? 'TIME UP!' : DATA.texts.dead, vw / 2, vh / 2 - 10);
      ctx.fillStyle = '#cfe'; ctx.font = '16px monospace';
      ctx.fillText(`score ${s.score}`, vw / 2, vh / 2 + 30);
      ctx.fillText('ENTER — retry · ESC — menu', vw / 2, vh / 2 + 70);
    }
  }
  function title(ctx, s, vw, vh) { overlays(ctx, s, vw, vh); }
  return { draw };
})();
if (typeof module !== 'undefined') module.exports = RENDER;
