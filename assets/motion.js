/* Site motion for dni.gov (runs after the page is shown).
   Everything here is decoration: with JavaScript off, or with "reduce motion"
   turned on in the device settings, the page simply shows as it is.
   No libraries, no outside requests. */
(function () {
  'use strict';
  var root = document.documentElement;
  var mq = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  if ((mq && mq.matches) || !('IntersectionObserver' in window)) return;
  root.classList.add('motion');
  var fine = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- 1. scroll reveals (staggered) ---------- */
  var groups = [
    ['.work .sec-head > *', 90],
    ['.plugin .plugin-text > *', 70],
    ['.plugin-visual', 0],
    ['.order .sec-head > *', 90],
    ['.steps > li', 120],
    ['.final-row > *', 110]
  ];
  var items = [];
  groups.forEach(function (g) {
    var parents = new Map();
    document.querySelectorAll(g[0]).forEach(function (el) {
      var p = el.parentNode, i = parents.get(p) || 0;
      parents.set(p, i + 1);
      el.classList.add('rv');
      el.style.setProperty('--rd', (i * g[1] + (el.classList.contains('plugin-visual') ? 160 : 0)) + 'ms');
      items.push(el);
    });
  });
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  // Wait until the intro has gone, so nothing reveals unseen underneath it.
  function startReveals() { items.forEach(function (el) { io.observe(el); }); }
  if (root.classList.contains('intro-on')) {
    var mo = new MutationObserver(function () {
      if (!root.classList.contains('intro-on')) { mo.disconnect(); startReveals(); }
    });
    mo.observe(root, { attributes: true, attributeFilter: ['class'] });
  } else startReveals();

  /* ---------- 2. living hero background (own pixel particles) ---------- */
  var hero = document.querySelector('.hero');
  if (hero) {
    var cv = document.createElement('canvas');
    cv.className = 'hero-fx'; cv.setAttribute('aria-hidden', 'true');
    hero.insertBefore(cv, hero.firstChild);
    var ctx = cv.getContext('2d');
    var S = 4;                 // one art pixel = 4 CSS px
    var quiet = [], W = 0, H = 0, motes = [], blades = [], slime = null, running = false, visible = true, last = 0, t0 = 0;
    var COLORS = ['#7ee36b', '#7ee36b', '#f2c14e', '#b98cff', '#9fada5'];
    // Scene tuning: art pixels / second, skin-pixel scale, and seconds.
    var HUNT_SPEED = 28, HUNT_SCALE = 0.5, HUNT_JUMP = 0.85, HUNT_HEIGHT = 8;
    var HUNT_HIT = 0.88, HUNT_PICKUP = 0.45, HUNT_TRIGGER = 0.2;
    var SLIME_EVERY = 3;       // average seconds between slimes once the ground is empty
    var skin = new Image(), skinReady = false, legacy = false;
    var hunt = null, ball = null, puff = null, huntScale = HUNT_SCALE;
    skin.onload = function () {
      legacy = skin.naturalHeight === 32;
      skinReady = skin.naturalWidth === 64 && (legacy || skin.naturalHeight === 64);
    };
    // A missing skin leaves the original slime-only animation intact.
    skin.src = 'assets/intro/skin.png';
    // Vanilla item texture, stored locally at the owner's request.
    var sword = new Image(), swordReady = false;
    var swordCanvas = document.createElement('canvas');
    swordCanvas.width = 16; swordCanvas.height = 16;
    var swordInk = swordCanvas.getContext('2d');
    swordInk.imageSmoothingEnabled = false;
    sword.onload = function () { swordReady = sword.naturalWidth === 16 && sword.naturalHeight === 16; };
    sword.src = 'assets/diamond-sword.png';
    // Own-drawn fallback: a failed sword image never interrupts the hunt.
    var SWORD_FALLBACK = [
      '..............o.',
      '.............oho',
      '............ohco',
      '...........ohco.',
      '..........ohco..',
      '.........ohco...',
      '........ohco....',
      '...o...ohco.....',
      '..ogo.ohco......',
      '...ogohco.......',
      '....ogoo........',
      '...obogo........',
      '..obo.ogo.......',
      '.obo...o........',
      'opo.............',
      '.o..............'
    ];
    var SWORD_COLORS = { o: '#143d43', h: '#aff9ea', c: '#32bbae', g: '#397d89', b: '#94663b', p: '#d5a45c' };
    function paintSword(t) {
      swordInk.clearRect(0, 0, 16, 16);
      if (swordReady) swordInk.drawImage(sword, 0, 0);
      else {
        for (var y = 0; y < 16; y++) {
          for (var x = 0; x < 16; x++) {
            var color = SWORD_COLORS[SWORD_FALLBACK[y].charAt(x)];
            if (color) { swordInk.fillStyle = color; swordInk.fillRect(x, y, 1, 1); }
          }
        }
      }
      // Code-generated violet glint; source-atop keeps every shimmer pixel
      // inside the sword's alpha. No filter or external glint texture needed.
      swordInk.globalCompositeOperation = 'source-atop';
      swordInk.fillStyle = 'rgba(117,55,211,0.12)';
      swordInk.fillRect(0, 0, 16, 16);
      for (var row = 0; row < 16; row++) {
        for (var col = 0; col < 16; col++) {
          var phase = (col - row + t * 8 + 24) % 12;
          var shine = Math.max(0, 1 - Math.abs(phase - 6) / 2.5);
          if (shine > 0) {
            swordInk.fillStyle = 'rgba(211,155,255,' + (shine * 0.62) + ')';
            swordInk.fillRect(col, row, 1, 1);
          }
        }
      }
      swordInk.globalCompositeOperation = 'source-over';
    }
    function critBurst(x, yoff) {
      var burst = { x: x, yoff: yoff, age: 0, parts: [] };
      for (var i = 0; i < 21; i++) {
        var angle = Math.random() * Math.PI * 2, speed = 25 + Math.random() * 30;
        burst.parts.push({
          x: 0, y: 0, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
          life: 0.3 + Math.random() * 0.3, size: 0.55 + Math.random() * 0.3,
          magic: i >= 16
        });
      }
      return burst;
    }
    function drawCrit(dt, gy) {
      if (!puff) return;
      puff.age += dt;
      var a = puff.age, px = Math.round(puff.x), py = gy + puff.yoff;
      for (var i = 0; i < puff.parts.length; i++) {
        var p = puff.parts[i], u = unit(a / p.life);
        if (u === 1) continue;
        p.vx *= Math.exp(-9 * dt); p.vy *= Math.exp(-9 * dt);
        p.vy += 20 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        var x = Math.round((puff.x + p.x) * S) / S;
        var y = Math.round((py + p.y) * S) / S;
        var s = Math.max(1 / S, Math.round(p.size * (1 - u * 0.8) * S) / S);
        ctx.globalAlpha = 1 - u;
        ctx.fillStyle = p.magic ? (u < 0.45 ? '#74ddff' : '#579fe5') : (u < 0.25 ? '#fff8e9' : u < 0.6 ? '#e7cb9d' : '#d88b45');
        // Small original cross/star sprites with a brighter centre.
        ctx.fillRect(x - s, y, 3 * s, s); ctx.fillRect(x, y - s, s, 3 * s);
        ctx.fillStyle = p.magic ? '#e6ffff' : u < 0.6 ? '#ffffff' : '#ffe5b7';
        ctx.fillRect(x, y, s, s);
      }
      ctx.globalAlpha = 1;
      if (a < 0.1) {
        // A red hurt flash, then a brief squash before the slime disappears.
        ctx.fillStyle = a < 0.055 ? '#ef887c' : '#bf4f48';
        ctx.fillRect(px - (a < 0.055 ? 2 : 3), py - 2, a < 0.055 ? 4 : 6, a < 0.055 ? 4 : 2);
        ctx.fillStyle = '#6e2728'; ctx.fillRect(px - 1, py - 1, 1, 1); ctx.fillRect(px + 1, py - 1, 1, 1);
      }
      if (a > 0.6) puff = null;
    }
    function fitHunt() {
      var bottom = 0;
      for (var i = 0; i < quiet.length; i++) bottom = Math.max(bottom, quiet[i][3] - 2);
      huntScale = Math.max(0.1, Math.min(HUNT_SCALE, (H - 11 - bottom - 1) / (32 + HUNT_HEIGHT)));
    }
    function unit(v) { return Math.max(0, Math.min(1, v)); }
    function limb(sx, sy, ox, oy, x, y, angle, dy) {
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(angle);
      ctx.drawImage(skin, sx, sy, 4, 12, -2, dy, 4, 12);
      if (ox !== null) ctx.drawImage(skin, ox, oy, 4, 12, -2, dy, 4, 12);
      ctx.restore();
    }
    function drawHunter(gy) {
      var h = hunt, k = huntScale, jumping = h.state === 'jump';
      var u = jumping ? unit(h.age / HUNT_JUMP) : 0;
      var walking = h.state === 'chase' || h.state === 'step' || h.state === 'exit';
      // Same side-view skin faces, overlays and distance-based stride as the intro.
      var sw = walking ? Math.sin(h.dist / (2.1 * k)) * 0.62 : (jumping ? 0.45 : 0);
      var lift = jumping ? 4 * HUNT_HEIGHT * k * u * (1 - u) : 0;
      var bob = walking ? Math.abs(Math.cos(h.dist / (2.1 * k))) * 0.5 * k : 0;
      var swing = jumping ? unit((u - 0.5) / (HUNT_HIT - 0.5)) : 0;
      var arm = jumping ? -0.5 + 0.5 * swing : -0.35;
      ctx.save();
      ctx.translate(Math.round(h.x), Math.round(gy - lift - bob));
      // The skin art faces right. He walks in from the right edge, so he faces
      // left for the chase, jump, strike and pickup, and right again on the way out.
      ctx.scale((h.state === 'exit' ? 1 : -1) * k, k);
      ctx.translate(0, -32);
      ctx.filter = 'brightness(0.62)';
      limb(legacy ? 0 : 16, legacy ? 20 : 52, legacy ? null : 0, 52, 0, 20, -sw, 0);
      limb(legacy ? 40 : 32, legacy ? 20 : 52, legacy ? null : 48, 52, 0, 10, sw * 0.9, -2);
      ctx.filter = 'none';
      limb(0, 20, legacy ? null : 0, 36, 0, 20, sw, 0);
      ctx.drawImage(skin, 16, 20, 4, 12, -2, 8, 4, 12);
      if (!legacy) ctx.drawImage(skin, 16, 36, 4, 12, -2, 8, 4, 12);
      ctx.drawImage(skin, 0, 8, 8, 8, -4, 0, 8, 8);
      ctx.drawImage(skin, 32, 8, 8, 8, -4, 0, 8, 8);
      limb(40, 20, legacy ? null : 40, 36, 0, 10, arm, -2);
      // The diagonal item grip sits in the fist; the wrist follows the
      // descending swing. The outer facing transform mirrors sword and glint.
      paintSword(h.time);
      ctx.translate(0, 10); ctx.rotate(arm); ctx.translate(0, 8);
      ctx.rotate(swing * Math.PI * 0.61);
      ctx.drawImage(swordCanvas, -2, -13);
      ctx.restore();
    }
    function drawBall(gy) {
      if (!ball) return;
      var u = hunt && hunt.state === 'pickup' ? unit(hunt.age / HUNT_PICKUP) : 0;
      var x = ball.x + (hunt ? hunt.x - ball.x : 0) * u;
      var y = gy - 2 - Math.sin(unit(ball.age / 0.4) * Math.PI) * 4;
      y -= u * 14 * huntScale;
      ctx.globalAlpha = 1 - u * u;
      ctx.fillStyle = '#397d31'; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3);
      ctx.fillStyle = '#8ef07c'; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2);
      ctx.fillStyle = '#d4ffb3'; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 1, 1);
      ctx.globalAlpha = 1;
    }
    function stepHunt(dt, gy) {
      var h = hunt, k = huntScale;
      if (!h) return;
      h.age += dt; h.time += dt;
      var oldX = h.x;
      if (h.state === 'chase') {
        // Walk left from the right edge toward the slime.
        h.x -= HUNT_SPEED * dt;
        if (slime && h.x - slime.x <= 18 * k) {
          h.state = 'jump'; h.age = 0; h.from = h.x;
        }
      } else if (h.state === 'jump') {
        var u = unit(h.age / HUNT_JUMP);
        // Land just to the right of the slime (it is 4 px wide), sword side toward it.
        h.x = h.from + ((slime ? slime.x : h.target) + 4 + 6 * k - h.from) * u;
        if (u >= HUNT_HIT && slime) {
          h.target = slime.x;
          var hop = slime.hop % 1;
          var hitY = -1 - Math.round(Math.sin(Math.min(1, hop / 0.6) * Math.PI) * 4);
          puff = critBurst(slime.x + 2, hitY);
          // The drop lands on the slime's left, ahead of the hunter.
          ball = { x: slime.x - 1, age: 0 };
          slime = null;
        }
        if (u === 1) { h.state = 'step'; h.age = 0; }
      } else if (h.state === 'step') {
        // Let the drop settle visibly before taking the last step to collect it.
        if (h.age >= 0.25) h.x = Math.max(ball.x + 2 * k, h.x - HUNT_SPEED * 0.45 * dt);
        if (ball.age > 0.65 && h.x <= ball.x + 2 * k) { h.state = 'pickup'; h.age = 0; }
      } else if (h.state === 'pickup') {
        if (h.age >= HUNT_PICKUP) { ball = null; h.state = 'turn'; h.age = 0; }
      } else if (h.state === 'turn') {
        if (h.age > 0.2) { h.state = 'exit'; h.age = 0; }
      } else if (h.state === 'exit') {
        // Turn around and walk back out to the right.
        h.x += HUNT_SPEED * dt;
        if (h.x > W + 12) hunt = null;
      }
      h.dist += Math.abs(h.x - oldX);
      if (ball) ball.age += dt;
      drawCrit(dt, gy);
      drawBall(gy);
      if (hunt) drawHunter(gy);
    }
    function resize() {
      var r = hero.getBoundingClientRect(), oldW = W;
      var ratio = oldW ? Math.ceil(r.width / S) / oldW : 1;
      if (slime) slime.x *= ratio;
      if (hunt) { hunt.x *= ratio; hunt.from *= ratio; hunt.target *= ratio; }
      if (ball) ball.x *= ratio;
      if (puff) puff.x *= ratio;
      W = Math.ceil(r.width / S); H = Math.ceil(r.height / S);
      // Keep the 4-CSS-px art grid, but give the skin real CSS pixels:
      // at scale 0.5 each skin pixel is a crisp 2x2 block, not half an art pixel.
      cv.width = W * S; cv.height = H * S;
      ctx.setTransform(S, 0, 0, S, 0, 0);
      ctx.imageSmoothingEnabled = false;
      cv.style.width = W * S + 'px'; cv.style.height = H * S + 'px';
      var n = Math.round(Math.min(60, W * H / 900));
      motes = [];
      for (var i = 0; i < n; i++) motes.push(newMote(true));
      // where the text sits: motes there stay faint and small so reading is never disturbed
      quiet = [];
      hero.querySelectorAll('.hero-copy > *, .shot').forEach(function (el) {
        var b = el.getBoundingClientRect(), off = r.bottom - H * S;
        quiet.push([(b.left - r.left) / S - 2, (b.top - off) / S - 2, (b.right - r.left) / S + 2, (b.bottom - off) / S + 2]);
      });
      fitHunt();
      blades = [];
      for (var x = 1; x < W; x += 3 + ((x * 7) % 4)) blades.push({ x: x, h: 1 + ((x * 13) % 3), ph: (x * 0.7) % 6.28 });
    }
    function newMote(anywhere) {
      return {
        x: Math.random() * W,
        y: anywhere ? Math.random() * (H - 12) : H - 11,
        vy: -(0.6 + Math.random() * 1.4),         // art px per second, upward
        vx: (Math.random() - 0.5) * 0.8,
        c: COLORS[(Math.random() * COLORS.length) | 0],
        big: Math.random() < 0.18,
        ph: Math.random() * 6.28,
        sp: 0.6 + Math.random() * 1.6
      };
    }
    function frame(now) {
      if (!running) return;
      var dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
      var t = (now - t0) / 1000;
      ctx.clearRect(0, 0, W, H);
      // drifting motes that twinkle
      for (var i = 0; i < motes.length; i++) {
        var m = motes[i];
        m.y += m.vy * dt; m.x += m.vx * dt + Math.sin(t * 0.6 + m.ph) * 0.02;
        if (m.y < -2 || m.y > H - 10 || m.x < -2 || m.x > W + 2) { motes[i] = newMote(false); continue; }
        var a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * m.sp + m.ph));
        var fade = Math.max(0, Math.min(1, m.y / 20, (H - 10 - m.y) / 8));
        var x = m.x | 0, y = m.y | 0, q = false;
        for (var j = 0; j < quiet.length; j++) { var Q = quiet[j]; if (x >= Q[0] && x <= Q[2] && y >= Q[1] && y <= Q[3]) { q = true; break; } }
        ctx.globalAlpha = a * fade * (q ? 0.22 : 1);
        ctx.fillStyle = m.c;
        if (m.big && !q) { ctx.fillRect(x, y - 1, 1, 3); ctx.fillRect(x - 1, y, 3, 1); }
        else ctx.fillRect(x, y, 1, 1);
      }
      ctx.globalAlpha = 1;
      // swaying grass tufts on top of the ground strip
      var gy = H - 11;   // canvas sits on the hero's bottom edge; the ground strip is the last 10 art px
      ctx.fillStyle = '#3f9b3a';
      for (var b = 0; b < blades.length; b++) {
        var bl = blades[b], sway = Math.round(Math.sin(t * 1.6 + bl.ph) * 0.9);
        for (var k = 0; k < bl.h; k++) ctx.fillRect(bl.x + (k === bl.h - 1 ? sway : 0), gy - k, 1, 1);
      }
      // a small slime cube (own drawing) hops in from the left every few seconds
      if (!slime && !hunt && Math.random() < dt / SLIME_EVERY) slime = { x: -4, dir: 1, hop: 0 };
      if (slime) {
        slime.hop += dt * 2.2;
        var ph = slime.hop % 1, jump = Math.sin(Math.min(1, ph / 0.6) * Math.PI);
        if (ph < 0.6) slime.x += dt * 2.2 * 6 / 0.6 * 0.6;
        var sy = gy - 3 - Math.round(jump * 4), sx = slime.x | 0, squash = ph > 0.6 && ph < 0.75 ? 1 : 0;
        ctx.fillStyle = '#5fc94e'; ctx.fillRect(sx - squash, sy + squash, 4 + squash * 2, 4 - squash);
        ctx.fillStyle = '#8ef07c'; ctx.fillRect(sx - squash, sy + squash, 4 + squash * 2, 1);
        ctx.fillStyle = '#123d0f'; ctx.fillRect(sx + 1, sy + 1 + squash, 1, 1); ctx.fillRect(sx + 3, sy + 1 + squash, 1, 1);
        // Once the slime is a little way in, your character walks in from the right edge.
        if (skinReady && !hunt && slime.x >= W * HUNT_TRIGGER) {
          hunt = { x: W + 12, from: W + 12, target: 0, dist: 0, state: 'chase', age: 0, time: 0 };
        }
        if (!hunt && slime.x > W + 6) slime = null;
      }
      stepHunt(dt, gy);
      heroRaf = requestAnimationFrame(frame);
    }
    var heroRaf = 0;
    function setRun() {
      var want = visible && !document.hidden;
      if (want && !running) { running = true; last = 0; if (!t0) t0 = performance.now(); heroRaf = requestAnimationFrame(frame); }
      else if (!want) { running = false; cancelAnimationFrame(heroRaf); }
    }
    resize();
    window.addEventListener('load', resize);
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(resize, 150); });
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; setRun(); }).observe(hero);
    document.addEventListener('visibilitychange', setRun);
  }

  /* ---------- 3. hero screenshot: slight parallax on mouse move ---------- */
  var shot = document.querySelector('.shot');
  if (shot && hero && fine) {
    var tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * -14;
      ty = ((e.clientY - r.top) / r.height - 0.5) * -10;
      if (!raf) raf = requestAnimationFrame(step);
    });
    hero.addEventListener('pointerleave', function () { tx = ty = 0; if (!raf) raf = requestAnimationFrame(step); });
    function step() {
      cx += (tx - cx) * 0.12; cy += (ty - cy) * 0.12;
      shot.style.translate = cx.toFixed(2) + 'px ' + cy.toFixed(2) + 'px';
      raf = (Math.abs(tx - cx) > 0.05 || Math.abs(ty - cy) > 0.05) ? requestAnimationFrame(step) : 0;
    }
  }

  /* ---------- 4. plugin panels: small tilt toward the mouse ---------- */
  if (fine) {
    document.querySelectorAll('.plugin-visual').forEach(function (el) {
      el.addEventListener('transitionend', function (e) { if (e.target === el && el.classList.contains('in')) el.classList.add('ready'); });
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty('--ry', (x * 5).toFixed(2) + 'deg');
        el.style.setProperty('--rx', (-y * 4).toFixed(2) + 'deg');
      });
      el.addEventListener('pointerleave', function () { el.style.setProperty('--ry', '0deg'); el.style.setProperty('--rx', '0deg'); });
    });
  }

  /* ---------- 5. copy buttons: pop + XP-orb sparkle (own drawing) ---------- */
  var layer = null;
  document.querySelectorAll('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      btn.classList.remove('copied'); void btn.offsetWidth; btn.classList.add('copied');
      clearTimeout(btn._ct); btn._ct = setTimeout(function () { btn.classList.remove('copied'); }, 900);
      if (!layer) { layer = document.createElement('div'); layer.className = 'orbs'; layer.setAttribute('aria-hidden', 'true'); document.body.appendChild(layer); }
      var r = btn.getBoundingClientRect(), ox = r.left + r.width / 2, oy = r.top + r.height / 2;
      for (var i = 0; i < 12; i++) {
        var o = document.createElement('i');
        o.className = 'orb' + (i % 3 === 0 ? ' big' : '');
        o.style.left = ox + 'px'; o.style.top = oy + 'px';
        layer.appendChild(o);
        var ang = -Math.PI / 2 + (i / 11 - 0.5) * 2.6 + (Math.random() - 0.5) * 0.3;
        var dist = 50 + Math.random() * 60;
        var dx = Math.cos(ang) * dist, dy = Math.sin(ang) * dist;
        var anim = o.animate([
          { transform: 'translate(-50%,-50%) translate(0,0) scale(.4)', opacity: 1 },
          { transform: 'translate(-50%,-50%) translate(' + dx + 'px,' + dy + 'px) scale(1)', opacity: 1, offset: 0.55 },
          { transform: 'translate(-50%,-50%) translate(' + dx * 1.1 + 'px,' + (dy + 36) + 'px) scale(.6)', opacity: 0 }
        ], { duration: 700 + Math.random() * 250, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' });
        anim.onfinish = (function (el) { return function () { el.remove(); }; })(o);
      }
    });
  });
})();
