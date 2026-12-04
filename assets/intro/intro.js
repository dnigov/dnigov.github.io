/* dni.gov intro animation.
   Plays on each visit, skipped with any click, tap or key.
   With "reduce motion", shows a brief still scene without a flash. No sound, no outside requests.
   Everything is drawn here in code (own pixel art), except the player's look:
   that comes from assets/intro/skin.png, a normal 64x64 Minecraft-format
   skin file. Replace that one file with your own skin to play as yourself. */
(function () {
  'use strict';
  var SKIN_URL = 'assets/intro/skin.png';
  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.__dnigovIntro = true;

  var replay = document.querySelector('[data-replay-intro]');
  if (replay) {
    replay.hidden = false;
    replay.addEventListener('click', function (e) {
      e.preventDefault();
      window.scrollTo(0, 0);
      play();
    });
  }

  // ---- timeline (seconds) ----
  // walk in from the left edge, stop, raise the bow, shoot, hit, flash, site
  var T_POP = 0.05, T_STOP = 1.2, T_RAISE = 1.5, T_DRAW = 1.68, T_SHOT = 2.1, T_HIT = 2.5,
      T_FLASH = 3.2, T_PEAK = 3.75, T_END = 4.45;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sstep(a, b, t) { t = clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function rnd(seed) { return function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }

  var running = false;

  function play() {
    if (running) return;
    running = true;
    root.classList.remove('intro-reveal');
    root.classList.add('intro-on');

    var wrap = document.createElement('div');
    wrap.className = 'intro';
    var cv = document.createElement('canvas');
    cv.setAttribute('aria-hidden', 'true');
    var skipBtn = document.createElement('button');
    skipBtn.type = 'button';
    skipBtn.className = 'intro-skip';
    skipBtn.innerHTML = 'Skip <span aria-hidden="true">&#9654;</span>';
    skipBtn.setAttribute('aria-label', 'Skip intro');
    wrap.appendChild(cv);
    // boss bar (own drawing in CSS: label in the site's pixel font, segmented bar)
    var boss = document.createElement('div');
    boss.className = 'intro-boss';
    boss.setAttribute('aria-hidden', 'true');
    boss.innerHTML = '<span class="intro-boss-name">Ender Dragon</span><span class="intro-boss-bar"><i class="intro-boss-lag"></i><i class="intro-boss-hp"></i></span>';
    var bossHp = boss.querySelector('.intro-boss-hp'), bossLag = boss.querySelector('.intro-boss-lag'), bossHit = false;
    wrap.appendChild(boss);
    wrap.appendChild(skipBtn);
    document.body.appendChild(wrap);
    var ctx = cv.getContext('2d');
    var dcv = document.createElement('canvas'); dcv.width = 80; dcv.height = 64;
    var dctx = dcv.getContext('2d');

    var S, W, H, k, dk, pk, gy, px, cx, cy, rx, ry, bg, ground;
    var parts = [], trail = [], pillars = [];
    var start = 0, done = false, peaked = false, raf = 0, stillTimer = 0;
    // Also release the overlay if the skin request stalls rather than fails.
    var loadTimer = setTimeout(finish, 5000);

    function size() {
      var vw = window.innerWidth, vh = window.innerHeight;
      S = clamp(Math.round(Math.min(vw, vh) / 180), 2, 6);
      W = Math.ceil(vw / S); H = Math.ceil(vh / S);
      cv.width = W; cv.height = H;
      cv.style.width = W * S + 'px'; cv.style.height = H * S + 'px';
      k = Math.max(1, Math.round(Math.min(W, H * 1.2) / 100));
      dk = k;
      pk = H > W * 1.6 ? k + 1 : k;   // tall phone screens: bigger player
      gy = H - Math.max(8 * k, Math.round(H * 0.13));
      px = Math.max(Math.round(W * 0.2), 12 * k);
      cx = Math.round(W / 2);
      cy = Math.round(Math.max(H * (H > W * 1.6 ? 0.3 : 0.25), 18 * k));
      rx = Math.min(W * 0.22, 60 * k);
      ry = 7 * k;
      paintBackground();
      ctx.imageSmoothingEnabled = false;
    }

    // ---------- background: End-like sky, pillars, pale ground ----------
    function paintBackground() {
      var r = rnd(7);
      bg = document.createElement('canvas'); bg.width = W; bg.height = H;
      var b = bg.getContext('2d');
      var g = b.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#05030a'); g.addColorStop(0.7, '#120a1d'); g.addColorStop(1, '#1d1030');
      b.fillStyle = g; b.fillRect(0, 0, W, H);
      for (var i = 0; i < W * H / 260; i++) {
        var sx = Math.floor(r() * W), sy = Math.floor(r() * gy * 0.9), big = r() > 0.88;
        b.fillStyle = r() > 0.5 ? 'rgba(255,255,255,' + (0.35 + r() * 0.5) + ')' : 'rgba(200,170,255,' + (0.3 + r() * 0.5) + ')';
        b.fillRect(sx, sy, big ? 2 : 1, big ? 2 : 1);
      }
      // obsidian-like pillars (own drawing)
      var cols = [0.06, 0.3, 0.56, 0.78, 0.94];
      pillars = [];
      for (i = 0; i < cols.length; i++) {
        var w = (5 + Math.floor(r() * 3)) * k, h = Math.round(gy * (0.28 + r() * 0.3)), x = Math.round(cols[i] * W - w / 2);
        b.fillStyle = '#0d0913'; b.fillRect(x, gy - h, w, h);
        b.fillStyle = '#1c1428'; b.fillRect(x, gy - h, k, h);
        for (var y = gy - h + 2 * k; y < gy; y += 3 * k) {
          if (r() > 0.5) { b.fillStyle = '#2a1d3d'; b.fillRect(x + Math.floor(r() * (w - k)), y, k, k); }
        }
        b.fillStyle = '#3a2457'; b.fillRect(x, gy - h, w, k);
        pillars.push({ x: x + Math.floor(w / 2), y: gy - h, ph: r() * 6.28 });
      }
      ground = document.createElement('canvas'); ground.width = W; ground.height = H;
      var gd = ground.getContext('2d');
      var bs = 4 * k;
      for (var gx = 0; gx < W; gx += bs) {
        for (var yy = gy; yy < H; yy += bs) {
          var v = r();
          gd.fillStyle = yy === gy ? '#e6dfa8' : v > 0.66 ? '#cfc68a' : v > 0.33 ? '#c3ba7e' : '#b8ae73';
          gd.fillRect(gx, yy, bs, bs);
          if (r() > 0.6) { gd.fillStyle = '#a99f66'; gd.fillRect(gx + Math.floor(r() * 3) * k, yy + Math.floor(r() * 3) * k, k, k); }
        }
      }
      gd.fillStyle = '#f3edc0'; gd.fillRect(0, gy, W, k);
      var fade = gd.createLinearGradient(0, gy, 0, H);
      fade.addColorStop(0, 'rgba(18,10,29,0)'); fade.addColorStop(1, 'rgba(18,10,29,.55)');
      gd.fillStyle = fade; gd.fillRect(0, gy, W, H - gy);
    }

    // ---------- dragon (own pixel art, drawn from rectangles) ----------
    var D_BODY = '#1b1422', D_DARK = '#0e0a13', D_MID = '#2b2135', D_SPIKE = '#45365a',
        D_WING = '#241a2f', D_WING_FAR = '#150f1c', D_BONE = '#4a3a60', D_EYE = '#e08cff';
    var BODY = [
      [-10, -3, 19, 6, D_BODY], [-9, 2, 16, 1, D_MID], [-10, -3, 19, 1, D_MID],
      [8, -5, 4, 4, D_BODY], [11, -7, 4, 4, D_BODY],
      [14, -9, 8, 5, D_BODY], [21, -8, 6, 3, D_BODY], [15, -4, 10, 2, D_DARK],
      [15, -11, 2, 2, D_SPIKE], [19, -10, 1, 1, D_SPIKE], [26, -8, 1, 1, D_DARK],
      [4, 3, 2, 4, D_DARK], [4, 6, 3, 1, D_DARK], [-8, 3, 3, 5, D_DARK], [-8, 7, 4, 1, D_DARK],
      [-9, -4, 1, 1, D_SPIKE], [-6, -4, 1, 1, D_SPIKE], [-3, -4, 1, 1, D_SPIKE], [0, -4, 1, 1, D_SPIKE],
      [3, -4, 1, 1, D_SPIKE], [6, -4, 1, 1, D_SPIKE], [10, -6, 1, 1, D_SPIKE], [13, -8, 1, 1, D_SPIKE]
    ];
    function wing(c, s, flap, color, t) {
      // stepped wing: a bone from the shoulder, membrane hanging under it
      var L = 18, x0 = 2;
      for (var i = 0; i <= L; i++) {
        var f = i / L;
        var yb = -3 - flap * 15 * Math.sin(f * 1.6);
        var depth = Math.max(1, (1 - f) * 7 + 2.2 * Math.abs(Math.sin(i * 0.75)) * (1 - f * 0.4));
        c.fillStyle = color;
        yb = Math.round(yb);
        c.fillRect(x0 - i, yb, 1, Math.round(depth) + 1);
        c.fillStyle = D_BONE;
        c.fillRect(x0 - i, yb, 1, 1);
      }
    }
    function drawDragon(t, x, y, sc, face, hurt, alpha) {
      var u = dk * sc, c = ctx;
      ctx = dctx;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, 80, 64);
      ctx.translate(40, 32);
      var flapSpeed = t < T_HIT ? 2.2 : 2.2 * (1 - sstep(T_HIT, T_HIT + 0.5, t));
      var phase = t < T_HIT ? t * flapSpeed : T_HIT * 2.2 + (t - T_HIT) * flapSpeed;
      var flap = t < T_HIT + 0.5 ? Math.sin(phase * Math.PI * 2) : 0;
      if (t >= T_HIT) flap = flap * (1 - sstep(T_HIT, T_HIT + 0.6, t)) + 0.85 * sstep(T_HIT, T_HIT + 0.6, t);
      wing(ctx, 1, Math.sin((phase - 0.12) * Math.PI * 2) * (t < T_HIT ? 1 : 1 - sstep(T_HIT, T_HIT + 0.6, t)) + (t >= T_HIT ? 0.95 * sstep(T_HIT, T_HIT + 0.6, t) : 0), hurt ? '#4a1424' : D_WING_FAR, t);
      // tail with a wave
      for (var i = 0; i < 5; i++) {
        var w = 6 - i, h = Math.max(1, 4 - i), tx = -10 - (i + 1) * 5, ty = -1 + i * 0.6 + Math.round(Math.sin(t * 5 + i * 0.9) * (i * 0.6) + i * 0.6) - Math.round(i * 0.6);
        ctx.fillStyle = hurt ? '#5a1a2c' : D_BODY; ctx.fillRect(tx, ty, w, h);
        ctx.fillStyle = D_SPIKE; ctx.fillRect(tx + 1, ty - 1, 1, 1);
      }
      for (i = 0; i < BODY.length; i++) {
        var p = BODY[i];
        ctx.fillStyle = hurt ? (p[4] === D_DARK ? '#3d0f1c' : '#6e1f33') : p[4];
        ctx.fillRect(p[0], p[1], p[2], p[3]);
      }
      // eye glow
      ctx.fillStyle = 'rgba(224,140,255,.35)'; ctx.fillRect(17, -9, 4, 3);
      ctx.fillStyle = D_EYE; ctx.fillRect(18, -8, 2, 1);
      wing(ctx, 1, flap, hurt ? '#6e1f33' : D_WING, t);
      ctx = c;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(Math.round(x), Math.round(y));
      ctx.scale(u * face, u);
      ctx.drawImage(dcv, -40, -32);
      ctx.restore();
    }
    function dragonAt(t) {
      var w = Math.PI * 2 / 2.3;
      var a = Math.PI / 2 - w * T_HIT + w * Math.min(t, T_HIT);
      var x = cx + rx * Math.cos(a), y = cy + ry * Math.sin(a) + Math.sin(t * 4) * dk;
      var vx = -Math.sin(a);
      var face = clamp(vx * 3, -1, 1);
      if (Math.abs(face) < 0.18) face = face < 0 ? -0.18 : 0.18;
      var sc = 0.86 + 0.14 * Math.sin(a);
      if (t > T_HIT) {
        y = cy + ry + Math.sin(T_HIT * 4) * dk - sstep(T_HIT, T_PEAK, t) * 14 * dk;
        x += (Math.random() - 0.5) * dk * 1.2 * sstep(T_HIT + 0.15, T_HIT + 0.6, t);
        y += (Math.random() - 0.5) * dk * 1.2 * sstep(T_HIT + 0.15, T_HIT + 0.6, t);
      }
      return { x: x, y: y, face: face, sc: sc };
    }

    // ---------- player, built from the skin file ----------
    var skin = new Image(), legacy = false;
    function part(sx, sy, w, h, dx, dy) { ctx.drawImage(skin, sx, sy, w, h, dx, dy, w * k, h * k); }
    function aimAngle(fromX, fromY) { var d = dragonAt(T_HIT); return Math.atan2(d.y - fromY, d.x - fromX); }
    function playerTop(t) {
      return gy - 32 * k + Math.round(Math.sin((t - T_STOP) * 5) * 0.4 * k);
    }
    function drawPlayer(t) {
      if (t < T_STOP) { drawWalker(t); return null; }
      var top = playerTop(t), x = px;
      var shL = { x: x - 6 * k, y: top + 10 * k }, shR = { x: x + 6 * k, y: top + 10 * k };
      var aim = aimAngle(shR.x, shR.y);
      var raise = sstep(T_RAISE - 0.2, T_RAISE + 0.15, t);
      var pull = t < T_SHOT ? sstep(T_DRAW, T_SHOT - 0.08, t) : Math.max(0, 1 - (t - T_SHOT) * 10);
      var down = Math.PI / 2;
      var aR = down + (aim - down) * raise;
      // legs, body, head
      part(4, 20, 4, 12, x - 4 * k, top + 20 * k);
      if (legacy) { ctx.save(); ctx.translate(x + 4 * k, 0); ctx.scale(-1, 1); part(4, 20, 4, 12, 0, top + 20 * k); ctx.restore(); }
      else part(20, 52, 4, 12, x, top + 20 * k);
      part(20, 20, 8, 12, x - 4 * k, top + 8 * k);
      if (!legacy) { part(4, 36, 4, 12, x - 4 * k, top + 20 * k); part(4, 52, 4, 12, x, top + 20 * k); part(20, 36, 8, 12, x - 4 * k, top + 8 * k); }
      part(8, 8, 8, 8, x - 4 * k, top);
      part(40, 8, 8, 8, x - 4 * k, top);
      // bow arm (character's left arm, on the viewer's right)
      var hand = { x: shR.x + Math.cos(aR) * 9 * k, y: shR.y + Math.sin(aR) * 9 * k };
      var nock = { x: hand.x - Math.cos(aR) * (2 + pull * 6) * k, y: hand.y - Math.sin(aR) * (2 + pull * 6) * k };
      arm(shR, aR, legacy ? [44, 20] : [36, 52], legacy ? null : [52, 52], legacy);
      // bow (own pixel art)
      if (raise > 0.01) {
        var nx = -Math.sin(aR), ny = Math.cos(aR), bend = 2 + pull * 1.5;
        var tips = [];
        for (var s = -6; s <= 6; s++) {
          var f = s / 6, along = (1 - f * f) * bend;
          var bx = hand.x + nx * s * k + Math.cos(aR) * along * k, by = hand.y + ny * s * k + Math.sin(aR) * along * k;
          ctx.fillStyle = Math.abs(s) < 2 ? '#4a2f1a' : Math.abs(s) > 4 ? '#c9925a' : '#8a5a32';
          ctx.fillRect(Math.round(bx - k / 2), Math.round(by - k / 2), k, k);
          if (Math.abs(s) === 6) tips.push({ x: bx, y: by });
        }
        ctx.fillStyle = '#e9e3d0';
        line(tips[0].x, tips[0].y, nock.x, nock.y); line(tips[1].x, tips[1].y, nock.x, nock.y);
        if (t < T_SHOT && pull > 0.02) drawArrow(nock.x + Math.cos(aR) * 4 * k, nock.y + Math.sin(aR) * 4 * k, aR, 1);
      }
      // drawing arm (character's right arm) reaches for the string
      var aL = Math.atan2(nock.y - shL.y, nock.x - shL.x);
      aL = down + (aL - down) * raise;
      arm(shL, aL, [44, 20], legacy ? null : [44, 36], false);
      return { hand: hand, aim: aR };
    }
    function arm(sh, ang, base, over, mirror) {
      ctx.save();
      ctx.translate(Math.round(sh.x), Math.round(sh.y));
      ctx.rotate(ang - Math.PI / 2);
      if (mirror) ctx.scale(-1, 1);
      ctx.drawImage(skin, base[0], base[1], 4, 12, -2 * k, -2 * k, 4 * k, 12 * k);
      if (over) ctx.drawImage(skin, over[0], over[1], 4, 12, -2 * k, -2 * k, 4 * k, 12 * k);
      ctx.restore();
    }
    function line(x0, y0, x1, y1) {
      var n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0;
      for (var i = 0; i <= n; i++) ctx.fillRect(Math.round(x0 + (x1 - x0) * i / (n || 1)), Math.round(y0 + (y1 - y0) * i / (n || 1)), 1, 1);
    }
    function drawArrow(x, y, a, alpha) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(Math.round(x), Math.round(y));
      ctx.rotate(a);
      ctx.fillStyle = '#9b7447'; ctx.fillRect(-8 * k, -k / 2, 8 * k, k);
      ctx.fillStyle = '#dfe6ea'; ctx.fillRect(0, -k, k, 2 * k); ctx.fillRect(k, -k / 2, k, k);
      ctx.fillStyle = '#f2f2f2'; ctx.fillRect(-8 * k, -1.5 * k, 2 * k, k); ctx.fillRect(-8 * k, 0.5 * k, 2 * k, k);
      ctx.restore();
    }

    // ---------- end crystals on the pillars (own drawing) ----------
    function crystalPos(c, t) { return { x: c.x, y: c.y - 11 * k + Math.round(Math.sin(t * 3 + c.ph) * 1.5 * k) }; }
    function drawCrystals(t, d) {
      for (var i = 0; i < pillars.length; i++) {
        var c = pillars[i], bx = c.x - 3 * k, by = c.y - 2 * k;
        // dark base block with a small fire on it
        ctx.fillStyle = '#2a2730'; ctx.fillRect(bx, by, 6 * k, 2 * k);
        ctx.fillStyle = '#45414e'; ctx.fillRect(bx, by, 6 * k, Math.max(1, k >> 1));
        ctx.fillStyle = '#17151b'; ctx.fillRect(bx + k, by + k, k, k); ctx.fillRect(bx + 4 * k, by + k, k, k);
        if (c.gone) continue;
        var fl = Math.floor(t * 12 + i * 3);
        for (var f = 0; f < 4; f++) {
          var fh = (1 + ((fl + f * 7) % 3)) * k;
          ctx.fillStyle = f % 2 ? '#ffb347' : '#ff7a2e';
          ctx.fillRect(bx + k + f * k, by - fh, k, fh);
          ctx.fillStyle = '#ffe08a'; ctx.fillRect(bx + k + f * k, by - fh, k, Math.max(1, k >> 1));
        }
        var p = crystalPos(c, t);
        // healing beam to the dragon until it is hit
        if (d && t < T_HIT) {
          ctx.globalAlpha = 0.22 + 0.1 * Math.sin(t * 9 + i);
          ctx.fillStyle = '#f0a8ff'; line(p.x, p.y, d.x, d.y + 2 * k);
          ctx.globalAlpha = 1;
        }
        var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 9 * k);
        g.addColorStop(0, 'rgba(255,120,220,.45)'); g.addColorStop(1, 'rgba(255,120,220,0)');
        ctx.fillStyle = g; ctx.fillRect(p.x - 9 * k, p.y - 9 * k, 18 * k, 18 * k);
        // two glass frames spinning around the core (fake 3D: width follows cos)
        cube(p.x, p.y, 7 * k, t * 2.2 + c.ph, 'rgba(232,214,255,.85)');
        cube(p.x, p.y, 5 * k, -t * 3 + c.ph, 'rgba(255,190,245,.9)');
        var cw = Math.max(2, Math.round(3 * k * (0.6 + 0.4 * Math.abs(Math.cos(t * 4 + c.ph)))));
        ctx.fillStyle = '#ff4fc8'; ctx.fillRect(p.x - (cw >> 1), p.y - Math.round(1.5 * k), cw, 3 * k);
        ctx.fillStyle = '#ffc2f0'; ctx.fillRect(p.x - (cw >> 1), p.y - Math.round(1.5 * k), Math.max(1, cw >> 1), k);
      }
    }
    function cube(x, y, s, a, col) {
      var w = Math.max(k, Math.round(s * (0.35 + 0.65 * Math.abs(Math.cos(a))))), h = s;
      var l = Math.round(x - w / 2), tp = Math.round(y - h / 2), th = Math.max(1, k >> 1) || 1;
      ctx.fillStyle = col;
      ctx.fillRect(l, tp, w, th); ctx.fillRect(l, tp + h - th, w, th);
      ctx.fillRect(l, tp, th, h); ctx.fillRect(l + w - th, tp, th, h);
    }
    function popCrystals(t) {
      for (var i = 0; i < pillars.length; i++) {
        var c = pillars[i];
        if (c.gone || t < T_HIT + 0.2 + i * 0.08) continue;
        c.gone = true;
        var p = crystalPos(c, t);
        burst(p.x, p.y, 14, ['#ffffff', '#ff9be8', '#ff4fc8', '#ffb347'], 45 * k, 10 * k, 0.6, 40);
      }
    }

    // ---------- walking in (side view, built from the same skin) ----------
    function walkX(t) {
      var u = clamp((t - T_POP) / (T_STOP - T_POP), 0, 1), x0 = -8 * k;
      return { x: Math.round(x0 + (px - x0) * (1 - (1 - u) * (1 - u))), u: u, x0: x0 };
    }
    function limb(sx, sy, ox, oy, pivX, pivY, ang, dy) {
      ctx.save();
      ctx.translate(Math.round(pivX), Math.round(pivY));
      ctx.rotate(ang);
      ctx.drawImage(skin, sx, sy, 4, 12, -2 * k, dy, 4 * k, 12 * k);
      if (ox !== null) ctx.drawImage(skin, ox, oy, 4, 12, -2 * k, dy, 4 * k, 12 * k);
      ctx.restore();
    }
    function drawWalker(t) {
      var w = walkX(t), x = w.x;
      var dist = x - w.x0, ph = dist / (2.1 * k);
      var amp = 0.62 * Math.min(1, (1 - w.u) * 2.4);
      var sw = Math.sin(ph) * amp;
      var top = gy - 32 * k - Math.round(Math.abs(Math.cos(ph)) * amp * 0.9 * k);
      var hipY = top + 20 * k, shY = top + 10 * k;
      // far limbs first, a little darker
      ctx.filter = 'brightness(0.62)';
      limb(legacy ? 0 : 16, legacy ? 20 : 52, legacy ? null : 0, 52, x, hipY, -sw, 0);
      limb(legacy ? 40 : 32, legacy ? 20 : 52, legacy ? null : 48, 52, x, shY, sw * 0.9, -2 * k);
      ctx.filter = 'none';
      limb(0, 20, legacy ? null : 0, 36, x, hipY, sw, 0);
      ctx.drawImage(skin, 16, 20, 4, 12, x - 2 * k, top + 8 * k, 4 * k, 12 * k);
      if (!legacy) ctx.drawImage(skin, 16, 36, 4, 12, x - 2 * k, top + 8 * k, 4 * k, 12 * k);
      ctx.drawImage(skin, 0, 8, 8, 8, x - 4 * k, top, 8 * k, 8 * k);
      ctx.drawImage(skin, 32, 8, 8, 8, x - 4 * k, top, 8 * k, 8 * k);
      limb(40, 20, legacy ? null : 40, 36, x, shY, -sw * 0.9, -2 * k);
      return x;
    }

    // ---------- particles ----------
    function burst(x, y, n, colors, speed, up, life, grav) {
      for (var i = 0; i < n; i++) {
        var a = Math.random() * Math.PI * 2, v = speed * (0.4 + Math.random() * 0.8);
        parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, life: life * (0.6 + Math.random() * 0.6), age: 0,
          g: grav || 0, c: colors[(Math.random() * colors.length) | 0], s: Math.random() > 0.7 ? 2 : 1 });
      }
    }
    var lastT = 0, popped = false, hit = false;
    var shotFrom = null, shotTo = null, shotAim = 0;

    function frame(now) {
      if (done) return;
      if (!start) start = now;
      var t = (now - start) / 1000, dt = Math.min(0.05, t - lastT); lastT = t;
      if (t >= T_PEAK && !peaked) reveal();
      if (t >= T_FLASH + 0.25) skipBtn.hidden = true;
      if (t >= T_END) { finish(); return; }
      // boss bar: fades in with the dragon, full while it circles, drains fast on the hit, gone by the flash
      var hp = 1 - sstep(T_HIT, T_HIT + 0.35, t);
      bossHp.style.transform = 'scaleX(' + hp.toFixed(3) + ')';
      bossLag.style.transform = 'scaleX(' + (1 - sstep(T_HIT + 0.15, T_HIT + 0.6, t)).toFixed(3) + ')';
      boss.style.opacity = (sstep(0, 0.3, t) * (1 - sstep(T_FLASH - 0.3, T_FLASH, t))).toFixed(3);
      if (t >= T_HIT && !bossHit) { bossHit = true; boss.classList.add('hit'); }

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      if (t < T_PEAK) {
        var shake = t > T_HIT && t < T_HIT + 0.25 ? Math.round((Math.random() - 0.5) * 2 * k) : 0;
        ctx.clearRect(0, 0, W, H);
        ctx.translate(shake, 0);
        ctx.drawImage(bg, 0, 0);
        var d = dragonAt(t);
        var fadeD = 1 - sstep(T_PEAK - 0.35, T_PEAK, t);
        // glow under the dragon while it dies
        if (t > T_HIT) {
          var gr = (8 + sstep(T_HIT, T_PEAK, t) * 60) * k;
          var g = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, gr);
          g.addColorStop(0, 'rgba(240,200,255,' + (0.55 * sstep(T_HIT, T_HIT + 0.4, t)) + ')'); g.addColorStop(1, 'rgba(160,80,255,0)');
          ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        }
        if (t > T_HIT) popCrystals(t);
        drawCrystals(t, d);
        drawDragon(t, d.x, d.y, d.sc, d.face, t > T_HIT && t < T_HIT + 0.22, fadeD);
        var k1 = k; k = pk; var lx = t < T_STOP ? walkX(t).x : px; k = k1;
        var lg = ctx.createRadialGradient(lx, gy - 14 * pk, 0, lx, gy - 14 * pk, 34 * pk);
        lg.addColorStop(0, 'rgba(170,130,240,' + (0.22 * sstep(T_POP, T_POP + 0.5, t)) + ')'); lg.addColorStop(1, 'rgba(170,130,240,0)');
        ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H);
        var k0 = k; k = pk;
        var pl = drawPlayer(t);
        k = k0;
        ctx.drawImage(ground, 0, 0);
        if (t >= T_STOP - 0.05 && !popped) { popped = true; burst(px + 3 * pk, gy, 6, ['#e6dfa8', '#cfc68a', '#fff7cf'], 22 * k, 10 * k, 0.4, 90); }
        if (pl && t >= T_SHOT && !shotFrom) {
          shotFrom = { x: pl.hand.x, y: pl.hand.y }; shotAim = pl.aim;
          var dd = dragonAt(T_HIT); shotTo = { x: dd.x + 4 * k * dd.face, y: dd.y };
          burst(shotFrom.x, shotFrom.y, 6, ['#ffffff', '#e9e3d0'], 25 * k, 0, 0.25);
        }
        if (shotFrom && t < T_HIT) {
          var u = clamp((t - T_SHOT) / (T_HIT - T_SHOT), 0, 1), e = u * (0.75 + 0.25 * u);
          var dx = shotTo.x - shotFrom.x, dy = shotTo.y - shotFrom.y, dist = Math.sqrt(dx * dx + dy * dy);
          var nx = dy / dist, ny = -dx / dist, arc = Math.sin(Math.PI * e) * dist * 0.08;
          if (nx * 0 + ny > 0) { nx = -nx; ny = -ny; }
          var ax = shotFrom.x + dx * e + nx * arc, ay = shotFrom.y + dy * e + ny * arc;
          var e2 = Math.min(1, e + 0.02), bx = shotFrom.x + dx * e2 + nx * Math.sin(Math.PI * e2) * dist * 0.08, by = shotFrom.y + dy * e2 + ny * Math.sin(Math.PI * e2) * dist * 0.08;
          trail.push({ x: ax, y: ay, age: 0 });
          drawArrow(ax, ay, Math.atan2(by - ay, bx - ax), 1);
        }
        for (var i = trail.length - 1; i >= 0; i--) {
          var tr = trail[i]; tr.age += dt;
          if (tr.age > 0.35) { trail.splice(i, 1); continue; }
          ctx.fillStyle = 'rgba(255,255,255,' + (0.7 * (1 - tr.age / 0.35)) + ')';
          ctx.fillRect(Math.round(tr.x), Math.round(tr.y), k, k);
        }
        if (t >= T_HIT && !hit) {
          hit = true;
          burst(d.x, d.y, 36, ['#ffffff', '#f1c9ff', '#c98cff', '#8f4cff'], 70 * k, 10 * k, 0.9, 20);
        }
        if (t > T_HIT + 0.2 && Math.random() < 0.9) burst(d.x, d.y, 2, ['#f1c9ff', '#b072ff', '#ffffff'], 30 * k, 25 * k, 1.1, -8);
        // beams of light bursting out of the dragon
        if (t > T_HIT + 0.12) {
          ctx.globalCompositeOperation = 'lighter';
          var N = 11, reach = Math.sqrt(W * W + H * H);
          for (i = 0; i < N; i++) {
            var st = T_HIT + 0.12 + i * 0.07;
            if (t < st) continue;
            var len = Math.min(reach, (t - st) * reach * 1.6);
            var ang = i * 2.399 + (t - T_HIT) * 0.5, wdt = 0.035 + 0.05 * sstep(st, T_PEAK, t) + (i % 3) * 0.012;
            ctx.fillStyle = i % 2 ? 'rgba(255,236,255,.5)' : 'rgba(196,130,255,.45)';
            ctx.beginPath();
            ctx.moveTo(d.x, d.y);
            ctx.lineTo(d.x + Math.cos(ang - wdt) * len, d.y + Math.sin(ang - wdt) * len);
            ctx.lineTo(d.x + Math.cos(ang + wdt) * len, d.y + Math.sin(ang + wdt) * len);
            ctx.closePath(); ctx.fill();
          }
          ctx.globalCompositeOperation = 'source-over';
        }
        stepParticles(dt);
        // one smooth flash: ramps up once, then fades over the real site
        var f = sstep(T_FLASH, T_PEAK, t);
        if (f > 0) { flash(d.x, d.y, f * f); }
      } else {
        ctx.clearRect(0, 0, W, H);
        flash(cx, cy, 1 - sstep(T_PEAK + 0.05, T_END, t));
      }
      raf = requestAnimationFrame(frame);
    }
    var lastFlashPos = null;
    function flash(x, y, a) {
      if (!lastFlashPos || !peaked) lastFlashPos = { x: x, y: y };
      var g = ctx.createRadialGradient(lastFlashPos.x, lastFlashPos.y, 0, lastFlashPos.x, lastFlashPos.y, Math.max(W, H) * 1.1);
      g.addColorStop(0, 'rgba(255,255,255,' + a + ')');
      g.addColorStop(0.45, 'rgba(246,232,255,' + a + ')');
      g.addColorStop(1, 'rgba(214,176,255,' + a + ')');
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    function stepParticles(dt) {
      for (var i = parts.length - 1; i >= 0; i--) {
        var p = parts[i]; p.age += dt;
        if (p.age > p.life) { parts.splice(i, 1); continue; }
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * k * dt;
        ctx.globalAlpha = 1 - p.age / p.life;
        ctx.fillStyle = p.c; ctx.fillRect(Math.round(p.x), Math.round(p.y), p.s * k, p.s * k);
      }
      ctx.globalAlpha = 1;
    }

    function reveal() {
      if (peaked) return;
      peaked = true;
      root.classList.remove('intro-on');
      if (!reduce) root.classList.add('intro-reveal');
      skipBtn.hidden = true;
    }
    function finish() {
      if (done) return;
      done = true;
      cancelAnimationFrame(raf);
      reveal();
      off();
      wrap.parentNode && wrap.parentNode.removeChild(wrap);
      running = false;
    }
    function skip(e) {
      if (done) return;
      if (e && e.type === 'keydown' && (e.ctrlKey || e.metaKey || e.altKey)) return;
      if (e && e.type === 'pointerdown') e.preventDefault();
      reveal();
      done = true;
      cancelAnimationFrame(raf);
      off();
      wrap.classList.add('intro-out');
      setTimeout(function () { wrap.parentNode && wrap.parentNode.removeChild(wrap); running = false; }, 260);
    }
    function onResize() { size(); if (reduce && begun) drawStill(); }
    function off() {
      clearTimeout(stillTimer);
      clearTimeout(loadTimer);
      window.removeEventListener('keydown', skip, true);
      window.removeEventListener('wheel', skip, true);
      wrap.removeEventListener('pointerdown', skip);
      window.removeEventListener('resize', onResize);
    }
    window.addEventListener('keydown', skip, true);
    window.addEventListener('wheel', skip, { capture: true, passive: true });
    wrap.addEventListener('pointerdown', skip);
    window.addEventListener('resize', onResize);

    size();
    var begun = false;
    // One frame of the existing artwork; no movement, shake, particles or flash.
    function drawStill() {
      ctx.drawImage(bg, 0, 0);
      var t = T_DRAW, d = dragonAt(t);
      drawCrystals(t, d);
      drawDragon(t, d.x, d.y, d.sc, d.face, false, 1);
      var k0 = k; k = pk; drawPlayer(t); k = k0;
      ctx.drawImage(ground, 0, 0);
      boss.style.opacity = '1';
    }
    function begin() {
      if (begun || done) return;
      begun = true;
      clearTimeout(loadTimer);
      if (reduce) {
        drawStill();
        stillTimer = setTimeout(finish, 1200);
      } else {
        ctx.drawImage(bg, 0, 0);
        ctx.drawImage(ground, 0, 0);
        raf = requestAnimationFrame(frame);
      }
    }
    skin.onload = function () { legacy = skin.naturalHeight === 32; begin(); };
    skin.onerror = function () { finish(); };
    skin.src = SKIN_URL;
    if (skin.complete && skin.naturalWidth) skin.onload();
  }

  // Initialise timeline and running state before the first play, just like Replay.
  if (root.classList.contains('intro-on')) play();
})();
