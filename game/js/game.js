'use strict';
// Azure Fruit Maze — browser shell.
(function () {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const VW = 900, VH = 620;
  canvas.width = VW; canvas.height = VH;
  const s = SIM.create();
  const keys = {};
  let last = 0, acc = 0;

  addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if (['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k)) e.preventDefault();
    if (!keys[k]) {
      if (s.phase === 'title' && k === 'enter') SIM.start(s, 0);
      else if ((s.phase === 'win' || s.phase === 'gameover' || s.phase === 'lose') && k === 'enter') {
        if (s.phase === 'win') { s.score = 0; s.lives = 3; SIM.start(s, (s.levelNum + 1) % 1); }
        else SIM.start(s, s.levelNum);
      } else if (k === 'escape') { s.phase = 'title'; }
      else if (s.phase === 'play' && k === 'tab') { s.minimap = !s.minimap; e.preventDefault(); }
      else if (s.phase === 'play' && /^f[1-4]$/.test(k)) SIM.useStock(s, +k[1] - 1);
    }
    keys[k] = true;
  });
  addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });

  function wantDir() {
    // invert handled in sim; arrows = step directions (standard controls)
    if (keys['arrowleft']) return { x: -1, y: 0 };
    if (keys['arrowright']) return { x: 1, y: 0 };
    if (keys['arrowup']) return { x: 0, y: -1 };
    if (keys['arrowdown']) return { x: 0, y: 1 };
    return null;
  }

  function frame(ts) {
    requestAnimationFrame(frame);
    if (!last) last = ts;
    let dt = (ts - last) / 1000; last = ts;
    dt = Math.min(dt, 0.1);
    SIM.step(s, { want: wantDir() }, dt);
    RENDER.draw(ctx, s, VW, VH);
  }
  requestAnimationFrame(frame);
})();
