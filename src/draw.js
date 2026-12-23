// Angry Nerds drawing: backgrounds, birds, bugs, blocks, effects and the in-canvas HUD.
// Works on any 2D canvas context in the game's 1200x640 world units.
var Draw = (function () {
  'use strict';
  var W = 1200, H = 640, G = 580;
  var make = null;            // canvas factory, set by init
  var cx = null;              // current context
  var tick = 0;
  var FONT = '"Baloo 2", "Trebuchet MS", system-ui, sans-serif';

  function init(factory) { make = factory; }
  function rr(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r);
    cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath();
  }
  function circ(x, y, r) { cx.beginPath(); cx.arc(x, y, r, 0, Math.PI * 2); }
  function hash(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  // ================= world themes =================
  // Ten outdoor worlds. Each paints a sky layer and a land layer once (cached),
  // and animates clouds, water, weather and other small touches every frame.
  var SPINES = ['#ef4444', '#0ea5e9', '#f59e0b', '#10b981', '#8b5cf6', '#ec4899', '#14b8a6'];
  function grad(y0, y1, stops) { var g = cx.createLinearGradient(0, y0, 0, y1); stops.forEach(function (s, i) { g.addColorStop(i / (stops.length - 1), s); }); return g; }
  function skyFill(stops) { cx.fillStyle = grad(0, G, stops); cx.fillRect(0, 0, W, H); }
  function sun(x, y, r, core, glow, gr) {
    var g = cx.createRadialGradient(x, y, r * .5, x, y, gr || r * 4);
    g.addColorStop(0, glow); g.addColorStop(1, glow.replace(/[\d.]+\)$/, '0)'));
    cx.fillStyle = g; cx.fillRect(x - (gr || r * 4), y - (gr || r * 4), (gr || r * 4) * 2, (gr || r * 4) * 2);
    cx.fillStyle = core; circ(x, y, r); cx.fill();
  }
  function ridge(base, amp, seed, step, col, sharp) {
    cx.fillStyle = col; cx.beginPath(); cx.moveTo(0, H);
    for (var x = 0; x <= W + step; x += step) {
      var y = base - amp * (.55 + .45 * Math.sin(x / 170 + seed)) * (sharp ? Math.abs(Math.sin(x / 95 + seed * 2)) * .7 + .3 : 1) - amp * .25 * Math.sin(x / 47 + seed * 3);
      cx.lineTo(x, y);
    }
    cx.lineTo(W, H); cx.closePath(); cx.fill();
  }
  function peaks(list, col, snow, shade) {
    list.forEach(function (p) {
      var x = p[0], top = p[1], hw = p[2], base = p[3] || G;
      cx.fillStyle = col; cx.beginPath(); cx.moveTo(x - hw, base); cx.lineTo(x - hw * .25, top + (base - top) * .3); cx.lineTo(x, top); cx.lineTo(x + hw * .3, top + (base - top) * .35); cx.lineTo(x + hw, base); cx.fill();
      if (shade) { cx.fillStyle = shade; cx.beginPath(); cx.moveTo(x, top); cx.lineTo(x + hw * .3, top + (base - top) * .35); cx.lineTo(x + hw, base); cx.lineTo(x + hw * .1, base); cx.fill(); }
      if (snow) {
        var sy = top + (base - top) * .28;
        cx.fillStyle = snow; cx.beginPath(); cx.moveTo(x, top); cx.lineTo(x - hw * .2, sy); cx.lineTo(x - hw * .1, sy - 8); cx.lineTo(x, sy + 4); cx.lineTo(x + hw * .1, sy - 6); cx.lineTo(x + hw * .22, sy); cx.closePath(); cx.fill();
      }
    });
  }
  function hills(base, amp, seed, col) {
    cx.fillStyle = col; cx.beginPath(); cx.moveTo(0, H);
    for (var x = 0; x <= W; x += 20) cx.lineTo(x, base - amp * (.5 + .5 * Math.sin(x / 210 + seed)) - amp * .2 * Math.sin(x / 80 + seed * 2));
    cx.lineTo(W, H); cx.fill();
  }
  function roundTree(x, y, s, leaf) {
    leaf = leaf || ['#2e8b3e', '#37a04a', '#46b85a', '#6fd07a'];
    cx.save(); cx.translate(x, y); cx.scale(s, s);
    cx.fillStyle = '#6b4423'; cx.fillRect(-8, -90, 16, 90);
    [[0, -125, 46, 0], [-26, -100, 34, 1], [26, -103, 36, 1], [0, -145, 30, 2], [-12, -152, 12, 3]].forEach(function (c) { cx.fillStyle = leaf[c[3]]; circ(c[0], c[1], c[2]); cx.fill(); });
    cx.restore();
  }
  function pine(x, y, s, col, snow) {
    cx.save(); cx.translate(x, y); cx.scale(s, s);
    cx.fillStyle = '#5b3a1e'; cx.fillRect(-6, -24, 12, 24);
    for (var i = 0; i < 4; i++) {
      var w2 = 46 - i * 9, yb = -18 - i * 30;
      cx.fillStyle = col; cx.beginPath(); cx.moveTo(-w2, yb); cx.lineTo(0, yb - 52); cx.lineTo(w2, yb); cx.fill();
      if (snow) { cx.fillStyle = snow; cx.beginPath(); cx.moveTo(-w2 * .55, yb - 20); cx.lineTo(0, yb - 52); cx.lineTo(w2 * .55, yb - 20); cx.quadraticCurveTo(0, yb - 28, -w2 * .55, yb - 20); cx.fill(); }
    }
    cx.restore();
  }
  function palm(x, y, s, lean) {
    cx.save(); cx.translate(x, y); cx.scale(s, s);
    cx.strokeStyle = '#8b5a2b'; cx.lineWidth = 14; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(0, 0); cx.quadraticCurveTo(lean * 30, -90, lean * 20, -170); cx.stroke();
    cx.strokeStyle = '#a0703a'; cx.lineWidth = 3; for (var i = 1; i < 9; i++) { var t = i / 9, px = lean * 30 * 2 * t * (1 - t) + lean * 20 * t * t, py = -170 * t - 90 * 2 * t * (1 - t) * 0; cx.beginPath(); cx.moveTo(px - 7, -i * 19); cx.lineTo(px + 7, -i * 19 + 4); cx.stroke(); }
    cx.translate(lean * 20, -170);
    [-2.6, -2, -1.3, -.6, 0, .5].forEach(function (a, k) {
      cx.save(); cx.rotate(a); cx.fillStyle = k % 2 ? '#2f9e44' : '#37b24d';
      cx.beginPath(); cx.moveTo(0, 0); cx.quadraticCurveTo(45, -22, 92, 10); cx.quadraticCurveTo(45, -4, 0, 0); cx.fill(); cx.restore();
    });
    cx.fillStyle = '#7a4a1e'; circ(-6, 6, 7); cx.fill(); circ(6, 8, 7); cx.fill();
    cx.restore();
  }
  function cactus(x, y, s) {
    cx.save(); cx.translate(x, y); cx.scale(s, s); cx.fillStyle = '#3f9b4a'; cx.strokeStyle = '#2b6e34'; cx.lineWidth = 3;
    rr(-12, -110, 24, 110, 12); cx.fill(); cx.stroke();
    rr(-40, -78, 18, 46, 9); cx.fill(); cx.stroke(); rr(-40, -42, 34, 16, 8); cx.fill();
    rr(22, -92, 18, 52, 9); cx.fill(); cx.stroke(); rr(6, -52, 34, 16, 8); cx.fill();
    cx.fillStyle = '#f472b6'; circ(0, -112, 6); cx.fill();
    cx.restore();
  }
  function acacia(x, y, s, col) {
    cx.save(); cx.translate(x, y); cx.scale(s, s); cx.fillStyle = col; cx.strokeStyle = col; cx.lineWidth = 9; cx.lineCap = 'round';
    cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(4, -80); cx.lineTo(-40, -120); cx.moveTo(4, -80); cx.lineTo(44, -122); cx.moveTo(4, -80); cx.lineTo(6, -125); cx.stroke();
    cx.beginPath(); cx.ellipse(0, -132, 95, 20, 0, 0, Math.PI * 2); cx.fill(); cx.beginPath(); cx.ellipse(-30, -142, 50, 14, 0, 0, Math.PI * 2); cx.fill(); cx.beginPath(); cx.ellipse(36, -140, 46, 13, 0, 0, Math.PI * 2); cx.fill();
    cx.restore();
  }
  function flowers(n, cols, seed) {
    for (var i = 0; i < n; i++) {
      var x = hash(i + seed) * W, y = G + 4 + hash(i * 3 + seed) * 18;
      cx.strokeStyle = '#2f7d32'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x, y - 10); cx.stroke();
      cx.fillStyle = cols[i % cols.length]; for (var k = 0; k < 5; k++) { circ(x + Math.cos(k * 1.26) * 3.5, y - 12 + Math.sin(k * 1.26) * 3.5, 2.6); cx.fill(); }
      cx.fillStyle = '#fde047'; circ(x, y - 12, 2); cx.fill();
    }
  }
  function grassGround(top, low, dirt, tuft, seed) {
    cx.fillStyle = grad(G, H, [top, low]); cx.fillRect(0, G, W, H - G);
    cx.fillStyle = dirt; cx.fillRect(0, G + 28, W, H);
    cx.fillStyle = 'rgba(0,0,0,.12)'; for (var x = 0; x < W; x += 46) { rr(x + ((x / 46) % 2) * 12, G + 36 + ((x * 7) % 18), 26, 9, 4); cx.fill(); }
    if (tuft) { cx.fillStyle = tuft; for (var i = 0; i < 80; i++) { var tx = i * 15 + hash(i + seed) * 8, th = 6 + hash(i * 7 + seed) * 9; cx.beginPath(); cx.moveTo(tx, G + 3); cx.lineTo(tx + 4, G - th); cx.lineTo(tx + 8, G + 3); cx.fill(); } }
  }
  function sandGround(top, low, ripple) {
    cx.fillStyle = grad(G - 6, H, [top, low]); cx.beginPath(); cx.moveTo(0, G + 2);
    for (var x = 0; x <= W; x += 40) cx.lineTo(x, G - 2 + Math.sin(x / 60) * 3); cx.lineTo(W, H); cx.lineTo(0, H); cx.fill();
    cx.strokeStyle = ripple; cx.lineWidth = 2; for (var y = G + 14; y < H; y += 14) { cx.beginPath(); for (x = 0; x <= W; x += 30) cx.lineTo(x, y + Math.sin(x / 40 + y) * 3); cx.stroke(); }
  }
  function water(y0, y1, cols) {
    cx.fillStyle = grad(y0, y1, cols); cx.fillRect(0, y0, W, y1 - y0);
    cx.fillStyle = 'rgba(255,255,255,.35)'; for (var i = 0; i < 40; i++) cx.fillRect(hash(i * 5 + y0) * W, y0 + 6 + hash(i * 9) * (y1 - y0 - 10), 20 + hash(i) * 40, 2);
  }

  // Cloud sprites, drawn once per color and reused
  var cloudSprites = {};
  function cloudSprite(tint, shade, k) {
    var key = tint + shade + k;
    if (cloudSprites[key]) return cloudSprites[key];
    var c = make(320, 150), saved = cx; cx = c.getContext('2d');
    var puffs = [[62, 92, 38], [112, 70, 52], [176, 62, 58], [236, 84, 44], [272, 102, 28], [44, 108, 24], [96, 106, 30], [150, 100, 36], [206, 104, 32], [250, 110, 22]];
    if (k % 2) puffs = puffs.map(function (p) { return [320 - p[0], p[1], p[2] * .9]; });
    // one smooth silhouette: all puffs filled together, light on top and soft shade underneath
    var g = cx.createLinearGradient(0, 10, 0, 140); g.addColorStop(0, tint); g.addColorStop(.55, tint); g.addColorStop(1, shade);
    cx.fillStyle = g; cx.beginPath(); puffs.forEach(function (p) { cx.moveTo(p[0] + p[2], p[1]); cx.arc(p[0], p[1], p[2], 0, Math.PI * 2); }); cx.fill();
    cx.fillStyle = 'rgba(255,255,255,.35)'; puffs.slice(0, 4).forEach(function (p) { cx.beginPath(); cx.ellipse(p[0] - p[2] * .2, p[1] - p[2] * .45, p[2] * .5, p[2] * .25, 0, 0, Math.PI * 2); cx.fill(); });
    cx = saved; cloudSprites[key] = c; return c;
  }
  var cloudSets = {};
  function clouds(world) {
    var cfg = WORLDS[world].clouds;
    var set = cloudSets[world];
    if (!set) {
      set = cloudSets[world] = [];
      for (var i = 0; i < cfg.n; i++) {
        var far = i < cfg.n / 2;
        set.push({ x: hash(i * 11 + world) * (W + 300) - 150, y: (far ? 40 : 70) + hash(i * 17 + world) * (far ? 120 : 140), s: far ? .45 + hash(i) * .25 : .75 + hash(i + 3) * .45, v: far ? .12 + hash(i * 5) * .08 : .28 + hash(i * 7) * .18, a: far ? cfg.a * .7 : cfg.a, k: i });
      }
      set.sort(function (p, q) { return p.s - q.s; });
    }
    set.forEach(function (c) {
      c.x += c.v; if (c.x > W + 40) c.x = -320 * c.s - 40;
      cx.globalAlpha = c.a; cx.drawImage(cloudSprite(cfg.tint, cfg.shade, c.k), c.x, c.y, 320 * c.s, 150 * c.s);
    });
    cx.globalAlpha = 1;
  }

  // falling things: leaves, snow, petals, fireflies
  var flakes = [];
  function fall(world, n, kind) {
    if (flakes.world !== world) { flakes = []; flakes.world = world; for (var i = 0; i < n; i++) flakes.push({ x: hash(i * 3) * W, y: hash(i * 7) * H, s: .5 + hash(i * 13), p: hash(i) * 6.28 }); }
    flakes.forEach(function (f, i) {
      if (kind === 'snow') { f.y += .6 + f.s * .6; f.x += Math.sin(tick / 40 + f.p) * .5; cx.fillStyle = 'rgba(255,255,255,.85)'; circ(f.x, f.y, 1.5 + f.s * 1.6); cx.fill(); }
      else if (kind === 'leaf') {
        f.y += .5 + f.s * .5; f.x += Math.sin(tick / 30 + f.p) * 1.1 + .3;
        cx.save(); cx.translate(f.x, f.y); cx.rotate(tick / 25 + f.p); cx.fillStyle = ['#f97316', '#dc2626', '#facc15', '#ea580c'][i % 4];
        cx.beginPath(); cx.ellipse(0, 0, 6, 3, 0, 0, Math.PI * 2); cx.fill(); cx.restore();
      } else if (kind === 'firefly') {
        f.x += Math.sin(tick / 50 + f.p) * .5; f.y += Math.cos(tick / 60 + f.p) * .35 - .05;
        var a = .3 + .5 * Math.abs(Math.sin(tick / 30 + f.p));
        var g = cx.createRadialGradient(f.x, f.y, 0, f.x, f.y, 9); g.addColorStop(0, 'rgba(255,250,180,' + a + ')'); g.addColorStop(1, 'rgba(255,250,180,0)');
        cx.fillStyle = g; circ(f.x, f.y, 9); cx.fill();
        if (f.y < 220) f.y = 560;
      } else if (kind === 'petal') {
        f.y += .35 + f.s * .3; f.x += Math.sin(tick / 35 + f.p) * .8 + .4;
        cx.fillStyle = ['#fbcfe8', '#fff', '#fde68a'][i % 3]; cx.beginPath(); cx.ellipse(f.x, f.y, 3, 2, tick / 20 + f.p, 0, Math.PI * 2); cx.fill();
      }
      if (f.y > H + 10) { f.y = -10; f.x = hash(i + tick) * W; }
      if (f.x > W + 10) f.x = -10;
    });
  }
  function flyingBirds(y, n, col) {
    cx.strokeStyle = col; cx.lineWidth = 2.2; cx.lineCap = 'round';
    for (var i = 0; i < n; i++) {
      var x = ((tick * (.6 + i * .05) + i * 160) % (W + 200)) - 100, yy = y + i * 14 + Math.sin(tick / 30 + i) * 6, f = Math.sin(tick / 6 + i) * 5;
      cx.beginPath(); cx.moveTo(x - 9, yy - f); cx.quadraticCurveTo(x - 4, yy - 4, x, yy); cx.quadraticCurveTo(x + 4, yy - 4, x + 9, yy - f); cx.stroke();
    }
  }
  function butterflies() {
    for (var i = 0; i < 3; i++) {
      var x = 300 + i * 260 + Math.sin(tick / 70 + i * 2) * 120, y = 470 + Math.sin(tick / 45 + i) * 40, f = Math.abs(Math.sin(tick / 5 + i));
      cx.fillStyle = ['#f472b6', '#facc15', '#60a5fa'][i];
      cx.beginPath(); cx.ellipse(x - 5 * f, y, 6 * f + 1, 8, -.4, 0, Math.PI * 2); cx.fill();
      cx.beginPath(); cx.ellipse(x + 5 * f, y, 6 * f + 1, 8, .4, 0, Math.PI * 2); cx.fill();
      cx.fillStyle = '#1f2937'; cx.fillRect(x - 1, y - 6, 2, 12);
    }
  }
  function sparkles(y0, y1, col) {
    cx.fillStyle = col;
    for (var i = 0; i < 26; i++) {
      var x = (hash(i * 7) * W + tick * (.3 + hash(i) * .4)) % W, y = y0 + hash(i * 13) * (y1 - y0);
      var a = Math.max(0, Math.sin(tick / 20 + i * 2)); cx.globalAlpha = a * .8; cx.fillRect(x, y, 14 + hash(i * 3) * 18, 2);
    }
    cx.globalAlpha = 1;
  }

  var auroraSprites = {};
  function auroraSprite(rgb) {
    if (auroraSprites[rgb]) return auroraSprites[rgb];
    var c = make(1, 64), g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 64);
    gr.addColorStop(0, rgb + '0)'); gr.addColorStop(1, rgb + '.35)'); g.fillStyle = gr; g.fillRect(0, 0, 1, 64);
    return auroraSprites[rgb] = c;
  }
  var WORLDS = [
    { name: 'Sunny Meadow', band: ['#e11d48', '#9f1239'], plat: ['#5cc85a', '#9b6a3a', '#6b4423'], clouds: { n: 8, tint: '#ffffff', shade: '#dbe8f5', a: .95 },
      sky: function () { skyFill(['#3fa9f5', '#7cc8fa', '#c4ebff', '#eef9ff']); sun(990, 110, 46, '#fff7c2', 'rgba(255,236,150,.55)', 220); },
      land: function () {
        peaks([[120, 300, 220], [380, 270, 260], [700, 310, 230], [1000, 280, 250], [1210, 320, 200]].map(function (p) { return [p[0], p[1], p[2], 470]; }), '#93b7dc', '#ffffff', 'rgba(70,100,150,.18)');
        hills(470, 50, 1, '#86d16f'); hills(520, 40, 4, '#6cc45a');
        roundTree(40, G + 4, 1); roundTree(1160, G + 4, 1.1); roundTree(600, 520, .45); roundTree(640, 522, .38); roundTree(900, 525, .4);
        grassGround('#5cc85a', '#2f7d32', '#8b5a2b', '#7ddc6a', 1);
        flowers(40, ['#f472b6', '#fff', '#facc15', '#a78bfa'], 3);
      },
      weather: function () { butterflies(); fall(0, 14, 'petal'); } },
    { name: 'Whispering Forest', band: ['#e11d48', '#9f1239'], plat: ['#5db55a', '#6b4a2b', '#3f2a17'], clouds: { n: 6, tint: '#ffffff', shade: '#e3f1e6', a: .8 },
      sky: function () {
        skyFill(['#8fd6ea', '#c9efe2', '#f6f3cc']);
        var g = cx.createRadialGradient(620, 70, 10, 620, 70, 420); g.addColorStop(0, 'rgba(255,252,220,.95)'); g.addColorStop(.25, 'rgba(255,245,190,.5)'); g.addColorStop(1, 'rgba(255,245,190,0)');
        cx.fillStyle = g; cx.fillRect(0, 0, W, 500);
      },
      skyLive: function () {
        for (var i = 0; i < 6; i++) {
          var a = .07 + .04 * Math.sin(tick / 70 + i * 1.7), x0 = 620 + (i - 2.5) * 30, spread = (i - 2.5) * 150;
          cx.fillStyle = 'rgba(255,250,210,' + a + ')'; cx.beginPath(); cx.moveTo(x0 - 10, 60); cx.lineTo(x0 + 10, 60); cx.lineTo(x0 + spread + 60, G); cx.lineTo(x0 + spread - 30, G); cx.fill();
        }
      },
      land: function () {
        var i, x;
        // far misty treeline
        for (i = 0; i < 30; i++) { x = i * 44 + hash(i) * 20; cx.fillStyle = '#a9d6c2'; circ(x, 395 - hash(i * 3) * 40, 34 + hash(i * 5) * 18); cx.fill(); }
        cx.fillStyle = '#a9d6c2'; cx.fillRect(0, 390, W, 120);
        for (i = 0; i < 16; i++) { x = 20 + i * 80 + hash(i * 7) * 30; cx.fillStyle = '#93c4ae'; cx.fillRect(x - 3, 380, 6, 120); }
        cx.fillStyle = grad(300, 470, ['rgba(255,255,240,0)', 'rgba(255,255,240,.55)']); cx.fillRect(0, 300, W, 200);
        // middle trees: round crowns on slim trunks, and a few pines
        for (i = 0; i < 12; i++) {
          x = 50 + i * 102 + hash(i * 11) * 40; var top = 300 + hash(i * 13) * 50, cs = ['#5fae7e', '#4e9a6c', '#6dbd88'];
          cx.fillStyle = '#6b5440'; cx.fillRect(x - 6, top, 12, 540 - top);
          if (i % 4 === 3) { pine(x, 545, 1.15, '#3f8a62'); continue; }
          [[0, 0, 44, 0], [-30, 22, 32, 1], [30, 20, 34, 1], [0, -26, 30, 2], [-14, -34, 12, 2]].forEach(function (c) { cx.fillStyle = cs[c[3]]; circ(x + c[0], top + c[1], c[2]); cx.fill(); });
        }
        cx.fillStyle = grad(420, 560, ['rgba(255,255,235,0)', 'rgba(255,255,235,.35)']); cx.fillRect(0, 420, W, 140);
        hills(552, 16, 2, '#69b85a');
        // bushes with berries
        [[300, 1], [500, .8], [860, .9], [1040, .7]].forEach(function (bh) {
          var bx = bh[0], s = bh[1];
          ['#3f9a4e', '#4fae5c', '#5fc06a'].forEach(function (c, k) { cx.fillStyle = c; circ(bx + (k - 1) * 22 * s, G - 12 * s - (k === 1 ? 8 * s : 0), 22 * s); cx.fill(); });
          cx.fillStyle = '#f472b6'; for (var k = 0; k < 5; k++) { circ(bx - 24 * s + hash(bx + k) * 48 * s, G - 18 * s - hash(bx * 3 + k) * 16 * s, 3); cx.fill(); }
        });
        // two big old trees framing the scene
        [[34, 1], [1168, -1]].forEach(function (tv) {
          var tx = tv[0], d = tv[1];
          var tg = cx.createLinearGradient(tx - 40, 0, tx + 40, 0); tg.addColorStop(0, '#4a321f'); tg.addColorStop(.5, '#7a5233'); tg.addColorStop(1, '#3e2a1a');
          cx.fillStyle = tg; cx.beginPath(); cx.moveTo(tx - 34, 0); cx.lineTo(tx + 30, 0); cx.lineTo(tx + 36, G - 40); cx.quadraticCurveTo(tx + 60, G - 4, tx + 80, G + 2); cx.lineTo(tx - 80, G + 2); cx.quadraticCurveTo(tx - 58, G - 4, tx - 36, G - 40); cx.fill();
          cx.strokeStyle = 'rgba(40,25,12,.45)'; cx.lineWidth = 2;
          for (var k = 0; k < 6; k++) { cx.beginPath(); cx.moveTo(tx - 24 + k * 9, 120 + k * 30); cx.bezierCurveTo(tx - 28 + k * 9, 250 + k * 20, tx - 18 + k * 9, 380, tx - 22 + k * 9, 540); cx.stroke(); }
          var cc = ['#256b40', '#2f7d4c', '#3c925a', '#4ea86a'];
          [[0, 20, 120, 0], [90, -10, 100, 1], [-60, 60, 80, 1], [150, 60, 70, 2], [40, 90, 70, 2], [200, 10, 60, 3], [110, 110, 46, 3]].forEach(function (c) { cx.fillStyle = cc[c[3]]; circ(tx + c[0] * d, c[1], c[2]); cx.fill(); });
          cx.strokeStyle = '#3f8f4e'; cx.lineWidth = 2.5;
          for (k = 0; k < 4; k++) {
            var vx = tx + (60 + k * 45) * d, len = 90 + hash(k + tx) * 120;
            cx.beginPath(); cx.moveTo(vx, 100); cx.quadraticCurveTo(vx + 10 * d, 100 + len / 2, vx, 100 + len); cx.stroke();
            cx.fillStyle = '#5fbf6e'; for (var m = 20; m < len; m += 22) { cx.beginPath(); cx.ellipse(vx + (m % 44 ? 6 : -6), 100 + m, 6, 3, m % 44 ? .5 : -.5, 0, Math.PI * 2); cx.fill(); }
          }
        });
        grassGround('#58ad4a', '#2f6b2a', '#5b3a1e', '#78c95e', 2);
        // ferns
        [[120, 1], [420, .8], [760, .9], [960, .8], [1080, 1]].forEach(function (f) {
          cx.strokeStyle = '#2f8f45'; cx.lineWidth = 3;
          for (var k = -2; k <= 2; k++) {
            cx.save(); cx.translate(f[0], G + 2); cx.rotate(k * .35); cx.beginPath(); cx.moveTo(0, 0); cx.quadraticCurveTo(8, -24 * f[1], 0, -44 * f[1]); cx.stroke();
            cx.fillStyle = '#3fa856'; for (var m = 8; m < 42; m += 7) { cx.beginPath(); cx.ellipse(-5, -m * f[1], 6, 2.4, -.6, 0, Math.PI * 2); cx.fill(); cx.beginPath(); cx.ellipse(5, -m * f[1], 6, 2.4, .6, 0, Math.PI * 2); cx.fill(); }
            cx.restore();
          }
        });
        [[320, 0], [600, 1], [880, 0], [1120, 1]].forEach(function (m) { var mx = m[0], s = m[1] ? .8 : 1; cx.fillStyle = '#f5f5f4'; cx.fillRect(mx - 3 * s, G - 14 * s, 6 * s, 14 * s); cx.fillStyle = '#ef4444'; cx.beginPath(); cx.arc(mx, G - 14 * s, 11 * s, Math.PI, 0); cx.fill(); cx.fillStyle = '#fff'; circ(mx - 4 * s, G - 19 * s, 2); cx.fill(); circ(mx + 4 * s, G - 17 * s, 1.6); cx.fill(); });
        flowers(22, ['#ffffff', '#93c5fd', '#fde68a'], 9);
      },
      weather: function () { fall(1, 18, 'firefly'); butterflies(); } },
    { name: 'Crystal Lake', band: ['#e11d48', '#9f1239'], plat: ['#5cc85a', '#8b6a4a', '#5b4330'], clouds: { n: 8, tint: '#ffffff', shade: '#d6e6f7', a: .95 },
      sky: function () { skyFill(['#2f8fe0', '#6fbcf5', '#c6e9ff']); sun(240, 100, 40, '#fff8d0', 'rgba(255,245,200,.5)', 200); },
      land: function () {
        peaks([[160, 210, 260, 430], [520, 170, 300, 430], [880, 200, 280, 430], [1180, 230, 240, 430]], '#7a98bd', '#ffffff', 'rgba(40,60,110,.2)');
        cx.save(); cx.globalAlpha = .25; cx.translate(0, 860); cx.scale(1, -1);
        peaks([[160, 210, 260, 430], [520, 170, 300, 430], [880, 200, 280, 430], [1180, 230, 240, 430]], '#7a98bd'); cx.restore();
        water(430, 520, ['rgba(80,170,230,.85)', 'rgba(40,130,200,.95)']);
        hills(520, 12, 3, '#7fcf6c'); for (var i = 0; i < 9; i++) pine(60 + i * 140 + hash(i) * 40, 524, .55, '#2f7a4f');
        grassGround('#5cc85a', '#2f7d32', '#7b5b3a', '#7ddc6a', 3);
        cx.fillStyle = '#9ca3af'; for (i = 0; i < 14; i++) { cx.beginPath(); cx.ellipse(hash(i * 4) * W, G + 10 + hash(i) * 12, 6 + hash(i * 2) * 6, 4, 0, 0, Math.PI * 2); cx.fill(); }
        roundTree(1150, G + 4, 1);
      },
      landLive: function () { sparkles(436, 515, '#ffffff'); },
      weather: function () { } },
    { name: 'Golden Desert', band: ['#b45309', '#78350f'], plat: ['#f5cd7a', '#d99a45', '#a86a2a'], clouds: { n: 5, tint: '#fffaf0', shade: '#f3dcc0', a: .85 },
      sky: function () { skyFill(['#f9a03f', '#fcc77a', '#ffe7b3', '#fff3d6']); sun(900, 140, 54, '#fffbe6', 'rgba(255,230,150,.6)', 260); },
      land: function () {
        [[180, 420, 140, 60], [560, 400, 110, 80], [980, 430, 170, 50]].forEach(function (m) {
          cx.fillStyle = '#d0794a'; cx.beginPath(); cx.moveTo(m[0] - m[2] - 30, 500); cx.lineTo(m[0] - m[2], m[1]); cx.lineTo(m[0] + m[2], m[1]); cx.lineTo(m[0] + m[2] + 30, 500); cx.fill();
          cx.fillStyle = '#b85f36'; cx.fillRect(m[0] - m[2], m[1], m[2] * 2, 10);
        });
        hills(510, 40, 1, '#f2c46d'); hills(545, 30, 3, '#e8b04f');
        cactus(70, G + 2, 1.1); cactus(1130, G + 2, 1); cactus(640, 545, .45);
        sandGround('#f0c36b', '#d9a24b', 'rgba(180,120,40,.3)');
        cx.fillStyle = '#a16207'; [[300, 1], [760, .7]].forEach(function (r) { cx.beginPath(); cx.ellipse(r[0], G + 2, 22 * r[1], 12 * r[1], 0, Math.PI, 0); cx.fill(); });
      },
      landLive: function () {
        var x = (tick * 1.6) % (W + 400) - 200, y = G - 16 - Math.abs(Math.sin(tick / 12)) * 20;
        cx.strokeStyle = '#a16207'; cx.lineWidth = 2; for (var i = 0; i < 6; i++) { circ(x, y, 10 + i * 2); cx.stroke(); }
      },
      weather: function () { } },
    { name: 'Tropical Beach', band: ['#e11d48', '#9f1239'], plat: ['#fde68a', '#e9c46a', '#c99a3b'], clouds: { n: 8, tint: '#ffffff', shade: '#d4eef7', a: .95 },
      sky: function () { skyFill(['#0ea5e9', '#38bdf8', '#a5f3fc', '#e0fbff']); sun(1040, 90, 42, '#fffde0', 'rgba(255,250,200,.55)', 200); },
      land: function () {
        water(400, 520, ['#22c3d6', '#0e94b8']);
        cx.fillStyle = '#3f9b4a'; cx.beginPath(); cx.ellipse(780, 402, 90, 14, 0, Math.PI, 0); cx.fill(); palm(770, 396, .35, .4);
        cx.fillStyle = '#fef3c7'; cx.fillRect(0, 512, W, 10);
        sandGround('#fde68a', '#f4c96b', 'rgba(200,150,60,.25)');
        palm(60, G + 4, 1, .5); palm(1150, G + 4, 1.05, -.6);
        [[340, '#fb7185'], [520, '#fef3c7'], [960, '#fbbf24']].forEach(function (s) { cx.fillStyle = s[1]; cx.beginPath(); cx.arc(s[0], G + 14, 7, Math.PI, 0); cx.fill(); });
      },
      landLive: function () {
        cx.strokeStyle = 'rgba(255,255,255,.75)'; cx.lineWidth = 3;
        for (var r = 0; r < 3; r++) { var y = 430 + r * 30, off = (tick * (.5 + r * .2)) % 120; cx.beginPath(); for (var x = -120 + off; x < W; x += 120) { cx.moveTo(x, y); cx.quadraticCurveTo(x + 30, y - 6, x + 60, y); } cx.stroke(); }
        var foam = 512 + Math.sin(tick / 40) * 3; cx.fillStyle = 'rgba(255,255,255,.8)'; cx.fillRect(0, foam, W, 3);
        flyingBirds(170, 3, '#334155');
      },
      weather: function () { } },
    { name: 'Autumn Valley', band: ['#b91c1c', '#7f1d1d'], plat: ['#a3b14a', '#8b5a2b', '#5b3a1e'], clouds: { n: 7, tint: '#ffffff', shade: '#f0dcc8', a: .9 },
      sky: function () { skyFill(['#5aa9e6', '#9fd0f2', '#ffe3b8', '#ffd0a1']); sun(300, 130, 44, '#fff4d6', 'rgba(255,220,160,.55)', 220); },
      land: function () {
        hills(430, 60, 1, '#d88b4a'); hills(470, 50, 3, '#c9733e'); hills(520, 35, 5, '#a7a64a');
        var leafSets = [['#c2410c', '#ea580c', '#f97316', '#fdba74'], ['#b91c1c', '#dc2626', '#f87171', '#fecaca'], ['#ca8a04', '#eab308', '#facc15', '#fef08a']];
        for (var i = 0; i < 9; i++) roundTree(80 + i * 135 + hash(i) * 30, 520, .55 + hash(i * 3) * .15, leafSets[i % 3]);
        roundTree(40, G + 4, 1.05, leafSets[0]); roundTree(1160, G + 4, 1.1, leafSets[2]);
        grassGround('#a3b14a', '#6b7a2a', '#7b4a24', '#c0c95a', 4);
        cx.fillStyle = '#ea580c'; for (i = 0; i < 40; i++) { cx.beginPath(); cx.ellipse(hash(i * 5) * W, G + 6 + hash(i * 2) * 16, 5, 2.5, hash(i), 0, Math.PI * 2); cx.fill(); }
      },
      weather: function () { fall(5, 22, 'leaf'); } },
    { name: 'Snowy Peaks', band: ['#2563eb', '#1e3a8a'], plat: ['#ffffff', '#cbd5e1', '#94a3b8'], clouds: { n: 7, tint: '#ffffff', shade: '#d5deea', a: .9 },
      sky: function () { skyFill(['#7fb2f0', '#b7d3f7', '#e8f1fd']); sun(1000, 120, 36, '#ffffff', 'rgba(255,255,255,.5)', 160); },
      land: function () {
        peaks([[100, 150, 260, 470], [430, 110, 300, 470], [800, 160, 280, 470], [1130, 120, 260, 470]], '#a7b9d6', '#ffffff', 'rgba(90,110,160,.28)');
        hills(480, 30, 2, '#eef3fb'); for (var i = 0; i < 12; i++) pine(30 + i * 105 + hash(i) * 30, 500, .7 + hash(i * 2) * .2, '#2d6a4f', '#ffffff');
        hills(530, 18, 4, '#f8fafc');
        pine(40, G + 4, 1.6, '#24573f', '#ffffff'); pine(1165, G + 4, 1.7, '#24573f', '#ffffff');
        cx.fillStyle = grad(G, H, ['#ffffff', '#cbd5e1']); cx.fillRect(0, G - 4, W, H);
        cx.fillStyle = 'rgba(148,163,184,.35)'; for (i = 0; i < 18; i++) { cx.beginPath(); cx.ellipse(hash(i * 3) * W, G + 20 + hash(i) * 30, 40, 5, 0, 0, Math.PI * 2); cx.fill(); }
      },
      weather: function () { fall(6, 60, 'snow'); } },
    { name: 'Sunset Savanna', band: ['#b45309', '#7c2d12'], plat: ['#d9a441', '#a86a2a', '#7a4a1e'], clouds: { n: 6, tint: '#ffd6b0', shade: '#e88b6a', a: .9 },
      sky: function () { skyFill(['#6d3b8c', '#d8576b', '#ff8a5c', '#ffc37a']); sun(860, 400, 90, '#ffe3a1', 'rgba(255,190,110,.6)', 320); },
      land: function () {
        hills(470, 20, 1, '#a5533c'); hills(505, 18, 3, '#8a4a30');
        acacia(240, 500, .9, '#3b1d1d'); acacia(1000, 495, .7, '#3b1d1d'); acacia(660, 505, .5, '#4a2626');
        cx.fillStyle = grad(G, H, ['#d9a441', '#a8742a']); cx.fillRect(0, G, W, H);
        cx.fillStyle = '#7a4a1e'; cx.fillRect(0, G + 30, W, H);
      },
      landLive: function () {
        cx.fillStyle = '#e8b54f';
        for (var i = 0; i < 90; i++) { var x = i * 13.5, h = 10 + hash(i) * 12, sw = Math.sin(tick / 25 + i * .4) * 4; cx.beginPath(); cx.moveTo(x, G + 3); cx.quadraticCurveTo(x + 2 + sw * .5, G - h * .5, x + 3 + sw, G - h); cx.lineTo(x + 6, G + 3); cx.fill(); }
        flyingBirds(220, 4, '#3b1d1d');
      },
      weather: function () { } },
    { name: 'Waterfall Canyon', band: ['#e11d48', '#9f1239'], plat: ['#6fbf55', '#c2622f', '#8a3a17'], clouds: { n: 7, tint: '#ffffff', shade: '#f1dccb', a: .9 },
      sky: function () { skyFill(['#3d9be0', '#8fd0f5', '#ffe9cc']); sun(990, 95, 38, '#fffbe6', 'rgba(255,240,200,.55)', 190); },
      land: function () {
        var i;
        // distant buttes
        cx.fillStyle = '#e2a98d';
        [[60, 330, 120], [300, 300, 90], [880, 310, 110], [1120, 340, 100]].forEach(function (m) { cx.beginPath(); cx.moveTo(m[0] - m[2] - 20, 440); cx.lineTo(m[0] - m[2], m[1]); cx.lineTo(m[0] + m[2], m[1]); cx.lineTo(m[0] + m[2] + 20, 440); cx.fill(); });
        cx.fillStyle = 'rgba(255,240,225,.35)'; cx.fillRect(0, 280, W, 170);
        // the two canyon walls with layered rock
        function wall(pts, shadeRight) {
          cx.save(); cx.beginPath(); cx.moveTo(pts[0][0], G); pts.forEach(function (p) { cx.lineTo(p[0], p[1]); }); cx.lineTo(pts[pts.length - 1][0], G); cx.closePath(); cx.clip();
          var bands = ['#e0844a', '#c9672f', '#ea9a62', '#b9582a', '#dc7a40', '#c56330', '#e8915a'];
          for (var y = 120, k = 0; y < G; y += 38, k++) {
            cx.fillStyle = bands[k % bands.length]; cx.beginPath(); cx.moveTo(-10, y);
            for (var x = 0; x <= W; x += 40) cx.lineTo(x, y + Math.sin(x / 70 + k) * 5);
            cx.lineTo(W, y + 60); cx.lineTo(-10, y + 60); cx.fill();
          }
          var sg = cx.createLinearGradient(shadeRight ? 380 : 860, 0, shadeRight ? 540 : 660, 0); sg.addColorStop(0, 'rgba(80,25,10,0)'); sg.addColorStop(1, 'rgba(80,25,10,.45)');
          cx.fillStyle = sg; cx.fillRect(0, 0, W, G);
          cx.strokeStyle = 'rgba(90,30,10,.35)'; cx.lineWidth = 2;
          for (var c = 0; c < 9; c++) { var cxx = pts[0][0] + 30 + hash(c + pts[0][0]) * (pts[pts.length - 1][0] - pts[0][0] - 60); cx.beginPath(); cx.moveTo(cxx, 200 + hash(c) * 80); cx.lineTo(cxx + 8, 300 + hash(c * 3) * 80); cx.lineTo(cxx - 4, 420 + hash(c * 5) * 60); cx.stroke(); }
          cx.restore();
          cx.strokeStyle = '#5fae4c'; cx.lineWidth = 8; cx.lineJoin = 'round'; cx.beginPath(); pts.forEach(function (p, j) { if (j) cx.lineTo(p[0], p[1] - 2); else cx.moveTo(p[0], p[1] - 2); }); cx.stroke();
        }
        var L = [[-10, 190], [90, 175], [150, 205], [260, 198], [330, 165], [430, 172], [540, 186]];
        var Rw = [[660, 190], [760, 168], [850, 200], [960, 182], [1060, 210], [1210, 196]];
        wall(L, true); wall(Rw, false);
        pine(110, 182, .5, '#2f7a4f'); pine(400, 172, .45, '#2f7a4f'); pine(800, 186, .5, '#2f7a4f'); pine(1100, 206, .45, '#2f7a4f');
        // rainbow in the mist
        ['#f87171', '#fbbf24', '#4ade80', '#60a5fa', '#a78bfa'].forEach(function (c, k) { cx.strokeStyle = c; cx.globalAlpha = .3; cx.lineWidth = 9; cx.beginPath(); cx.arc(600, 480, 160 - k * 9, Math.PI * 1.08, Math.PI * 1.92); cx.stroke(); });
        cx.globalAlpha = 1;
        // pool and river bank
        water(468, 532, ['#47b8de', '#1f86b8']);
        cx.fillStyle = grad(528, H, ['#b65a2c', '#7c3a1c']); cx.fillRect(0, 528, W, H);
        [[120, 534, 26], [430, 538, 18], [760, 535, 22], [1010, 537, 16]].forEach(function (r) { cx.fillStyle = '#9a4a24'; cx.beginPath(); cx.ellipse(r[0], r[1], r[2] * 1.5, r[2] * .7, 0, Math.PI, 0); cx.fill(); cx.fillStyle = '#6fbf55'; cx.beginPath(); cx.ellipse(r[0] - 4, r[1] - r[2] * .6, r[2] * .8, r[2] * .2, 0, 0, Math.PI * 2); cx.fill(); });
        grassGround('#6fbf55', '#3f8f3a', '#8a3a17', '#86d36a', 8);
      },
      landLive: function () {
        var top = 186, bot = 474;
        var wg = cx.createLinearGradient(540, 0, 660, 0); wg.addColorStop(0, 'rgba(170,220,250,.85)'); wg.addColorStop(.5, 'rgba(235,250,255,.95)'); wg.addColorStop(1, 'rgba(170,220,250,.85)');
        cx.fillStyle = wg; cx.beginPath(); cx.moveTo(548, top); cx.lineTo(652, top); cx.lineTo(666, bot); cx.lineTo(534, bot); cx.fill();
        cx.fillStyle = 'rgba(255,255,255,.8)';
        for (var i = 0; i < 12; i++) { var y = top + ((tick * 4.5 + i * 37) % (bot - top)), x = 552 + i * 8.5 + (y - top) * (i - 6) * .02; cx.fillRect(x, y, 3, 22); }
        for (i = 0; i < 8; i++) { var a = ((tick / 40) + i / 8) % 1; cx.fillStyle = 'rgba(255,255,255,' + (.55 * (1 - a)) + ')'; circ(536 + hash(i) * 128, bot - a * 40, 12 + a * 26); cx.fill(); }
        sparkles(474, 528, '#ffffff');
        flyingBirds(130, 3, '#7c2d12');
      },
      weather: function () { } },
    { name: 'Northern Lights', band: ['#22d3ee', '#0e7490'], plat: ['#e2e8f0', '#475569', '#1e293b'], clouds: { n: 6, tint: '#4b5d87', shade: '#26345a', a: .7 },
      sky: function () {
        skyFill(['#050a1f', '#0f1f45', '#1e3a68', '#355f8c']);
        cx.fillStyle = '#fef9c3'; circ(220, 110, 34); cx.fill(); cx.fillStyle = 'rgba(254,249,195,.15)'; circ(220, 110, 60); cx.fill();
      },
      skyLive: function () {
        for (var i = 0; i < 70; i++) { cx.globalAlpha = .35 + .55 * Math.abs(Math.sin(tick / 40 + i * 1.7)); cx.fillStyle = '#fff'; circ(hash(i * 3) * W, hash(i * 7) * 330, .6 + hash(i) * 1.4); cx.fill(); }
        cx.globalAlpha = 1;
        [['rgba(74,222,128,', 150, 0], ['rgba(45,212,191,', 190, 2], ['rgba(192,132,252,', 120, 4]].forEach(function (a) {
          var spr = auroraSprite(a[0]);
          for (var x = 0; x < W; x += 6) {
            var y = a[1] + Math.sin(x / 120 + tick / 80 + a[2]) * 40 + Math.sin(x / 47 - tick / 50) * 12, h = 70 + Math.sin(x / 90 + tick / 60 + a[2]) * 30;
            cx.drawImage(spr, 0, 0, 1, 64, x, y - h, 6, h);
          }
        });
        if (tick % 400 < 40) { var t = (tick % 400) / 40; cx.strokeStyle = 'rgba(255,255,255,' + (1 - t) + ')'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(700 + t * 260, 60 + t * 90); cx.lineTo(670 + t * 260, 45 + t * 90); cx.stroke(); }
      },
      land: function () {
        peaks([[200, 300, 260, 480], [620, 270, 300, 480], [1040, 290, 280, 480]], '#24345c', '#c7d2e8', 'rgba(0,0,0,.25)');
        hills(500, 26, 1, '#1e2b4d');
        for (var i = 0; i < 12; i++) pine(30 + i * 105 + hash(i) * 30, 520, .7 + hash(i * 2) * .2, '#0f2a2a', '#cbd5e1');
        pine(40, G + 4, 1.6, '#0b2424', '#e2e8f0'); pine(1165, G + 4, 1.7, '#0b2424', '#e2e8f0');
        cx.fillStyle = grad(G, H, ['#cbd5e1', '#64748b']); cx.fillRect(0, G - 4, W, H);
        cx.fillStyle = 'rgba(255,255,255,.35)'; for (i = 0; i < 18; i++) { cx.beginPath(); cx.ellipse(hash(i * 3) * W, G + 18 + hash(i) * 30, 40, 4, 0, 0, Math.PI * 2); cx.fill(); }
      },
      weather: function () { fall(9, 30, 'snow'); } }
  ];

  function paintPlat(b, world) {
    var x = b.position.x - b.w / 2, y = b.position.y - b.h / 2, w = b.w, h = b.h, c = WORLDS[world].plat;
    if (b.mat && b.mat !== 'plat') return blockShape(b, true);
    cx.fillStyle = grad(y, y + h, [c[1], c[2]]); rr(x, y, w, h + 30, 14); cx.fill();
    cx.fillStyle = 'rgba(0,0,0,.14)'; for (var i = 0; i < w / 30; i++) { circ(x + 14 + i * 30, y + 26 + (i % 2) * 22, 6); cx.fill(); }
    cx.fillStyle = c[0]; rr(x - 4, y - 4, w + 8, 16, 8); cx.fill();
    if (world === 0 || world === 1 || world === 2 || world === 5) { cx.fillStyle = 'rgba(255,255,255,.18)'; for (i = 6; i < w; i += 16) { cx.beginPath(); cx.moveTo(x + i, y + 2); cx.lineTo(x + i + 4, y - 10); cx.lineTo(x + i + 8, y + 2); cx.fill(); } }
  }

  var cache = { key: '', sky: null, land: null };
  function layer(scale, fn) {
    var c = make(Math.round(W * scale), Math.round(H * scale)), saved = cx;
    cx = c.getContext('2d'); cx.setTransform(scale, 0, 0, scale, 0, 0); fn(); cx = saved; return c;
  }
  function levelBackground(ctx, sim, world, scale) {
    var key = (sim ? sim.index : 't' + world) + ':' + scale, Wd = WORLDS[world];
    if (cache.key !== key) {
      cache = { key: key, sky: layer(scale, Wd.sky), land: layer(scale, function () { Wd.land(); if (sim) sim.statics.forEach(function (b) { paintPlat(b, world); }); }) };
    }
    ctx.drawImage(cache.sky, 0, 0, W, H);
    if (Wd.skyLive) Wd.skyLive();
    clouds(world);
    ctx.drawImage(cache.land, 0, 0, W, H);
    if (Wd.landLive) Wd.landLive();
  }
  function liveBackground(world) { WORLDS[world].weather(); }

  // ================= slingshot (a wooden branch) =================
  function slingArm(world, rot, len) {
    cx.save(); cx.rotate(rot);
    var g = cx.createLinearGradient(-10, 0, 10, 0); g.addColorStop(0, '#6b4423'); g.addColorStop(.5, '#a0703a'); g.addColorStop(1, '#5b3a1e');
    cx.fillStyle = g; rr(-9, -len, 18, len + 4, 8); cx.fill(); cx.strokeStyle = '#3f2a17'; cx.lineWidth = 2; cx.stroke();
    cx.strokeStyle = 'rgba(63,42,23,.6)'; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(-3, -len + 12); cx.lineTo(-2, -len + 40); cx.moveTo(3, -len + 30); cx.lineTo(4, -len + 58); cx.stroke();
    cx.fillStyle = '#c99a5b'; cx.beginPath(); cx.ellipse(0, -len, 8, 4, 0, 0, Math.PI * 2); cx.fill();
    if (world === 6 || world === 9) { cx.fillStyle = '#fff'; cx.beginPath(); cx.ellipse(0, -len - 2, 10, 5, 0, Math.PI, 0); cx.fill(); }
    cx.restore();
  }
  function slingBack(SL, world) {
    cx.save(); cx.translate(SL.x, SL.y + 50);
    var trunk = G - SL.y - 50;
    var g = cx.createLinearGradient(-12, 0, 12, 0); g.addColorStop(0, '#5b3a1e'); g.addColorStop(.5, '#9a6a36'); g.addColorStop(1, '#4a2f17');
    cx.fillStyle = g; rr(-12, -8, 24, trunk + 8, 8); cx.fill(); cx.strokeStyle = '#3f2a17'; cx.lineWidth = 2; cx.stroke();
    cx.strokeStyle = 'rgba(63,42,23,.55)'; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(-4, 10); cx.lineTo(-5, trunk - 10); cx.moveTo(4, 30); cx.lineTo(5, trunk - 4); cx.stroke();
    cx.fillStyle = '#4ade80'; cx.beginPath(); cx.ellipse(14, 40, 9, 4, -.5, 0, Math.PI * 2); cx.fill();
    cx.fillStyle = '#3f2a17'; rr(-16, -14, 32, 14, 6); cx.fill();
    slingArm(world, -.42, 70);
    cx.restore();
  }
  function slingFront(SL, world) { cx.save(); cx.translate(SL.x, SL.y + 50); slingArm(world, .42, 70); cx.restore(); }
  function band(SL, world, bx, by, front) {
    var ax = SL.x + (front ? 28 : -26), c = WORLDS[world].band;
    cx.strokeStyle = front ? c[0] : c[1]; cx.lineWidth = 7; cx.lineCap = 'round';
    cx.beginPath(); cx.moveTo(ax, SL.y - 8); cx.lineTo(bx + (front ? -6 : 6), by); cx.stroke();
    if (front) { cx.fillStyle = '#5b3a1e'; rr(bx - 30, by - 11, 16, 22, 5); cx.fill(); }
  }

  // ================= birds =================
  var LOOKS = {
    sky:   { body: ['#bfe6ff', '#4aa3e8'], belly: '#f2fbff', crest: '#ffcf3f', crestShape: 'tuft' },
    lilac: { body: ['#ecdcff', '#9b6cf0'], belly: '#fbf6ff', crest: '#ff8fb8', crestShape: 'curl' },
    mint:  { body: ['#d2f9df', '#2fb873'], belly: '#f3fff7', crest: '#ffa24a', crestShape: 'swept' },
    ember: { body: ['#ffd9c2', '#ff6a3d'], belly: '#fff4e6', crest: '#ffd23f', crestShape: 'flame' }
  };
  var OL = '#2a1747';
  function shadow(x, y, r) {
    var k = Math.max(.15, 1 - (G - y) / 420);
    cx.fillStyle = 'rgba(0,0,0,' + (.22 * k) + ')'; cx.beginPath(); cx.ellipse(x, G + 3, r * k, r * .25 * k, 0, 0, Math.PI * 2); cx.fill();
  }
  // o: {mood:'idle'|'fly'|'hit', seed, glow, stretch}
  function bird(x, y, ang, kind, R, o) {
    o = o || {}; var L = LOOKS[kind], seed = o.seed || 0;
    cx.save(); cx.translate(x, y); cx.rotate(ang || 0);
    if (o.stretch) cx.scale(1 + o.stretch, 1 - o.stretch * .5);
    cx.lineJoin = 'round'; cx.lineCap = 'round';
    if (o.glow) {
      var gl = cx.createRadialGradient(0, 0, R * .5, 0, 0, R * 2);
      gl.addColorStop(0, 'rgba(255,120,60,' + o.glow + ')'); gl.addColorStop(1, 'rgba(255,120,60,0)');
      cx.fillStyle = gl; circ(0, 0, R * 2); cx.fill();
    }
    var fl = Math.sin(tick / 4 + seed) * .35;
    // tail
    cx.fillStyle = L.body[1];
    [[-.35, 1], [0, 1.15], [.35, 1]].forEach(function (t) {
      cx.save(); cx.translate(-R * .85, R * .1); cx.rotate(Math.PI + t[0]);
      cx.beginPath(); cx.ellipse(R * .35 * t[1], 0, R * .38 * t[1], R * .13, 0, 0, Math.PI * 2); cx.fill();
      cx.strokeStyle = OL; cx.lineWidth = 2; cx.stroke(); cx.restore();
    });
    // crest
    cx.fillStyle = L.crest; cx.strokeStyle = OL; cx.lineWidth = 2;
    var cs = L.crestShape, s = R / 26;
    if (cs === 'tuft') {
      [[-4, -.35, 14], [1, 0, 18], [6, .35, 13]].forEach(function (c) {
        cx.save(); cx.translate(c[0] * s, -R * .92); cx.rotate(c[1]); cx.beginPath(); cx.ellipse(0, -c[2] * .5 * s, 4 * s, c[2] * .55 * s, 0, 0, Math.PI * 2); cx.fill(); cx.stroke(); cx.restore();
      });
    } else if (cs === 'curl') {
      cx.beginPath(); cx.moveTo(-6 * s, -R * .9); cx.bezierCurveTo(-10 * s, -R * 1.6, 12 * s, -R * 1.7, 8 * s, -R * 1.25);
      cx.bezierCurveTo(5 * s, -R * 1.05, 0, -R * 1.25, 3 * s, -R * 1.32); cx.bezierCurveTo(4 * s, -R * 1.1, 6 * s, -R * .95, 6 * s, -R * .88); cx.closePath(); cx.fill(); cx.stroke();
      cx.save(); cx.translate(9 * s, -R * .95); cx.rotate(.6); cx.beginPath(); cx.ellipse(0, -5 * s, 3 * s, 7 * s, 0, 0, Math.PI * 2); cx.fill(); cx.stroke(); cx.restore();
    } else if (cs === 'swept') {
      [[0, -.9, 20], [-5, -1.1, 16], [5, -.7, 15]].forEach(function (c) {
        cx.save(); cx.translate(c[0] * s, -R * .9); cx.rotate(c[1]); cx.beginPath(); cx.ellipse(0, -c[2] * .5 * s, 3.6 * s, c[2] * .6 * s, 0, 0, Math.PI * 2); cx.fill(); cx.stroke(); cx.restore();
      });
    } else {
      cx.beginPath(); cx.moveTo(-10 * s, -R * .85);
      cx.quadraticCurveTo(-14 * s, -R * 1.4, -4 * s, -R * 1.5); cx.quadraticCurveTo(-6 * s, -R * 1.2, 0, -R * 1.15);
      cx.quadraticCurveTo(2 * s, -R * 1.7, 10 * s, -R * 1.6); cx.quadraticCurveTo(6 * s, -R * 1.3, 11 * s, -R * .85); cx.closePath(); cx.fill(); cx.stroke();
      cx.fillStyle = '#ff7a2f'; cx.beginPath(); cx.moveTo(-3 * s, -R * .9); cx.quadraticCurveTo(-2 * s, -R * 1.25, 3 * s, -R * 1.3); cx.quadraticCurveTo(2 * s, -R * 1.1, 5 * s, -R * .9); cx.fill();
    }
    // body
    var g = cx.createRadialGradient(-R * .3, -R * .45, R * .1, 0, 0, R * 1.05);
    g.addColorStop(0, L.body[0]); g.addColorStop(1, L.body[1]); cx.fillStyle = g;
    cx.beginPath(); cx.ellipse(0, 0, R, R * .96, 0, 0, Math.PI * 2);
    cx.fill(); cx.strokeStyle = OL; cx.lineWidth = 2.5; cx.stroke();
    cx.fillStyle = L.belly; cx.beginPath(); cx.ellipse(R * .08, R * .42, R * .62, R * .45, 0, 0, Math.PI * 2); cx.fill();
    if (kind === 'ember') { cx.fillStyle = 'rgba(255,106,61,.25)'; for (var i = 0; i < 3; i++) { circ(-R * .1 + i * R * .2, R * .45 + (i % 2) * 3, 2.2 * s); cx.fill(); } }
    if (kind === 'lilac') { cx.fillStyle = '#fff'; [[-.55, -.2], [-.6, .25]].forEach(function (p) { star4(p[0] * R, p[1] * R, 3.5 * s); }); }
    // wing
    cx.save(); cx.translate(-R * .25, R * .2); cx.rotate(-.3 + fl * (o.mood === 'fly' ? 2 : 1));
    cx.fillStyle = L.body[1]; cx.beginPath(); cx.ellipse(-R * .2, 0, R * .42, R * .25, 0, 0, Math.PI * 2); cx.fill();
    cx.strokeStyle = OL; cx.lineWidth = 2.2; cx.stroke();
    cx.strokeStyle = 'rgba(255,255,255,.4)'; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(-R * .45, -2); cx.lineTo(-R * .1, 0); cx.moveTo(-R * .42, 4); cx.lineTo(-R * .12, 5); cx.stroke();
    cx.restore();
    cx.fillStyle = 'rgba(255,122,168,.4)';
    [-1, 1].forEach(function (sd) { cx.beginPath(); cx.ellipse(R * .15 + sd * R * .5, R * .2, 5.5 * s, 3.5 * s, 0, 0, Math.PI * 2); cx.fill(); });
    // eyes
    var blink = o.mood !== 'fly' && (tick + seed * 37) % 200 < 6;
    [-1, 1].forEach(function (sd) {
      var ex = R * .15 + sd * R * .3, ey = -R * .15;
      if (o.mood === 'hit') {
        cx.strokeStyle = OL; cx.lineWidth = 2.6; cx.beginPath();
        cx.moveTo(ex - 5 * s * sd, ey - 5 * s); cx.lineTo(ex + 3 * s * sd, ey); cx.lineTo(ex - 5 * s * sd, ey + 5 * s); cx.stroke(); return;
      }
      if (blink) { cx.strokeStyle = OL; cx.lineWidth = 2.5; cx.beginPath(); cx.arc(ex, ey + 1, 6 * s, .2, Math.PI - .2); cx.stroke(); return; }
      cx.fillStyle = '#fff'; cx.beginPath(); cx.ellipse(ex, ey, 7.5 * s, 9 * s, 0, 0, Math.PI * 2); cx.fill();
      cx.strokeStyle = OL; cx.lineWidth = 1.8; cx.stroke();
      var px = o.mood === 'fly' ? 2.5 : 1.5;
      cx.fillStyle = '#1b1030'; cx.beginPath(); cx.ellipse(ex + px * s, ey + 1.5 * s, 5 * s, 6.2 * s, 0, 0, Math.PI * 2); cx.fill();
      cx.fillStyle = '#fff'; circ(ex - .2 * s + (px - 1.5) * s, ey - 1.6 * s, 2.3 * s); cx.fill(); circ(ex + 3 * s, ey + 3.6 * s, 1.1 * s); cx.fill();
    });
    // brows: a little fiercer in flight
    var bb = o.mood === 'fly' ? .28 : .42;
    cx.strokeStyle = OL; cx.lineWidth = 2.6; cx.beginPath();
    cx.moveTo(R * .15 - R * .48, -R * .5); cx.lineTo(R * .15 - R * .18, -R * bb);
    cx.moveTo(R * .15 + R * .48, -R * .5); cx.lineTo(R * .15 + R * .18, -R * bb); cx.stroke();
    // beak
    cx.fillStyle = '#ffb43a'; cx.beginPath(); cx.moveTo(R * .08, R * .05);
    cx.quadraticCurveTo(R * .35, R * .04, R * .5, R * .16); cx.quadraticCurveTo(R * .3, R * .3, R * .1, R * .22); cx.closePath(); cx.fill();
    cx.strokeStyle = OL; cx.lineWidth = 2; cx.stroke();
    if (o.mood === 'fly') { cx.fillStyle = '#d9480f'; cx.beginPath(); cx.moveTo(R * .14, R * .2); cx.lineTo(R * .38, R * .2); cx.lineTo(R * .16, R * .27); cx.fill(); }
    cx.fillStyle = 'rgba(255,255,255,.45)'; cx.beginPath(); cx.ellipse(-R * .45, -R * .5, R * .18, R * .09, -.7, 0, Math.PI * 2); cx.fill();
    cx.restore();
  }
  function star4(x, y, r) {
    cx.beginPath(); cx.moveTo(x, y - r); cx.quadraticCurveTo(x, y, x + r, y); cx.quadraticCurveTo(x, y, x, y + r);
    cx.quadraticCurveTo(x, y, x - r, y); cx.quadraticCurveTo(x, y, x, y - r); cx.fill();
  }

  // ================= grumps (the cute creatures to cheer up) =================
  // Round fluffy creatures with big eyes. They look grumpy until a bird reaches them,
  // then they smile and float away happy.
  var GRUMP = {
    s:    { body: ['#ffd1e3', '#ff8fb8'], dark: '#c2416f', top: 'sprout' },
    m:    { body: ['#e4dcff', '#a78bfa'], dark: '#6d4fc2', top: 'sprout' },
    l:    { body: ['#ffe2bf', '#ffaa5c'], dark: '#c0661f', top: 'tuft' },
    h:    { body: ['#d6f5ff', '#5fb8e8'], dark: '#2b78a8', top: 'acorn' },
    boss: { body: ['#e9d5ff', '#9b5de5'], dark: '#5b2a99', top: 'crown' }
  };
  var GOL = '#3b1f4a';
  function grumpLook(b) { return GRUMP[b.boss ? 'boss' : (b.kind || 'm')] || GRUMP.m; }
  // mood: 'grumpy' | 'surprised' | 'happy'
  function grump(x, y, r, look, mood, seed, opts) {
    opts = opts || {};
    var t = tick + seed * 17, bob = Math.sin(t / 14), sq = mood === 'happy' ? .08 * Math.sin(t / 4) : .05 * bob;
    cx.save(); cx.translate(x, y); cx.rotate(opts.tilt || 0); cx.scale(1 + sq, 1 - sq);
    cx.lineJoin = 'round'; cx.lineCap = 'round';
    // feet
    cx.fillStyle = look.body[1]; cx.strokeStyle = GOL; cx.lineWidth = 2;
    [-1, 1].forEach(function (s) { cx.beginPath(); cx.ellipse(s * r * .42, r * .88, r * .26, r * .15, 0, 0, Math.PI * 2); cx.fill(); cx.stroke(); });
    // little arms; raised and waving when happy
    function arms() {
      var wave = mood === 'happy' ? -1 + Math.sin(t / 3) * .35 : .25 + bob * .08;
      [-1, 1].forEach(function (s) {
        cx.save(); cx.translate(s * r * .88, r * (mood === 'happy' ? 0 : .15)); cx.rotate(s * wave);
        cx.beginPath(); cx.ellipse(s * r * .14, 0, r * .22, r * .13, 0, 0, Math.PI * 2); cx.fillStyle = look.body[1]; cx.fill(); cx.strokeStyle = GOL; cx.lineWidth = 2; cx.stroke(); cx.restore();
      });
    }
    if (mood !== 'happy') arms();
    // fluffy body
    var g = cx.createRadialGradient(-r * .35, -r * .45, r * .1, 0, 0, r * 1.05);
    g.addColorStop(0, look.body[0]); g.addColorStop(1, look.body[1]); cx.fillStyle = g;
    cx.beginPath();
    cx.ellipse(0, 0, r, r * .97, 0, 0, Math.PI * 2);
    cx.fill(); cx.strokeStyle = GOL; cx.lineWidth = Math.max(2, r / 11); cx.stroke();
    if (mood === 'happy') arms();
    cx.fillStyle = 'rgba(255,255,255,.5)'; cx.beginPath(); cx.ellipse(-r * .42, -r * .5, r * .2, r * .1, -.6, 0, Math.PI * 2); cx.fill();
    // top decoration
    if (look.top === 'sprout') {
      var sw = Math.sin(t / 12) * .25;
      cx.save(); cx.translate(0, -r * .95); cx.rotate(sw);
      cx.strokeStyle = '#2f8f4e'; cx.lineWidth = Math.max(2, r / 10); cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(0, -r * .35); cx.stroke();
      cx.fillStyle = '#4ade80'; cx.strokeStyle = '#1f6b3a'; cx.lineWidth = 1.5;
      cx.beginPath(); cx.ellipse(-r * .2, -r * .4, r * .22, r * .1, -.5, 0, Math.PI * 2); cx.fill(); cx.stroke();
      cx.beginPath(); cx.ellipse(r * .2, -r * .42, r * .22, r * .1, .5, 0, Math.PI * 2); cx.fill(); cx.stroke();
      cx.restore();
    } else if (look.top === 'tuft') {
      cx.fillStyle = look.body[1]; cx.strokeStyle = GOL; cx.lineWidth = 2;
      [[-.3, -.4], [0, 0], [.3, .4]].forEach(function (f) { cx.save(); cx.translate(f[0] * r * .5, -r * .92); cx.rotate(f[1] + Math.sin(t / 10) * .1); cx.beginPath(); cx.ellipse(0, -r * .16, r * .09, r * .2, 0, 0, Math.PI * 2); cx.fill(); cx.stroke(); cx.restore(); });
    } else if (look.top === 'acorn') {
      cx.fillStyle = '#a16207'; cx.strokeStyle = '#5b3a0a'; cx.lineWidth = 2.5;
      cx.beginPath(); cx.ellipse(0, -r * .62, r * .82, r * .42, 0, Math.PI, 0); cx.closePath(); cx.fill(); cx.stroke();
      cx.strokeStyle = 'rgba(91,58,10,.6)'; cx.lineWidth = 1.5;
      for (var k = -2; k <= 2; k++) { cx.beginPath(); cx.moveTo(k * r * .28 - r * .1, -r * .66); cx.lineTo(k * r * .28 + r * .1, -r * .9); cx.stroke(); }
      cx.fillStyle = '#5b3a0a'; cx.fillRect(-r * .06, -r * 1.15, r * .12, r * .14);
      if (opts.dmg > .3) { cx.strokeStyle = '#000'; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(-r * .4, -r * .9); cx.lineTo(-r * .15, -r * .7); cx.lineTo(-r * .3, -r * .62); cx.stroke(); }
    } else if (look.top === 'crown') {
      cx.fillStyle = '#facc15'; cx.strokeStyle = '#78350f'; cx.lineWidth = 2.5; cx.beginPath();
      cx.moveTo(-r * .5, -r * .82); cx.lineTo(-r * .58, -r * 1.3); cx.lineTo(-r * .27, -r * 1.05); cx.lineTo(0, -r * 1.42);
      cx.lineTo(r * .27, -r * 1.05); cx.lineTo(r * .58, -r * 1.3); cx.lineTo(r * .5, -r * .82); cx.closePath(); cx.fill(); cx.stroke();
      cx.fillStyle = '#22d3ee'; circ(0, -r * 1.02, r * .08); cx.fill(); cx.fillStyle = '#f43f5e'; circ(-r * .38, -r * .95, r * .06); cx.fill(); circ(r * .38, -r * .95, r * .06); cx.fill();
    }
    // cheeks
    cx.fillStyle = mood === 'happy' ? 'rgba(255,90,140,.55)' : 'rgba(255,110,150,.35)';
    [-1, 1].forEach(function (s) { cx.beginPath(); cx.ellipse(s * r * .55, r * .22, r * .16, r * .1, 0, 0, Math.PI * 2); cx.fill(); });
    // eyes: big and glossy, looking toward the slingshot
    var er = r * .3, ey = -r * .1, look2 = opts.lookX || -1, blink = mood === 'grumpy' && (t % 180) < 6;
    [-1, 1].forEach(function (s) {
      var ex = s * r * .35;
      if (mood === 'happy') {
        cx.strokeStyle = GOL; cx.lineWidth = Math.max(2.5, r / 7); cx.beginPath(); cx.arc(ex, ey + er * .3, er * .7, Math.PI * 1.1, Math.PI * 1.9); cx.stroke(); return;
      }
      if (blink) { cx.strokeStyle = GOL; cx.lineWidth = Math.max(2, r / 9); cx.beginPath(); cx.moveTo(ex - er * .7, ey); cx.lineTo(ex + er * .7, ey); cx.stroke(); return; }
      var big = mood === 'surprised' ? 1.15 : 1;
      cx.fillStyle = '#fff'; cx.beginPath(); cx.ellipse(ex, ey, er * big, er * 1.12 * big, 0, 0, Math.PI * 2); cx.fill();
      cx.strokeStyle = GOL; cx.lineWidth = Math.max(1.5, r / 12); cx.stroke();
      var px = ex + look2 * er * .22, py = ey + er * .12;
      cx.fillStyle = '#2a1640'; cx.beginPath(); cx.ellipse(px, py, er * .62 * big, er * .7 * big, 0, 0, Math.PI * 2); cx.fill();
      cx.fillStyle = '#5b3a8a'; cx.beginPath(); cx.ellipse(px, py + er * .25, er * .4, er * .3, 0, 0, Math.PI * 2); cx.fill();
      cx.fillStyle = '#fff'; circ(px - er * .22, py - er * .28, er * .24); cx.fill(); circ(px + er * .22, py + er * .22, er * .1); cx.fill();
      // grumpy: a heavy upper lid and a tilted brow
      if (mood === 'grumpy') {
        cx.save(); cx.beginPath(); cx.ellipse(ex, ey, er * 1.05, er * 1.17, 0, 0, Math.PI * 2); cx.clip();
        cx.fillStyle = look.body[1]; cx.beginPath(); cx.moveTo(ex - er * 1.2, ey - er * 1.3); cx.lineTo(ex + er * 1.2, ey - er * 1.3);
        cx.lineTo(ex + er * 1.2, ey - er * (s > 0 ? .55 : .2)); cx.lineTo(ex - er * 1.2, ey - er * (s > 0 ? .2 : .55)); cx.fill();
        cx.restore();
        cx.strokeStyle = GOL; cx.lineWidth = Math.max(2, r / 8); cx.beginPath();
        cx.moveTo(ex - er * .9 * s, ey - er * (opts.boss ? 1.25 : 1.05)); cx.lineTo(ex + er * .7 * s, ey - er * (opts.boss ? .8 : .78)); cx.stroke();
      }
    });
    // mouth
    cx.strokeStyle = GOL; cx.lineWidth = Math.max(2, r / 9);
    if (mood === 'happy') {
      cx.fillStyle = '#7a2340'; cx.beginPath(); cx.moveTo(-r * .26, r * .28); cx.quadraticCurveTo(0, r * .72, r * .26, r * .28); cx.closePath(); cx.fill(); cx.stroke();
      cx.fillStyle = '#ff8fb8'; cx.beginPath(); cx.ellipse(0, r * .48, r * .12, r * .07, 0, 0, Math.PI * 2); cx.fill();
    } else if (mood === 'surprised') {
      cx.fillStyle = '#7a2340'; cx.beginPath(); cx.ellipse(0, r * .42, r * .1, r * .13, 0, 0, Math.PI * 2); cx.fill(); cx.stroke();
    } else {
      cx.beginPath(); cx.moveTo(-r * .18, r * .45); cx.quadraticCurveTo(0, r * .3, r * .18, r * .45); cx.stroke();
    }
    cx.restore();
  }
  // soap bubble with a sleepy creature floating inside
  function bubble(b) {
    var x = b.position.x, y = b.position.y, R = b.r, t = tick + b.id * 13;
    grump(x, y + Math.sin(t / 20) * 2, b.inner, grumpLook(b), 'grumpy', b.id, { tilt: Math.sin(t / 30) * .15 });
    var wob = 1 + Math.sin(t / 9) * .03;
    cx.save(); cx.translate(x, y); cx.scale(wob, 2 - wob);
    var g = cx.createRadialGradient(-R * .3, -R * .35, R * .1, 0, 0, R);
    g.addColorStop(0, 'rgba(255,255,255,.05)'); g.addColorStop(.75, 'rgba(200,230,255,.12)'); g.addColorStop(1, 'rgba(220,240,255,.45)');
    cx.fillStyle = g; circ(0, 0, R); cx.fill();
    var cols = ['rgba(255,120,200,.55)', 'rgba(255,220,120,.55)', 'rgba(120,230,200,.55)', 'rgba(120,170,255,.55)', 'rgba(200,140,255,.55)'];
    cx.lineWidth = 2.5;
    for (var i = 0; i < 5; i++) { var a0 = t / 40 + i * 1.26; cx.strokeStyle = cols[i]; cx.beginPath(); cx.arc(0, 0, R - 1, a0, a0 + 1.3); cx.stroke(); }
    cx.strokeStyle = 'rgba(255,255,255,.6)'; cx.lineWidth = 1.2; circ(0, 0, R); cx.stroke();
    cx.fillStyle = 'rgba(255,255,255,.85)'; cx.beginPath(); cx.ellipse(-R * .42, -R * .45, R * .2, R * .1, -.7, 0, Math.PI * 2); cx.fill();
    circ(R * .45, R * .38, R * .07); cx.fill();
    cx.restore();
  }
  function bug(b) {
    if (b.bubble) return bubble(b);
    var x = b.position.x, y = b.position.y, r = b.r;
    shadow(x, y, r);
    var mood = b.hurtT > 0 ? 'surprised' : 'grumpy';
    var tilt = Math.max(-.5, Math.min(.5, Math.sin(b.angle) * .5));
    grump(x, y, r, grumpLook(b), mood, b.id, { tilt: tilt, boss: b.boss, dmg: b.hp0 ? 1 - b.hp / b.hp0 : 0, lookX: -1 });
  }
  // a creature that a bird cheered up: it smiles, waves and floats off with hearts
  var happies = [];
  function happy(b) {
    happies.push({ x: b.position.x, y: b.position.y, r: b.bubble ? b.inner : b.r, look: grumpLook(b), id: b.id, boss: b.boss, t: 0 });
  }
  function heart(x, y, s, col) {
    cx.fillStyle = col; cx.beginPath(); cx.moveTo(x, y + s * .35);
    cx.bezierCurveTo(x - s, y - s * .35, x - s * .45, y - s * 1.05, x, y - s * .45);
    cx.bezierCurveTo(x + s * .45, y - s * 1.05, x + s, y - s * .35, x, y + s * .35); cx.fill();
  }
  function drawHappies() {
    happies = happies.filter(function (h) { return h.t < 90; });
    happies.forEach(function (h) {
      h.t++;
      var up = h.t < 14 ? -Math.sin(h.t / 14 * Math.PI) * 18 : -(h.t - 14) * 1.6;
      var a = h.t < 60 ? 1 : 1 - (h.t - 60) / 30;
      cx.globalAlpha = Math.max(0, a);
      var hx = h.x + Math.sin(h.t / 8) * 6, hy = h.y + up;
      grump(hx, hy, h.r, h.look, 'happy', h.id, { boss: h.boss });
      for (var i = 0; i < 3; i++) {
        var k = (h.t + i * 20) % 60;
        heart(hx + (i - 1) * h.r * .9 + Math.sin(k / 6 + i) * 5, hy - h.r - k * .9, 7 + h.r * .2, ['#ff5c8a', '#ff8fb8', '#ffb3c6'][i]);
      }
      cx.globalAlpha = 1;
    });
  }

  // ================= blocks =================
  function shapePath(b) {
    var v = b.vertices; cx.beginPath(); cx.moveTo(v[0].x, v[0].y);
    for (var i = 1; i < v.length; i++) cx.lineTo(v[i].x, v[i].y); cx.closePath();
  }
  var MCOL = {
    wood:  ['#e8b46a', '#b9803f', '#7a4a1e'],
    glass: ['rgba(200,240,255,.55)', 'rgba(140,210,245,.45)', '#e0f7ff'],
    stone: ['#b4bcc6', '#7d8794', '#4b5563'],
    metal: ['#a9b6c6', '#6b7a8f', '#1e293b'],
    book:  ['#ef4444', '#b91c1c', 'rgba(0,0,0,.4)'],
    cell:  ['#5eead4', '#0f766e', '#134e4a']
  };
  function block(b) { blockShape(b, false); }
  function blockShape(b, isStatic) {
    var mat = b.mat, c = MCOL[mat], dmg = isStatic ? 0 : 1 - b.hp / b.hp0;
    if (b.shape === 'tri') {
      var g = cx.createLinearGradient(b.position.x, b.bounds.min.y, b.position.x, b.bounds.max.y);
      g.addColorStop(0, mat === 'book' ? '#f97316' : c[0]); g.addColorStop(1, mat === 'book' ? '#c2410c' : c[1]);
      cx.fillStyle = g; shapePath(b); cx.fill(); cx.strokeStyle = c[2]; cx.lineWidth = 2.5; cx.stroke();
      if (mat === 'glass') { cx.strokeStyle = 'rgba(255,255,255,.7)'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(b.vertices[0].x + 10, b.vertices[0].y - 6); cx.lineTo(b.vertices[2].x - 4, b.vertices[2].y + 12); cx.stroke(); }
      if (dmg > .3) { cx.strokeStyle = 'rgba(0,0,0,.6)'; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(b.position.x - 8, b.position.y); cx.lineTo(b.position.x + 4, b.position.y - 6); cx.lineTo(b.position.x + 2, b.position.y + 8); cx.stroke(); }
      return;
    }
    cx.save(); cx.translate(b.position.x, b.position.y); cx.rotate(b.angle);
    if (b.shape === 'ball') {
      var r = b.r;
      if (b.skin === 'globe') {
        cx.fillStyle = '#2563eb'; circ(0, 0, r); cx.fill();
        cx.fillStyle = '#22c55e'; [[-.3, -.3, .35], [.35, .15, .3], [-.1, .45, .22]].forEach(function (p) { cx.beginPath(); cx.ellipse(p[0] * r, p[1] * r, p[2] * r, p[2] * r * .7, p[0], 0, Math.PI * 2); cx.fill(); });
        cx.strokeStyle = 'rgba(255,255,255,.4)'; cx.lineWidth = 1.5; cx.beginPath(); cx.ellipse(0, 0, r * .45, r, 0, 0, Math.PI * 2); cx.moveTo(-r, 0); cx.lineTo(r, 0); cx.stroke();
        cx.strokeStyle = '#d4a52b'; cx.lineWidth = 4; circ(0, 0, r); cx.stroke();
      } else {
        var bg = cx.createRadialGradient(-r * .3, -r * .3, 2, 0, 0, r); bg.addColorStop(0, c[0]); bg.addColorStop(1, c[1]);
        cx.fillStyle = bg; circ(0, 0, r); cx.fill(); cx.strokeStyle = c[2]; cx.lineWidth = 3; cx.stroke();
        if (mat === 'wood') { cx.strokeStyle = 'rgba(122,74,30,.6)'; cx.lineWidth = 2; for (var k = .3; k < 1; k += .25) { circ(0, 0, r * k); cx.stroke(); } }
      }
      cx.fillStyle = 'rgba(255,255,255,.35)'; cx.beginPath(); cx.ellipse(-r * .35, -r * .4, r * .25, r * .12, -.6, 0, Math.PI * 2); cx.fill();
      if (dmg > .3) crack(r * 1.4, r * 1.4, dmg);
      cx.restore(); return;
    }
    var bw = b.w, bh = b.h, x = -bw / 2, y = -bh / 2;
    if (mat === 'wood') {
      var wg = cx.createLinearGradient(x, y, x + (bw > bh ? 0 : bw), y + (bw > bh ? bh : 0));
      wg.addColorStop(0, c[0]); wg.addColorStop(1, c[1]); cx.fillStyle = wg; rr(x, y, bw, bh, 3); cx.fill();
      cx.strokeStyle = 'rgba(122,74,30,.55)'; cx.lineWidth = 1.5; cx.beginPath();
      if (bw > bh) { for (var gy = y + 5; gy < y + bh - 2; gy += 6) { cx.moveTo(x + 4, gy); cx.bezierCurveTo(x + bw * .3, gy + 2, x + bw * .6, gy - 2, x + bw - 4, gy); } }
      else { for (var gx = x + 5; gx < x + bw - 2; gx += 6) { cx.moveTo(gx, y + 4); cx.bezierCurveTo(gx + 2, y + bh * .3, gx - 2, y + bh * .6, gx, y + bh - 4); } }
      cx.stroke(); cx.fillStyle = 'rgba(122,74,30,.6)'; cx.beginPath(); cx.ellipse(bw > bh ? bw * .15 : 0, bw > bh ? 0 : bh * .2, 3, 2, 0, 0, Math.PI * 2); cx.fill();
      cx.strokeStyle = c[2]; cx.lineWidth = 2.5; rr(x, y, bw, bh, 3); cx.stroke();
    } else if (mat === 'book') {
      cx.fillStyle = SPINES[b.id % SPINES.length]; rr(x, y, bw, bh, 3); cx.fill();
      if (bw > bh) {
        cx.fillStyle = '#fff8e7'; cx.fillRect(x + 4, y + bh * .3, bw - 8, bh * .4);
        cx.strokeStyle = 'rgba(0,0,0,.15)'; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(x + 4, y + bh * .5); cx.lineTo(x + bw - 4, y + bh * .5); cx.stroke();
      } else {
        cx.fillStyle = 'rgba(255,255,255,.7)'; cx.fillRect(x, y + 6, bw, 3); cx.fillRect(x, y + bh - 9, bw, 3);
        cx.fillStyle = 'rgba(255,255,255,.35)'; cx.fillRect(x + bw * .3, y + bh * .35, bw * .4, bh * .3);
      }
      cx.strokeStyle = c[2]; cx.lineWidth = 2.5; rr(x, y, bw, bh, 3); cx.stroke();
    } else if (mat === 'glass') {
      cx.fillStyle = c[0]; rr(x, y, bw, bh, 2); cx.fill();
      cx.strokeStyle = c[2]; cx.lineWidth = 2.5; cx.stroke();
      cx.strokeStyle = 'rgba(255,255,255,.75)'; cx.lineWidth = 2; cx.beginPath();
      var m = Math.min(bw, bh); cx.moveTo(x + 4, y + m * .8); cx.lineTo(x + m * .8, y + 4); cx.moveTo(x + 6, y + m * 1.4); cx.lineTo(x + m * 1.4 > bw ? bw + x - 2 : x + m * 1.4, y + 6); cx.stroke();
    } else if (mat === 'stone') {
      var sg = cx.createLinearGradient(x, y, x + bw, y + bh); sg.addColorStop(0, c[0]); sg.addColorStop(1, c[1]);
      cx.fillStyle = sg; rr(x, y, bw, bh, 6); cx.fill();
      cx.fillStyle = 'rgba(0,0,0,.15)'; for (var i = 0; i < (bw * bh) / 260; i++) { circ(x + 4 + hash(b.id + i) * (bw - 8), y + 4 + hash(b.id * 3 + i) * (bh - 8), 1.6 + hash(i) * 1.4); cx.fill(); }
      cx.strokeStyle = c[2]; cx.lineWidth = 3; rr(x, y, bw, bh, 6); cx.stroke();
      cx.strokeStyle = 'rgba(255,255,255,.35)'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(x + 5, y + bh - 5); cx.lineTo(x + 5, y + 5); cx.lineTo(x + bw - 5, y + 5); cx.stroke();
    } else if (mat === 'metal') {
      if (bh > bw) {
        cx.fillStyle = '#334155'; rr(x, y, bw, bh, 4); cx.fill(); cx.strokeStyle = '#0f172a'; cx.lineWidth = 3; cx.stroke();
        cx.fillStyle = '#1e293b'; for (var yy = y + 6; yy < bh / 2 - 6; yy += 12) cx.fillRect(x + 4, yy, bw - 8, 8);
        for (yy = y + 8, i = 0; yy < bh / 2 - 6; yy += 12, i++) { cx.fillStyle = (i + Math.floor(tick / 10) + b.id) % 3 ? '#22c55e' : '#facc15'; cx.fillRect(x + bw - 10, yy + 1, 4, 4); }
      } else {
        var mg = cx.createLinearGradient(0, y, 0, y + bh); mg.addColorStop(0, c[0]); mg.addColorStop(1, c[1]);
        cx.fillStyle = mg; rr(x, y, bw, bh, 3); cx.fill(); cx.strokeStyle = c[2]; cx.lineWidth = 2.5; cx.stroke();
        cx.fillStyle = '#334155'; for (i = 8; i < bw - 4; i += 22) { circ(x + i, 0, 2.4); cx.fill(); }
      }
    } else if (mat === 'cell') {
      var pulse = .5 + .5 * Math.sin(tick / 8 + b.id);
      var gl = cx.createRadialGradient(0, 0, 4, 0, 0, 44); gl.addColorStop(0, 'rgba(250,204,21,' + (.35 * pulse) + ')'); gl.addColorStop(1, 'rgba(250,204,21,0)');
      cx.fillStyle = gl; circ(0, 0, 44); cx.fill();
      cx.fillStyle = '#475569'; rr(-8, y - 6, 16, 8, 2); cx.fill();
      var cg = cx.createLinearGradient(x, 0, x + bw, 0); cg.addColorStop(0, c[1]); cg.addColorStop(.4, c[0]); cg.addColorStop(1, c[1]);
      cx.fillStyle = cg; rr(x, y, bw, bh, 6); cx.fill(); cx.strokeStyle = c[2]; cx.lineWidth = 2.5; cx.stroke();
      cx.fillStyle = '#facc15'; cx.fillRect(x, -6, bw, 12);
      cx.fillStyle = '#111827'; cx.beginPath(); cx.moveTo(3, -bh * .38); cx.lineTo(-7, 2); cx.lineTo(0, 2); cx.lineTo(-3, bh * .38); cx.lineTo(8, -3); cx.lineTo(1, -3); cx.closePath(); cx.fill();
    }
    if (dmg > .25) crack(bw, bh, dmg);
    cx.restore();
  }
  function crack(bw, bh, dmg) {
    cx.strokeStyle = 'rgba(0,0,0,.6)'; cx.lineWidth = 1.5; cx.beginPath();
    cx.moveTo(-bw * .3, -bh * .3); cx.lineTo(0, 0); cx.lineTo(bw * .2, -bh * .1);
    if (dmg > .6) { cx.moveTo(0, 0); cx.lineTo(-bw * .1, bh * .35); cx.moveTo(bw * .2, -bh * .1); cx.lineTo(bw * .35, bh * .2); }
    cx.stroke();
  }

  // ================= effects =================
  var fx = { parts: [], pops: [], rings: [], trail: [], flash: 0 };
  function burst(x, y, col, n, kind, sp) {
    sp = sp || 8;
    for (var i = 0; i < n && fx.parts.length < 320; i++) {
      var a = Math.random() * Math.PI * 2, v = Math.random() * sp;
      fx.parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * .35, l: 36 + Math.random() * 20, L: 56, c: col, k: kind || 'sq', r: Math.random() * 6, s: 3 + Math.random() * 4 });
    }
  }
  function pop(x, y, t, c, big) { fx.pops.push({ x: x, y: y, t: t, c: c, l: 60, big: !!big }); }
  function ring(x, y, R) { fx.rings.push({ x: x, y: y, R: R, l: 30 }); fx.flash = .5; }
  function drawFx() {
    fx.rings = fx.rings.filter(function (r) { return r.l-- > 0; });
    fx.rings.forEach(function (r) {
      var k = 1 - r.l / 30;
      var g = cx.createRadialGradient(r.x, r.y, 0, r.x, r.y, r.R * (.4 + k));
      g.addColorStop(0, 'rgba(255,240,180,' + (1 - k) + ')'); g.addColorStop(.5, 'rgba(255,140,60,' + (.7 * (1 - k)) + ')'); g.addColorStop(1, 'rgba(255,80,40,0)');
      cx.fillStyle = g; circ(r.x, r.y, r.R * (.4 + k)); cx.fill();
      cx.strokeStyle = 'rgba(255,255,255,' + (1 - k) + ')'; cx.lineWidth = 6 * (1 - k); circ(r.x, r.y, r.R * (.3 + k * 1.1)); cx.stroke();
    });
    fx.parts = fx.parts.filter(function (p) { return p.l-- > 0; });
    fx.parts.forEach(function (p) {
      p.x += p.vx; p.y += p.vy; p.vy += p.k === 'smoke' ? -.05 : p.k === 'feather' ? .08 : .3; p.r += .1;
      if (p.k === 'feather') { p.vx *= .96; p.vy *= .95; }
      if (p.y > G - 2 && p.k !== 'smoke') { p.y = G - 2; p.vy *= -.3; p.vx *= .7; }
      cx.globalAlpha = Math.min(1, p.l / 30); cx.fillStyle = p.c;
      cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r);
      if (p.k === 'feather') { cx.beginPath(); cx.ellipse(0, 0, p.s * 1.6, p.s * .6, 0, 0, Math.PI * 2); cx.fill(); }
      else if (p.k === 'smoke') { var s = p.s * (2 + (p.L - p.l) / 10); circ(0, 0, s); cx.fill(); }
      else if (p.k === 'shard') { cx.beginPath(); cx.moveTo(0, -p.s); cx.lineTo(p.s * .7, p.s); cx.lineTo(-p.s * .7, p.s * .4); cx.closePath(); cx.fill(); }
      else cx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s);
      cx.restore();
    });
    cx.globalAlpha = 1;
    fx.pops = fx.pops.filter(function (p) { return p.l-- > 0; });
    cx.textAlign = 'center'; cx.textBaseline = 'alphabetic';
    fx.pops.forEach(function (p) {
      p.y -= .8; var sz = p.big ? 40 : 28;
      cx.globalAlpha = Math.min(1, p.l / 30); cx.font = '800 ' + sz + 'px ' + FONT;
      cx.lineWidth = 6; cx.strokeStyle = '#1d1440'; cx.strokeText(p.t, p.x, p.y); cx.fillStyle = p.c; cx.fillText(p.t, p.x, p.y);
    });
    cx.globalAlpha = 1;
  }

  // ================= scene =================
  // v: { sim, world, scale, dragging, pull, hud: {best}, title }
  var D2 = 0;
  function frame(ctx, v) {
    cx = ctx; tick++;
    var s = v.sim, world = v.world, SL = v.SL;
    ctx.save();
    var sh = s ? s.shake : 0;
    if (sh > .5) ctx.translate((Math.random() - .5) * sh, (Math.random() - .5) * sh);
    levelBackground(ctx, s, world, v.scale);
    liveBackground(world);
    if (!s) { titleScene(v); ctx.restore(); return; }
    slingBack(SL, world);
    var aiming = s.state === 'aim';
    var bx = SL.x + s.pull.x, by = SL.y + s.pull.y;
    if (aiming) band(SL, world, bx, by, false);
    // trail
    fx.trail.forEach(function (t, i) { cx.fillStyle = 'rgba(255,255,255,' + (.35 + .5 * i / fx.trail.length) + ')'; circ(t.x, t.y, t.r); cx.fill(); });
    s.statics.forEach(function (b) { if (b.mat !== 'plat') blockShape(b, true); });
    s.blocks.forEach(function (b) { if (!b.dead) block(b); });
    s.bugs.forEach(function (b) { if (!b.dead) bug(b); });
    s.birds.forEach(function (b) {
      if (b.dead) return;
      var v2 = b.velocity, sp = Math.sqrt(v2.x * v2.x + v2.y * v2.y);
      shadow(b.position.x, b.position.y, b.r);
      if (b.dashed && sp > 8) {
        cx.strokeStyle = 'rgba(255,255,255,.6)'; cx.lineWidth = 3;
        for (var k = -1; k <= 1; k++) { cx.beginPath(); cx.moveTo(b.position.x - v2.x * 2 + k * 8, b.position.y - v2.y * 2 + k * 8); cx.lineTo(b.position.x - v2.x * 5 + k * 8, b.position.y - v2.y * 5 + k * 8); cx.stroke(); }
      }
      var ang = b.touched ? b.angle : Math.atan2(v2.y, v2.x) * .5;
      var glow = b.kind === 'ember' && b.touched && !b.powerUsed ? .3 + .3 * Math.sin(tick / 2) : 0;
      bird(b.position.x, b.position.y, ang, b.kind, b.r, { mood: b.touched ? 'hit' : 'fly', seed: b.id, glow: glow, stretch: b.dashed && !b.touched ? .18 : 0 });
      if (s.canPower() && b === s.birds[0]) {
        cx.strokeStyle = 'rgba(255,255,255,' + (.5 + .4 * Math.sin(tick / 4)) + ')'; cx.lineWidth = 3;
        circ(b.position.x, b.position.y, b.r + 8 + 3 * Math.sin(tick / 4)); cx.stroke();
      }
    });
    if (aiming) {
      aimDots(s, SL);
      bird(bx, by, 0, s.cur, v.BIRDS[s.cur].r, { mood: v.dragging ? 'fly' : 'idle', seed: 1 });
      band(SL, world, bx, by, true);
    }
    slingFront(SL, world);
    // waiting birds
    var wait = s.queue, gap = wait.length > 1 ? Math.min(40, 118 / (wait.length - 1)) : 0;
    for (var i = 0; i < wait.length; i++) {
      var k2 = wait[i], R = v.BIRDS[k2].r * .72, wx = 140 - i * gap, wy = G - R + Math.min(0, Math.sin(tick / 12 + i * 1.7) * 7);
      shadow(wx, G - 2, R); bird(wx, wy, 0, k2, R, { mood: 'idle', seed: i + 5 });
    }
    drawHappies();
    drawFx();
    if (fx.flash > 0) { cx.fillStyle = 'rgba(255,255,255,' + fx.flash + ')'; cx.fillRect(-20, -20, W + 40, H + 40); fx.flash -= .05; }
    ctx.restore();
    hud(v);
  }
  function aimDots(s, SL) {
    if (!(Math.abs(s.pull.x) + Math.abs(s.pull.y) > 18)) return;
    var p = { x: SL.x + s.pull.x, y: SL.y + s.pull.y }, vv = { x: -s.pull.x * .2, y: -s.pull.y * .2 };
    for (var i = 0; i < 26; i++) {
      for (var k = 0; k < 2; k++) { vv.y += .2778; vv.x *= .995; vv.y *= .995; p.x += vv.x; p.y += vv.y; }
      if (i % 2 === 0) { cx.fillStyle = 'rgba(255,255,255,' + (.95 - i / 30) + ')'; circ(p.x, p.y, 5.5 - i / 8); cx.fill(); }
    }
  }
  function pill(x, y, w, h) { cx.fillStyle = 'rgba(20,12,50,.55)'; rr(x, y, w, h, h / 2); cx.fill(); }
  function hud(v) {
    var s = v.sim, lv = s.lv;
    cx.textBaseline = 'middle';
    // level name, centered
    var label = (lv.world + 1) + '-' + lv.n + '  ' + lv.name;
    cx.font = '800 26px ' + FONT; var tw = cx.measureText(label).width + 40;
    pill(600 - tw / 2, 14, tw, 44); cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.fillText(label, 600, 37);
    // score, right
    cx.textAlign = 'right'; cx.font = '800 34px ' + FONT;
    cx.lineWidth = 6; cx.strokeStyle = '#1d1440'; var sc = s.score.toLocaleString('en-US');
    cx.strokeText(sc, 1180, 38); cx.fillStyle = '#ffd23f'; cx.fillText(sc, 1180, 38);
    cx.font = '700 20px ' + FONT; cx.strokeText('Best ' + (v.best || 0).toLocaleString('en-US'), 1180, 72);
    cx.fillStyle = '#fff'; cx.fillText('Best ' + (v.best || 0).toLocaleString('en-US'), 1180, 72);
    var boss = s.boss();
    if (boss && !boss.dead) {
      var f = Math.max(0, boss.hp / boss.hp0), bw = 300;
      pill(600 - bw / 2 - 10, 66, bw + 20, 30);
      cx.fillStyle = '#3b0764'; rr(600 - bw / 2, 73, bw, 16, 8); cx.fill();
      var bg2 = cx.createLinearGradient(600 - bw / 2, 0, 600 + bw / 2, 0); bg2.addColorStop(0, '#f43f5e'); bg2.addColorStop(1, '#a855f7');
      cx.fillStyle = bg2; rr(600 - bw / 2, 73, bw * f, 16, 8); cx.fill();
      cx.fillStyle = '#fff'; cx.font = '800 15px ' + FONT; cx.textAlign = 'center'; cx.fillText('BOSS', 600, 82);
    }
    if (s.state === 'aim' && !v.dragging && v.showHelp) {
      cx.font = '700 22px ' + FONT; cx.textAlign = 'left';
      var t = 'Drag back anywhere and let go';
      pill(60, 330, cx.measureText(t).width + 30, 40); cx.fillStyle = '#fff'; cx.fillText(t, 75, 351);
    }
    if (v.tapHint && s.canPower()) {
      cx.font = '800 26px ' + FONT; cx.textAlign = 'center';
      var t2 = 'Tap!'; cx.lineWidth = 6; cx.strokeStyle = '#1d1440';
      var b = s.birds[0]; cx.strokeText(t2, b.position.x, b.position.y - b.r - 30); cx.fillStyle = '#fff'; cx.fillText(t2, b.position.x, b.position.y - b.r - 30);
    }
  }
  // the title screen scene: birds hopping, bugs grinning on a little tower
  function titleScene(v) {
    var world = v.world;
    var SL = { x: 190, y: 432 };
    slingBack(SL, world); slingFront(SL, world);
    ['sky', 'lilac', 'mint', 'ember'].forEach(function (k, i) {
      var R = [24, 21, 22, 26][i], x = 330 + i * 70, hop = Math.max(0, Math.sin(tick / 14 + i * 1.3)) * 26;
      shadow(x, G - 2, R); bird(x, G - R - hop, 0, k, R, { mood: hop > 10 ? 'fly' : 'idle', seed: i });
    });
    var fake = function (x, y, r, id, boss, kind) { return { position: { x: x, y: y }, r: r, angle: 0, id: id, hp: 1, hp0: 1, boss: boss, kind: kind || 'm' }; };
    cx.save(); cx.globalAlpha = 1;
    block({ mat: 'wood', shape: 'rect', w: 20, h: 90, position: { x: 900, y: G - 45 }, angle: 0, hp: 1, hp0: 1, id: 1 });
    block({ mat: 'wood', shape: 'rect', w: 20, h: 90, position: { x: 1020, y: G - 45 }, angle: 0, hp: 1, hp0: 1, id: 2 });
    block({ mat: 'book', shape: 'rect', w: 150, h: 20, position: { x: 960, y: G - 100 }, angle: 0, hp: 1, hp0: 1, id: 3 });
    bug(fake(960, G - 20, 20, 3, false, 's'));
    bug(fake(960, G - 156, 46, 9, true));
    bug(fake(1080, G - 26, 26, 5, false, 'l'));
    cx.restore();
  }
  // a single bird portrait for menus and tips
  function portrait(ctx, kind, size) {
    cx = ctx; ctx.save(); ctx.translate(size / 2, size / 2 + size * .08);
    var R = size * .3; bird(0, 0, 0, kind, R, { mood: 'idle', seed: 3 });
    ctx.restore();
  }
  function thumb(ctx, world, w, h) {
    cx = ctx; ctx.save(); ctx.scale(w / W, h / H);
    var Wd = WORLDS[world];
    ctx.drawImage(layer(.5, Wd.sky), 0, 0, W, H);
    var saved = cx; cx = ctx; if (Wd.skyLive) Wd.skyLive(); clouds(world); cx = saved;
    ctx.drawImage(layer(.5, Wd.land), 0, 0, W, H);
    ctx.restore();
  }

  function trailPush(b) { fx.trail.push({ x: b.position.x, y: b.position.y, r: 3 + (fx.trail.length % 3 === 0 ? 1.5 : 0) }); if (fx.trail.length > 70) fx.trail.shift(); }
  function resetFx() { fx.parts = []; fx.pops = []; fx.rings = []; fx.trail = []; fx.flash = 0; happies = []; }

  function clearCache() { cache = { key: '' }; }
  return { init: init, frame: frame, clearCache: clearCache, happy: happy, heart: heart, grump: function (c, x, y, r, kind, mood) { cx = c; grump(x, y, r, GRUMP[kind], mood, 1, { boss: kind === 'boss' }); }, portrait: portrait, thumb: thumb, burst: burst, pop: pop, ring: ring, trailPush: trailPush,
    resetFx: resetFx, LOOKS: LOOKS, WORLDS: WORLDS, fx: fx, MCOL: MCOL };
})();
