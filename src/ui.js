// Happy Birds UI: screens, input, sound, saved progress and the game loop.
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var W = Core.W, H = Core.H, LEVELS = Core.LEVELS;
  Draw.init(function (w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; });

  // ---------- saved progress ----------
  var KEY = 'angry-nerds-v1';
  var save = { stars: {}, best: {}, sound: true, seen: {}, taps: 0, help: 0 };
  try { var raw = localStorage.getItem(KEY); if (raw) { var o = JSON.parse(raw); for (var k in o) save[k] = o[k]; } } catch (e) { }
  function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { } }
  function unlocked(i) { return i === 0 || (save.stars[i - 1] || 0) > 0; }
  function worldStars(w) { var n = 0; for (var i = w * 10; i < w * 10 + 10; i++) n += save.stars[i] || 0; return n; }

  // ---------- sound (all made in code) ----------
  var AC = null, master = null, noiseBuf = null, lastSfx = {};
  function audio() {
    if (!AC) {
      try {
        AC = new (window.AudioContext || window.webkitAudioContext)();
        master = AC.createGain(); master.gain.value = .55; master.connect(AC.destination);
        noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
        var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      } catch (e) { AC = null; }
    }
    if (AC && AC.state === 'suspended') { try { AC.resume(); } catch (e) { } }
  }
  function ok(name, gap) {
    if (!save.sound || !AC) return false;
    var t = AC.currentTime; if (lastSfx[name] && t - lastSfx[name] < (gap || .05)) return false;
    lastSfx[name] = t; return true;
  }
  function tone(f, dur, type, vol, f2, delay) {
    var t = AC.currentTime + (delay || 0), o = AC.createOscillator(), g = AC.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || .3, t + .01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .02);
  }
  function noise(dur, vol, type, f, f2, q, delay) {
    var t = AC.currentTime + (delay || 0), s = AC.createBufferSource(), fl = AC.createBiquadFilter(), g = AC.createGain();
    s.buffer = noiseBuf; fl.type = type || 'lowpass'; fl.frequency.setValueAtTime(f || 1000, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
    fl.Q.value = q || 1; g.gain.setValueAtTime(vol || .3, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(master); s.start(t, Math.random() * .5); s.stop(t + dur + .02);
  }
  var SFX = {
    click: function () { if (ok('click')) tone(660, .06, 'triangle', .2, 880); },
    stretch: function (k) { if (ok('stretch', .07)) tone(180 + k * 3, .07, 'triangle', .08, 220 + k * 3); },
    launch: function () { if (!ok('launch')) return; noise(.3, .25, 'bandpass', 500, 2200, 2); tone(520, .18, 'sine', .22, 1100); tone(900, .12, 'sine', .12, 1500, .08); },
    chirp: function () { if (!ok('chirp', .3)) return; tone(1300, .07, 'sine', .12, 1800); tone(1500, .08, 'sine', .1, 2100, .09); },
    wood: function (v) { if (!ok('wood', .06)) return; noise(.1, .2 * v, 'lowpass', 700); tone(150, .12, 'triangle', .25 * v, 90); },
    book: function (v) { if (!ok('book', .06)) return; noise(.08, .2 * v, 'bandpass', 900, 500, 1.5); tone(220, .08, 'triangle', .14 * v, 140); },
    glass: function (v) { if (!ok('glass', .05)) return; for (var i = 0; i < 3; i++) tone(2200 + Math.random() * 2400, .18, 'sine', .07 * v, null, i * .02); noise(.12, .1 * v, 'highpass', 4000); },
    stone: function (v) { if (!ok('stone', .07)) return; noise(.18, .3 * v, 'lowpass', 380); tone(85, .18, 'sine', .3 * v, 55); },
    metal: function (v) { if (!ok('metal', .07)) return; [523, 787, 1103, 1490].forEach(function (f, i) { tone(f, .45 - i * .07, 'sine', .07 * v); }); noise(.05, .1 * v, 'highpass', 3000); },
    crack: function (mat) {
      if (!ok('crack' + mat, .04)) return;
      if (mat === 'glass') { for (var i = 0; i < 5; i++) tone(2600 + Math.random() * 3000, .25, 'sine', .08, null, i * .025); noise(.25, .25, 'highpass', 3500); }
      else if (mat === 'metal') { SFX.metal(1.3); noise(.3, .3, 'bandpass', 1800, 400, 3); }
      else if (mat === 'stone') { noise(.35, .45, 'lowpass', 600, 150); tone(70, .3, 'sine', .3, 40); }
      else if (mat === 'book') { noise(.2, .35, 'bandpass', 1400, 600, 1); tone(300, .1, 'square', .05, 120); }
      else { noise(.22, .4, 'bandpass', 1100, 400, 1.2); tone(200, .15, 'square', .06, 80); }
    },
    squash: function (boss) {
      if (!ok('squash', .05)) return;
      var base = boss ? 392 : 660;
      [1, 1.25, 1.5, 2].forEach(function (k, i) { tone(base * k, .16, 'triangle', .14, base * k * 1.02, i * .06); });
      tone(base * 3, .25, 'sine', .06, null, .24);
    },
    ouch: function (boss) { if (!ok('ouch', boss ? .25 : .15)) return; if (boss) { tone(260, .2, 'triangle', .14, 180); tone(200, .2, 'sine', .1, 150, .08); } else tone(900, .12, 'sine', .1, 1400); },
    split: function () { if (!ok('split')) return; [800, 1050, 1300].forEach(function (f, i) { tone(f, .09, 'sine', .18, f * 1.4, i * .05); }); },
    dash: function () { if (!ok('dash')) return; noise(.35, .3, 'bandpass', 700, 3500, 3); tone(220, .3, 'sawtooth', .08, 880); },
    boom: function () { if (!ok('boom', .08)) return; noise(.8, .7, 'lowpass', 1400, 90); tone(95, .7, 'sine', .45, 35); noise(.15, .3, 'highpass', 2000); },
    pop: function () { if (!ok('pop', .05)) return; tone(1600, .06, 'sine', .2, 500); noise(.05, .15, 'highpass', 3000); },
    fizz: function () { if (!ok('fizz', .1)) return; noise(.08, .06, 'highpass', 5000); },
    poof: function () { if (ok('poof', .1)) noise(.2, .12, 'bandpass', 1600, 700, 1); },
    star: function (n) { if (!save.sound || !AC) return; var f = [784, 988, 1319][n]; tone(f, .5, 'sine', .25); tone(f * 2, .3, 'sine', .08); },
    win: function () { if (!save.sound || !AC) return; [523, 659, 784, 1047].forEach(function (f, i) { tone(f, .22, 'triangle', .2, null, i * .11); }); tone(1319, .5, 'sine', .15, null, .45); },
    lose: function () { if (!save.sound || !AC) return; [440, 392, 330, 262].forEach(function (f, i) { tone(f, .28, 'triangle', .18, f * .97, i * .16); }); }
  };

  // ---------- canvas fit ----------
  var cv = $('cv'), ctx = cv.getContext('2d'), board = $('board');
  var fit = { s: 1, dpr: 1, bg: 1 };
  function resize() {
    var vw = window.innerWidth, vh = window.innerHeight;
    var s = Math.min(vw / W, vh / H);
    var cw = Math.floor(W * s), ch = Math.floor(H * s);
    board.style.width = cw + 'px'; board.style.height = ch + 'px';
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
    fit = { s: s, dpr: dpr, bg: Math.max(.5, Math.round(s * dpr * 4) / 4) };
    document.documentElement.style.setProperty('--u', (cw / 100) + 'px');
    $('rotate').hidden = !(vh > vw * 1.1 && !save.rotOk);
  }
  window.addEventListener('resize', resize);

  // ---------- game state ----------
  var sim = null, screen = 'title', paused = false, menuWorld = 0, titleWorld = 0;
  var drag = null, lastStretch = 0, resultT = null;
  var hooks = {
    hit: function (h) {
      var E = h.E; if (E < 6) return;
      var v = Math.min(1, E / 120), a = h.a, b = h.b;
      var blk = a.label === 'block' ? a : b.label === 'block' ? b : null;
      if (blk) SFX[blk.mat === 'cell' ? 'metal' : blk.mat] && SFX[blk.mat === 'cell' ? 'metal' : blk.mat](v);
      else if (a.label === 'bug' || b.label === 'bug') SFX.book(v * .6);
      else SFX.wood(v * .6);
      if (E > 30) Draw.burst(h.x, h.y, 'rgba(255,255,255,.8)', 3, 'smoke', 2);
      if (blk && blk.mat === 'metal' && E > 30) Draw.burst(h.x, h.y, '#fde047', 5, 'sq', 5);
    },
    break: function (b) {
      var p = b.position, m = b.mat;
      if (m === 'glass') Draw.burst(p.x, p.y, 'rgba(210,245,255,.95)', 16, 'shard', 7);
      else if (m === 'wood') { Draw.burst(p.x, p.y, '#d9a15b', 12, 'shard', 7); Draw.burst(p.x, p.y, '#7a4a1e', 5, 'sq', 5); }
      else if (m === 'book') { Draw.burst(p.x, p.y, '#fff8e7', 10, 'feather', 6); Draw.burst(p.x, p.y, Draw.MCOL.book[0], 6, 'sq', 6); }
      else if (m === 'stone') { Draw.burst(p.x, p.y, '#8b95a1', 14, 'sq', 6); Draw.burst(p.x, p.y, 'rgba(200,200,200,.6)', 5, 'smoke', 2); }
      else if (m === 'metal') { Draw.burst(p.x, p.y, '#94a3b8', 12, 'sq', 6); Draw.burst(p.x, p.y, '#fde047', 10, 'sq', 8); }
      Draw.pop(p.x, p.y, '+' + Core.MAT[m].score, '#ffd23f');
      SFX.crack(m);
    },
    kill: function (d) {
      var b = d.b, p = b.position;
      if (b.bubble) { Draw.burst(p.x, p.y, 'rgba(220,240,255,.9)', 16, 'sq', 5); Draw.burst(p.x, p.y, 'rgba(255,180,230,.8)', 8, 'sq', 4); SFX.pop(); }
      if (!d.fell) { Draw.happy(b); Draw.burst(p.x, p.y, '#fff3b0', b.boss ? 24 : 12, 'sq', b.boss ? 9 : 6); Draw.burst(p.x, p.y, '#ffb3d1', b.boss ? 16 : 8, 'feather', 5); }
      Draw.pop(p.x, Math.min(p.y, H - 40) - b.r - 30, (b.boss ? '25,000' : '5,000'), '#ffd23f', b.boss);
      SFX.squash(b.boss);
    },
    ouch: function (b) { SFX.ouch(b.boss); },
    boom: function (d) {
      Draw.ring(d.x, d.y, d.R); Draw.burst(d.x, d.y, 'rgba(90,70,90,.55)', 14, 'smoke', 3); Draw.burst(d.x, d.y, '#ffb43a', 20, 'sq', 10);
      SFX.boom();
    },
    launch: function () { SFX.launch(); Draw.fx.trail.length = 0; },
    split: function (b) { SFX.split(); Draw.burst(b.position.x, b.position.y, '#ffd6ec', 14, 'sq', 5); },
    dash: function (b) { SFX.dash(); Draw.burst(b.position.x, b.position.y, '#ffffff', 10, 'feather', 5); },
    poof: function (b) { SFX.poof(); Draw.burst(b.position.x, b.position.y, Draw.LOOKS[b.kind].body[1], 8, 'feather', 4); Draw.burst(b.position.x, b.position.y, 'rgba(255,255,255,.7)', 4, 'smoke', 2); },
    ready: function () { SFX.chirp(); },
    won: function (s) {
      SFX.win();
      for (var i = 0; i < s.spare; i++) Draw.pop(140 - i * 34, Core.G - 60 - i * 10, '+10,000', '#ffd23f');
      var id = s.index, prevStars = save.stars[id] || 0, prevBest = save.best[id] || 0;
      save.stars[id] = Math.max(prevStars, s.stars); save.best[id] = Math.max(prevBest, s.score); store();
      resultT = setTimeout(function () { showResult(true, s, s.score > prevBest); }, 1400);
    },
    lost: function (s) { SFX.lose(); resultT = setTimeout(function () { showResult(false, s, false); }, 700); }
  };

  function startLevel(i) {
    clearTimeout(resultT);
    Draw.resetFx();
    sim = new Core.Sim(i, hooks);
    screen = 'game'; paused = false; drag = null;
    showOnly(null);
    $('hudBtns').hidden = false;
    var lv = LEVELS[i];
    if (lv.hint && !save.seen[lv.hint]) showTip(lv.hint);
    snap();
  }

  // ---------- input ----------
  function pt(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; }
  cv.addEventListener('pointerdown', function (e) {
    audio();
    if (screen !== 'game' || paused || !sim) return;
    e.preventDefault();
    if (sim.state === 'aim') {
      drag = { id: e.pointerId, p: pt(e) }; lastStretch = 0;
      try { cv.setPointerCapture(e.pointerId); } catch (er) { }
      SFX.stretch(0);
    } else if (sim.state === 'fly' && sim.canPower()) {
      if (sim.power()) { save.taps = (save.taps || 0) + 1; store(); }
    }
  });
  cv.addEventListener('pointermove', function (e) {
    if (!drag || drag.id !== e.pointerId || !sim || sim.state !== 'aim') return;
    var p = pt(e), pull = sim.setPull(p.x - drag.p.x, p.y - drag.p.y), l = Math.sqrt(pull.x * pull.x + pull.y * pull.y);
    if (Math.abs(l - lastStretch) > 22) { SFX.stretch(l / 4); lastStretch = l; }
  });
  function endDrag(e) {
    if (!drag || drag.id !== e.pointerId) return;
    drag = null;
    if (sim && sim.state === 'aim') { if (sim.release()) { save.help = 1; store(); } }
  }
  cv.addEventListener('pointerup', endDrag);
  cv.addEventListener('pointercancel', function (e) { if (drag && drag.id === e.pointerId) { drag = null; if (sim) sim.setPull(0, 0); } });
  document.addEventListener('keydown', function (e) {
    if (screen !== 'game') return;
    if (e.key === 'Escape' || e.key === 'p') { paused ? resume() : pause(); }
    else if (e.key === ' ' && sim && sim.canPower()) { e.preventDefault(); sim.power(); }
    else if (e.key === 'r' && !paused) startLevel(sim.index);
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden && screen === 'game' && !paused && sim && sim.state !== 'won' && sim.state !== 'lost') pause(); });

  // ---------- screens ----------
  var SCREENS = ['sTitle', 'sWorlds', 'sLevels', 'sPause', 'sResult', 'sTip'];
  function showOnly(id) { SCREENS.forEach(function (s) { $(s).hidden = s !== id; }); }
  function goTitle() { screen = 'title'; sim = null; $('hudBtns').hidden = true; showOnly('sTitle'); snap(); }
  function goWorlds() {
    screen = 'worlds'; sim = null; $('hudBtns').hidden = true; showOnly('sWorlds');
    $('worldCards').innerHTML = Draw.WORLDS.map(function (w, i) {
      var open = unlocked(i * 10);
      return '<button class="wcard" data-w="' + i + '"' + (open ? '' : ' disabled') + '><canvas width="240" height="128" data-thumb="' + i + '"></canvas>' +
        '<b>' + w.name + '</b><span>' + (open ? starSvg(1) + ' ' + worldStars(i) + ' / 30' : lockSvg() + ' Clear ' + i + '-10 to open') + '</span></button>';
    }).join('');
    document.querySelectorAll('[data-thumb]').forEach(function (c) { Draw.thumb(c.getContext('2d'), +c.dataset.thumb, 240, 128); });
    document.querySelectorAll('.wcard').forEach(function (b) { b.onclick = function () { SFX.click(); goLevels(+b.dataset.w); }; });
    snap();
  }
  function goLevels(w) {
    menuWorld = w; titleWorld = w; screen = 'levels'; sim = null; $('hudBtns').hidden = true; showOnly('sLevels');
    $('lvTitle').textContent = Draw.WORLDS[w].name;
    var html = '';
    for (var i = w * 10; i < w * 10 + 10; i++) {
      var open = unlocked(i), st = save.stars[i] || 0, lv = LEVELS[i];
      html += '<button class="lv' + (lv.boss ? ' boss' : '') + '" data-i="' + i + '"' + (open ? '' : ' disabled') + ' aria-label="Level ' + (w + 1) + '-' + lv.n + (open ? ', ' + st + ' stars' : ', locked') + '">' +
        (open ? '<b>' + lv.n + '</b><span class="st">' + [0, 1, 2].map(function (k) { return starSvg(k < st); }).join('') + '</span>' : lockSvg()) + '</button>';
    }
    $('lvGrid').innerHTML = html;
    document.querySelectorAll('.lv').forEach(function (b) { b.onclick = function () { SFX.click(); startLevel(+b.dataset.i); }; });
    snap();
  }
  function pause() { if (screen !== 'game') return; paused = true; drag = null; showOnly('sPause'); syncSound(); }
  function resume() { paused = false; showOnly(null); }
  function showTip(kind) {
    paused = true; showOnly('sTip');
    var k = Core.BIRDS[kind], text = { split: 'Tap the screen while she flies and she splits into three.', dash: 'Tap the screen in flight and he dashes forward, smashing through glass, wood and books.', bomb: 'Tap the screen to make her burst with a big blast. She also goes off a moment after she lands.' }[k.power];
    $('tipName').textContent = 'Meet ' + k.name + '!';
    $('tipText').textContent = text;
    var c = $('tipBird'), g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); Draw.portrait(g, kind, c.width);
    save.seen[kind] = 1; store();
  }
  function showResult(won, s, newBest) {
    if (screen !== 'game' || sim !== s) return;
    showOnly('sResult');
    var last = s.index === LEVELS.length - 1;
    $('resTitle').textContent = won ? (last ? 'You beat Happy Birds!' : (s.lv.boss ? 'The boss is happy!' : 'Level cleared!')) : 'The grumps are still grumpy';
    $('resStars').innerHTML = [0, 1, 2].map(function (k) { return '<i class="big' + (won && k < s.stars ? ' on' : '') + '" style="animation-delay:' + (k * .35 + .2) + 's">' + starSvg(won && k < s.stars) + '</i>'; }).join('');
    $('resScore').textContent = s.score.toLocaleString('en-US');
    $('resBest').textContent = newBest ? 'New best score!' : 'Best ' + (save.best[s.index] || 0).toLocaleString('en-US');
    $('resNote').textContent = won ? (s.spare ? s.spare + ' spare bird' + (s.spare > 1 ? 's' : '') + ' gave ' + (s.spare * 10000).toLocaleString('en-US') + ' bonus points.' : '') :
      (s.alive() === 1 ? 'Just one grump left. Try a different angle.' : s.alive() + ' grumps left. Try hitting the bottom of the towers.');
    $('bNext').hidden = !won;
    $('bNext').textContent = last ? 'All worlds' : 'Next';
    $('bRetry').className = won ? '' : 'main';
    if (won) for (var k = 0; k < s.stars; k++) (function (n) { setTimeout(function () { SFX.star(n); }, 200 + n * 350); })(k);
  }

  // buttons
  function on(id, f) { $(id).addEventListener('click', function () { audio(); SFX.click(); f(); }); }
  on('bPlay', function () {
    if (!(save.stars[0] > 0)) startLevel(0); else goWorlds();
  });
  on('bWorldsBack', goTitle);
  on('bLevelsBack', goWorlds);
  on('bPause', pause);
  on('bRestart', function () { if (sim) startLevel(sim.index); });
  on('bResume', resume);
  on('bPRestart', function () { startLevel(sim.index); });
  on('bPLevels', function () { goLevels(sim.lv.world); });
  on('bTipOk', function () { resume(); });
  on('bRetry', function () { startLevel(sim.index); });
  on('bResLevels', function () { goLevels(sim.lv.world); });
  on('bNext', function () {
    var n = sim.index + 1;
    if (n >= LEVELS.length) goWorlds();
    else if (n % 10 === 0) goLevels(n / 10);
    else startLevel(n);
  });
  on('bRotOk', function () { save.rotOk = 1; store(); $('rotate').hidden = true; });
  ['bSound', 'bPSound'].forEach(function (id) { on(id, function () { save.sound = !save.sound; store(); syncSound(); }); });
  function syncSound() { ['bSound', 'bPSound'].forEach(function (id) { $(id).innerHTML = (save.sound ? soundSvg(true) + ' Sound on' : soundSvg(false) + ' Sound off'); $(id).setAttribute('aria-pressed', save.sound); }); }

  function starSvg(onn) { return '<svg viewBox="0 0 24 24" class="star' + (onn ? ' on' : '') + '" aria-hidden="true"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z"/></svg>'; }
  function lockSvg() { return '<svg viewBox="0 0 24 24" class="lock" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke-width="2.6"/></svg>'; }
  function soundSvg(onn) { return '<svg viewBox="0 0 24 24" class="ico" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/>' + (onn ? '<path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke-width="2.2"/>' : '<path d="M16 9l5 6M21 9l-5 6" fill="none" stroke-width="2.4"/>') + '</svg>'; }

  // keep place across a page reload
  function snap() {
    var h = window.claude && window.claude.hot;
    if (h && h.snapshot) try { h.snapshot(function () { return { screen: screen, level: sim ? sim.index : null, world: menuWorld }; }); } catch (e) { }
  }
  function boot(d) {
    d = d || {};
    resize(); syncSound();
    if (d.screen === 'game' && d.level != null && unlocked(d.level)) startLevel(d.level);
    else if (d.screen === 'levels') goLevels(d.world || 0);
    else if (d.screen === 'worlds') goWorlds();
    else goTitle();
    requestAnimationFrame(loop);
  }

  // ---------- loop ----------
  var last = 0, acc = 0, STEP = 1000 / 60;
  function loop(t) {
    requestAnimationFrame(loop);
    if (!last) last = t;
    var dt = Math.min(100, t - last); last = t;
    if (sim && screen === 'game' && !paused) {
      acc += dt; var n = 0;
      while (acc >= STEP && n < 4) {
        sim.update(); acc -= STEP; n++;
        var b = sim.birds[0];
        if (sim.state === 'fly' && b && !b.dead && sim.flyT % 3 === 0) Draw.trailPush(b);
        if (b && b.kind === 'ember' && b.touched && !b.powerUsed && !b.dead && sim.frame % 6 === 0) { SFX.fizz(); Draw.burst(b.position.x, b.position.y - b.r, '#ffd23f', 2, 'sq', 3); }
      }
      if (n === 4) acc = 0;
    }
    ctx.setTransform(fit.s * fit.dpr, 0, 0, fit.s * fit.dpr, 0, 0);
    Draw.frame(ctx, {
      sim: screen === 'game' ? sim : null, world: sim && screen === 'game' ? sim.lv.world : titleWorld, scale: fit.bg, SL: Core.SL, BIRDS: Core.BIRDS,
      dragging: !!drag, best: sim ? save.best[sim.index] || 0 : 0, showHelp: !save.help && sim && sim.index === 0,
      tapHint: (save.taps || 0) < 3
    });
  }

  if (document.fonts && document.fonts.load) document.fonts.load('800 20px "Baloo 2"').then(function () { Draw.clearCache(); }, function () { });
  var hot = window.claude && window.claude.hot;
  if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data || {});
})();
