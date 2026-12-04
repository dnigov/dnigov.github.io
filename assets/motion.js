/* Site motion for dni.gov (runs after the page is shown).
   Everything here is decoration: with JavaScript off, or with "reduce motion"
   turned on in the device settings, no continuous motion runs.
   No libraries, no outside requests. */
(function () {
  'use strict';
  var root = document.documentElement;
  var mq = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  if (!('IntersectionObserver' in window)) return;
  var reduce = !!(mq && mq.matches);
  root.classList.add(reduce ? 'motion-reduced' : 'motion');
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

  // Reduced motion keeps only a short opacity reveal; no loops, tilt or sparkles.
  if (reduce) return;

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
    function resize() {
      var r = hero.getBoundingClientRect();
      W = Math.ceil(r.width / S); H = Math.ceil(r.height / S);
      cv.width = W; cv.height = H;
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
      // a small slime cube (own drawing) hops along the ground now and then
      if (!slime && Math.random() < dt / 9) slime = { x: -4, dir: 1, hop: 0 };
      if (slime) {
        slime.hop += dt * 2.2;
        var ph = slime.hop % 1, jump = Math.sin(Math.min(1, ph / 0.6) * Math.PI);
        if (ph < 0.6) slime.x += dt * 2.2 * 6 / 0.6 * 0.6;
        var sy = gy - 3 - Math.round(jump * 4), sx = slime.x | 0, squash = ph > 0.6 && ph < 0.75 ? 1 : 0;
        ctx.fillStyle = '#5fc94e'; ctx.fillRect(sx - squash, sy + squash, 4 + squash * 2, 4 - squash);
        ctx.fillStyle = '#8ef07c'; ctx.fillRect(sx - squash, sy + squash, 4 + squash * 2, 1);
        ctx.fillStyle = '#123d0f'; ctx.fillRect(sx + 1, sy + 1 + squash, 1, 1); ctx.fillRect(sx + 3, sy + 1 + squash, 1, 1);
        if (slime.x > W + 6) slime = null;
      }
      requestAnimationFrame(frame);
    }
    function setRun() {
      var want = visible && !document.hidden;
      if (want && !running) { running = true; last = 0; if (!t0) t0 = performance.now(); requestAnimationFrame(frame); }
      else if (!want) running = false;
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
