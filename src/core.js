// Happy Birds core: physics, rules and the 30 levels.
// No DOM in this file, so the same code runs in the browser and in the Node test runner.
var Core = (function (M) {
  'use strict';
  var Engine = M.Engine, Bodies = M.Bodies, Composite = M.Composite, Body = M.Body,
      Sleeping = M.Sleeping, Events = M.Events;

  var W = 1200, H = 640, G = 580;
  var SL = { x: 190, y: 432 };          // slingshot pouch
  var MAXP = 125, POW = 0.2, SUB = 2;   // max pull, pull->speed, physics substeps per frame

  var MAT = {
    wood:  { hp: 90,  den: .0012, fr: .8,  score: 500 },
    book:  { hp: 110, den: .0013, fr: .9,  score: 500 },
    glass: { hp: 28,  den: .0010, fr: .4,  score: 300 },
    stone: { hp: 600, den: .0028, fr: .9,  score: 800 },
    metal: { hp: 900, den: .0034, fr: .7,  score: 1000 },
    cell:  { hp: 40,  den: .0012, fr: .7,  score: 1000 }
  };
  var BIRDS = {
    sky:   { r: 24, den: .0045, power: null,    name: 'Skye'  },
    lilac: { r: 21, den: .0042, power: 'split', name: 'Lila'  },
    mint:  { r: 22, den: .0046, power: 'dash',  name: 'Minty' },
    ember: { r: 26, den: .0050, power: 'bomb',  name: 'Ember' }
  };
  // how hard each bird hits each material (soft birds bounce off stone and metal)
  var HITMUL = {
    sky:   { wood: 1,   book: 1,   glass: 1.3, stone: .45, metal: .3,  cell: 1, bug: 1,   boss: .6 },
    lilac: { wood: .9,  book: .9,  glass: 2,   stone: .35, metal: .25, cell: 1, bug: 1.2, boss: .5 },
    mint:  { wood: 1.1, book: 1.1, glass: 1.5, stone: .5,  metal: .3,  cell: 1, bug: 1,   boss: .7 },
    ember: { wood: .9,  book: .9,  glass: 1,   stone: .6,  metal: .45, cell: 1, bug: 1,   boss: .6 }
  };
  var DASHMUL = { wood: 2, book: 2, glass: 2, stone: 1.4, metal: 1.2, cell: 1, bug: 1, boss: 1.6 };
  var BOMBMUL = { wood: 1, book: 1, glass: 1.2, stone: 1.5, metal: 1.8, cell: 1 };
  var BUGS = {
    s:    { r: 16, hp: 12,   den: .0010 },
    m:    { r: 20, hp: 20,   den: .0010 },
    l:    { r: 26, hp: 45,   den: .0011 },
    h:    { r: 21, hp: 90,   den: .0012, helmet: 1 },
    boss: { r: 46, hp: 2400, den: .0018, boss: 1 }
  };
  var BUG_SCORE = 5000, BOSS_SCORE = 25000, SPARE = 10000;

  // ---------- levels ----------
  // Each build(b) places things with the builder b. yb = the bottom edge of a piece.
  var LEVELS = [
    // ===== World 1: Schoolyard =====
    { name: 'First flight', birds: ['sky', 'sky', 'sky'], build: function (b) {
      var t = b.hut(840, G, 110, 70, 'wood'); b.bug(840, G, 'm'); b.bug(840, t, 'm');
    } },
    { name: 'Double trouble', birds: ['sky', 'sky', 'sky'], build: function (b) {
      var t = b.hut(760, G, 100, 80, 'wood'); b.bug(760, G, 's'); b.bug(760, t, 'm');
      t = b.hut(990, G, 120, 80, 'book'); b.bug(990, G, 'm');
      t = b.hut(990, t, 90, 60, 'book'); b.bug(990, t, 's');
    } },
    { name: 'Lila splits', birds: ['lilac', 'lilac', 'sky'], hint: 'lilac', build: function (b) {
      [700, 860, 1020].forEach(function (x, i) {
        var t = b.hut(x, G, 84, 64, i === 1 ? 'book' : 'wood'); b.bug(x, G, 's');
        if (i === 1) b.bug(x, t, 'm');
      });
    } },
    { name: 'Book tower', birds: ['sky', 'lilac', 'sky'], build: function (b) {
      var t = b.hut(880, G, 130, 80, 'book'); b.bug(880, G, 'm');
      b.bug(880, t, 's'); t = b.hut(880, t, 110, 70, 'book');
      b.bug(880, t, 's'); t = b.hut(880, t, 86, 60, 'wood'); b.bug(880, t, 'm');
    } },
    { name: 'King of the hill', birds: ['lilac', 'sky', 'lilac'], build: function (b) {
      b.plat(930, G - 100, 300, 100);
      var t = b.hut(860, G - 100, 96, 70, 'wood'); b.bug(860, G - 100, 's'); b.bug(860, t, 's');
      t = b.hut(1000, G - 100, 96, 90, 'book'); b.bug(1000, G - 100, 'm'); b.bug(1000, t, 'm');
      b.bug(735, G, 's');
    } },
    { name: 'Book fort', birds: ['sky', 'lilac', 'sky', 'lilac'], build: function (b) {
      b.hut(770, G, 130, 90, 'book'); b.hut(950, G, 130, 90, 'book');
      b.slab(860, G - 110, 320, 'wood');
      var t = b.hut(860, G - 130, 150, 70, 'wood');
      b.bug(770, G, 'm'); b.bug(950, G, 'm'); b.bug(860, G - 130, 'm'); b.bug(860, t, 's');
    } },
    { name: 'Glass lunchbox', birds: ['lilac', 'sky', 'lilac'], build: function (b) {
      var t = b.hut(790, G, 110, 80, 'glass'); b.bug(790, G, 'm'); b.bug(790, t, 's');
      t = b.hut(980, G, 120, 80, 'wood'); b.bug(980, G, 'm');
      b.bug(980, t, 's'); t = b.hut(980, t, 100, 60, 'glass'); b.tri(980, t, 100, 40, 'wood');
    } },
    { name: 'Power cell', birds: ['sky', 'lilac', 'sky'], build: function (b) {
      var t = b.hut(850, G, 170, 90, 'wood');
      b.cell(850, G); b.bug(808, G, 's'); b.bug(892, G, 's');
      b.bug(850, t, 'm'); t = b.hut(850, t, 120, 70, 'book');
      b.tri(850, t, 120, 44, 'wood');
      t = b.hut(1060, G, 100, 100, 'wood'); b.bug(1060, G, 'm'); b.bug(1060, t, 's');
    } },
    { name: 'Tall order', birds: ['lilac', 'sky', 'lilac', 'sky'], build: function (b) {
      var t = G;
      for (var i = 0; i < 3; i++) { b.bug(780, t, i === 2 ? 'm' : 's'); t = b.hut(780, t, 110 - i * 10, 70, 'wood'); }
      b.bug(780, t, 's');
      t = G;
      for (i = 0; i < 3; i++) { b.bug(1010, t, 's'); t = b.hut(1010, t, 120 - i * 10, 70, i === 1 ? 'glass' : 'book', 'book'); }
      b.bug(1010, t, 'm');
    } },
    { name: 'Glitch King', boss: true, birds: ['sky', 'lilac', 'sky', 'lilac', 'sky', 'lilac'], build: function (b) {
      b.plat(990, G - 60, 260, 60);
      b.post(890, G - 60, 24, 130, 'book'); b.post(1090, G - 60, 24, 130, 'book');
      b.slab(990, G - 190, 250, 'wood', 22);
      b.cell(940, G - 60);
      b.bug(1010, G - 60, 'boss');
      b.post(870, G - 212, 20, 60, 'book'); b.post(1110, G - 212, 20, 60, 'book');
      b.tri(990, G - 212, 170, 60, 'wood');
      var t = b.hut(740, G, 96, 70, 'wood'); b.bug(740, G, 's'); b.bug(740, t, 's');
    } },

    // ===== World 2: Library =====
    { name: 'Quiet, please', birds: ['mint', 'mint', 'sky'], hint: 'mint', build: function (b) {
      for (var i = 0; i < 3; i++) b.post(690, G - i * 60, 22, 60, 'glass');
      b.post(712, G, 22, 180, 'glass');
      var t = b.hut(880, G, 120, 90, 'book'); b.bug(880, G, 'l'); b.bug(880, t, 'm');
      t = b.hut(1040, G, 110, 120, 'book'); b.bug(1040, G, 'l'); b.bug(1040, t, 's');
    } },
    { name: 'Reading nook', birds: ['mint', 'sky', 'lilac'], build: function (b) {
      var t = b.hut(820, G, 130, 80, 'stone', 'stone', 24, 22);
      b.bug(820, G, 'l');
      b.bug(820, t, 'm'); t = b.hut(820, t, 110, 70, 'glass'); b.bug(820, t, 's');
      t = b.hut(1020, G, 120, 100, 'book'); b.bug(1020, G, 'l');
      b.post(985, t, 20, 50, 'glass'); b.post(1055, t, 20, 50, 'glass'); b.slab(1020, t - 50, 110, 'glass');
      b.bug(1020, t, 'm');
    } },
    { name: 'Globe trotter', birds: ['sky', 'mint', 'lilac'], build: function (b) {
      b.plat(760, G - 170, 160, 30);
      b.post(700, G, 26, 140, 'stone'); b.post(820, G, 26, 140, 'stone');
      b.ball(800, G - 170, 32, 'stone', 'globe');
      b.bug(730, G - 170, 'm');
      var t = b.hut(980, G, 130, 80, 'book'); b.bug(980, G, 'l');
      b.bug(980, t, 'm'); t = b.hut(980, t, 110, 60, 'glass');
      b.bug(1110, G, 'l');
    } },
    { name: 'The stacks', birds: ['mint', 'lilac', 'mint', 'sky'], build: function (b) {
      b.plat(960, G - 120, 280, 120);
      var t = G - 120;
      t = b.hut(960, t, 140, 80, 'book'); b.bug(960, G - 120, 'l');
      b.bug(960, t, 'm'); t = b.hut(960, t, 120, 70, 'glass', 'book');
      b.bug(960, t, 'm'); t = b.hut(960, t, 100, 60, 'book');
      b.bug(960, t, 'm');
      b.hut(740, G, 100, 70, 'book'); b.bug(740, G, 'm');
    } },
    { name: 'Glass gallery', birds: ['lilac', 'lilac', 'mint'], build: function (b) {
      for (var i = 0; i < 4; i++) {
        var x = 700 + i * 130, h = 70 + i * 22;
        var t = b.hut(x, G, 100, h, 'glass', i % 2 ? 'book' : 'glass');
        b.bug(x, G, i % 2 ? 'l' : 'm');
        if (i > 1) b.bug(x, t, 's');
      }
    } },
    { name: 'Stone arch', birds: ['mint', 'sky', 'mint', 'lilac'], build: function (b) {
      var t = b.hut(850, G, 180, 100, 'stone', 'stone', 30, 26);
      b.bug(820, G, 'l'); b.bug(880, G, 'm');
      b.bug(850, t, 'l'); t = b.hut(850, t, 140, 70, 'glass', 'stone', 22, 22);
      b.ball(850, t, 26, 'stone', 'globe');
      t = b.hut(1060, G, 120, 140, 'book'); b.bug(1060, G, 'l'); b.bug(1060, t, 'm');
    } },
    { name: 'Helmet heads', birds: ['sky', 'mint', 'lilac', 'mint'], build: function (b) {
      var t = b.hut(760, G, 110, 70, 'book'); b.bug(760, G, 'h'); b.bug(760, t, 'm');
      t = b.hut(920, G, 110, 110, 'stone', 'book', 24); b.bug(920, G, 'h');
      b.bug(920, t, 'h'); t = b.hut(920, t, 90, 60, 'glass');
      t = b.hut(1080, G, 100, 80, 'book'); b.bug(1080, G, 'm'); b.bug(1080, t, 'h');
    } },
    { name: 'Upper floor', birds: ['lilac', 'mint', 'sky', 'mint'], build: function (b) {
      b.plat(780, G - 140, 180, 26); b.post(780, G, 40, 140, 'stone', true);
      var t = b.hut(780, G - 140, 120, 70, 'book'); b.bug(780, G - 140, 'l'); b.bug(780, t, 'm');
      b.plat(1040, G - 240, 200, 26); b.post(1040, G, 44, 240, 'stone', true);
      t = b.hut(1040, G - 240, 130, 70, 'glass', 'book'); b.bug(1040, G - 240, 'l');
      b.tri(1040, t, 120, 46, 'book');
      t = b.hut(910, G, 100, 70, 'book'); b.bug(910, G, 'm');
      b.bug(1140, G, 'l');
    } },
    { name: 'Grand reading room', birds: ['mint', 'lilac', 'mint', 'sky', 'lilac'], build: function (b) {
      [720, 860, 1000].forEach(function (x) { b.hut(x, G, 120, 90, 'book'); b.bug(x, G, 'm'); });
      b.slab(790, G - 110, 270, 'book');
      b.slab(1000, G - 110, 120, 'book');
      var t = b.hut(790, G - 130, 200, 80, 'glass', 'book'); b.bug(760, G - 130, 'l'); b.bug(820, G - 130, 'm');
      b.tri(790, t, 180, 60, 'glass');
      t = b.hut(1000, G - 130, 110, 110, 'stone', 'book', 22); b.bug(1000, G - 130, 'l'); b.bug(1000, t, 'h');
    } },
    { name: 'The Bookworm', boss: true, birds: ['mint', 'lilac', 'mint', 'sky', 'mint', 'lilac'], build: function (b) {
      b.plat(1000, G - 70, 260, 70);
      b.post(900, G - 70, 28, 150, 'stone'); b.post(1100, G - 70, 28, 150, 'stone');
      b.post(872, G - 70, 22, 110, 'glass');
      b.slab(1000, G - 220, 260, 'book', 24);
      b.bug(1000, G - 70, 'boss');
      b.post(915, G - 244, 22, 70, 'book'); b.post(1085, G - 244, 22, 70, 'book');
      b.slab(1000, G - 314, 200, 'glass');
      b.bug(1000, G - 244, 'h');
      var t = b.hut(740, G, 110, 90, 'book'); b.bug(740, G, 'l'); b.bug(740, t, 'm');
    } },

    // ===== World 3: Server room =====
    { name: 'Hard reset', birds: ['ember', 'ember', 'sky'], hint: 'ember', build: function (b) {
      var t = b.hut(850, G, 150, 100, 'metal', 'metal', 30, 24); b.bug(830, G, 'm'); b.bug(870, G, 'm');
      b.bug(850, t, 's'); t = b.hut(850, t, 120, 60, 'glass');
      t = b.hut(1050, G, 110, 120, 'metal', 'glass', 28); b.bug(1050, G, 'l'); b.bug(1050, t, 'm');
    } },
    { name: 'Cable mess', birds: ['ember', 'mint', 'lilac'], build: function (b) {
      var t = b.hut(780, G, 140, 80, 'wood'); b.cell(800, G); b.bug(750, G, 's');
      b.bug(780, t, 'm'); t = b.hut(780, t, 110, 70, 'metal', 'wood', 26);
      t = b.hut(990, G, 140, 90, 'metal', 'metal', 28, 22); b.bug(990, G, 'l');
      b.bug(990, t, 'h'); t = b.hut(990, t, 110, 70, 'stone', 'metal', 24, 20); b.bug(990, t, 'm');
    } },
    { name: 'Overheat', birds: ['lilac', 'ember', 'mint'], build: function (b) {
      for (var i = 0; i < 3; i++) {
        var x = 740 + i * 150;
        var t = b.hut(x, G, 130, 80, i === 1 ? 'metal' : 'glass', 'metal', 24, 22);
        b.cell(x - 21, G); b.bug(x + 20, G, 'm');
        b.bug(x, t, i === 2 ? 'l' : 's');
      }
    } },
    { name: 'Rack rows', birds: ['ember', 'mint', 'ember', 'sky'], build: function (b) {
      [720, 880, 1040].forEach(function (x, i) {
        b.post(x - 30, G, 34, 160, 'metal'); b.post(x + 30, G, 34, 160, 'metal');
        b.slab(x, G - 160, 110, 'metal', 22);
        b.bug(x, G - 182, i === 1 ? 'l' : 'm');
      });
      b.bug(800, G, 'l'); b.bug(960, G, 'm');
    } },
    { name: 'Firewall', birds: ['ember', 'mint', 'lilac', 'ember'], build: function (b) {
      for (var i = 0; i < 4; i++) b.post(760, G - i * 70, 34, 70, i % 2 ? 'glass' : 'metal');
      b.plat(990, G - 160, 230, 26); b.post(900, G, 30, 160, 'stone', true); b.post(1080, G, 30, 160, 'stone', true);
      var t = b.hut(990, G - 160, 130, 80, 'metal', 'glass', 26); b.bug(990, G - 160, 'l'); b.bug(990, t, 'm');
      b.bug(850, G, 'm'); b.bug(990, G, 'l'); b.cell(1040, G);
    } },
    { name: 'Cooling tower', birds: ['mint', 'ember', 'lilac', 'ember'], build: function (b) {
      b.plat(950, G - 80, 220, 80);
      var t = G - 80;
      for (var i = 0; i < 4; i++) {
        b.bug(950, t, i === 0 ? 'l' : (i === 3 ? 'm' : 's'));
        t = b.hut(950, t, 140 - i * 16, 62, i % 2 ? 'glass' : 'metal', i === 3 ? 'metal' : 'glass', 26, 20);
      }
      b.bug(950, t, 'h');
      b.hut(740, G, 100, 70, 'glass'); b.bug(740, G, 'm');
    } },
    { name: 'Data center', birds: ['ember', 'lilac', 'mint', 'ember', 'sky'], build: function (b) {
      var t = b.hut(740, G, 120, 90, 'metal', 'metal', 28, 22); b.bug(740, G, 'l');
      b.hut(740, t, 100, 60, 'glass'); b.bug(740, t, 's');
      t = b.hut(900, G, 120, 140, 'glass', 'metal'); b.bug(900, G, 'm'); b.cell(900, t);
      t = b.hut(1060, G, 140, 100, 'metal', 'metal', 30, 22); b.bug(1060, G, 'h');
      b.bug(1060, t, 'l'); t = b.hut(1060, t, 120, 70, 'stone', 'metal', 24, 20); b.bug(1060, t, 'm');
    } },
    { name: 'Stack overflow', birds: ['ember', 'mint', 'lilac', 'ember'], build: function (b) {
      var t = G, mats = ['metal', 'stone', 'metal', 'glass', 'metal'], kinds = ['l', 'h', 'm', 'h', 'm'];
      for (var i = 0; i < 5; i++) {
        b.bug(940, t, kinds[i]);
        t = b.hut(940, t, 150 - i * 12, 64, mats[i], i % 2 ? 'metal' : 'stone', i > 2 ? 26 : 30, 20);
      }
      b.bug(940, t, 's');
      b.hut(760, G, 100, 70, 'glass', 'metal'); b.bug(760, G, 'm'); b.bug(1100, G, 'l');
    } },
    { name: 'Mainframe', birds: ['ember', 'mint', 'ember', 'lilac', 'mint'], build: function (b) {
      b.plat(1010, G - 90, 240, 90);
      var t = b.hut(1010, G - 90, 170, 100, 'metal', 'metal', 32, 24); b.bug(984, G - 90, 'l'); b.bug(1038, G - 90, 'h');
      b.bug(1010, t, 'm'); t = b.hut(1010, t, 130, 70, 'stone', 'glass', 26);
      b.tri(1010, t, 120, 46, 'metal');
      t = b.hut(780, G, 180, 110, 'stone', 'metal', 28, 22); b.cell(780, G); b.bug(740, G, 's'); b.bug(820, G, 's');
      b.bug(780, t, 'h');
    } },
    { name: 'Mega Glitch', boss: true, birds: ['ember', 'mint', 'lilac', 'ember', 'mint', 'ember'], build: function (b) {
      b.plat(1010, G - 80, 260, 80);
      b.post(905, G - 80, 34, 160, 'metal'); b.post(1115, G - 80, 34, 160, 'metal');
      b.slab(1010, G - 240, 270, 'metal', 24);
      b.bug(1010, G - 80, 'boss');
      b.cell(945, G - 80);
      b.post(925, G - 264, 24, 70, 'glass'); b.post(1095, G - 264, 24, 70, 'glass');
      b.slab(1010, G - 334, 200, 'stone', 22);
      b.bug(1010, G - 264, 'h');
      var t = b.hut(760, G, 120, 100, 'metal', 'glass', 28); b.bug(760, G, 'l'); b.bug(760, t, 'h');
    } }
  ];

  // ===== Worlds 4 to 10: levels built from a fixed recipe per level =====
  // Each level is made from a seeded random generator, so it is the same every time.
  // SEED_FIX bumps a level's seed when the test run found it unbeatable or unsteady.
  var NAMES = [
    ['Dune hop', 'Cactus corner', 'Mirage', 'Sandstorm', 'Oasis', 'Sun baked', 'Hot tower', 'Camel crossing', 'Dry gulch', 'Sand Glitch'],
    ['Tide pool', 'Palm row', 'Coconut drop', 'Sandcastle', 'Shell shock', 'Lagoon', 'Driftwood', 'Reef wall', 'Sunset surf', 'Tide Tyrant'],
    ['Falling leaves', 'Pumpkin patch', 'Maple maze', 'Harvest hill', 'Acorn stack', 'Windy ridge', 'Orchard', 'Hay bales', 'Golden hour', 'Leaf Lord'],
    ['First snow', 'Ice bridge', 'Frost fort', 'Pine pass', 'Avalanche', 'Snow drift', 'Frozen pond', 'Glacier', 'Blizzard', 'Frost Glitch'],
    ['Tall grass', 'Acacia shade', 'Watering hole', 'Termite mound', 'Dust devil', 'Long shadows', 'Stampede', 'Lion rock', 'Dusk', 'Savanna Overlord'],
    ['Red rocks', 'Rope bridge', 'Mist', 'Rapids', 'Echo', 'Cliff side', 'Stone steps', 'Rainbow spray', 'Plunge pool', 'Canyon Colossus'],
    ['Moonrise', 'Star field', 'Aurora', 'Night owl', 'Comet', 'Midnight', 'Shooting star', 'Polar sky', 'Last light', 'Final Glitch']
  ];
  var THEME_MATS = [
    { wood: 4, stone: 3, glass: 1 },
    { wood: 5, glass: 3, stone: 1 },
    { wood: 4, book: 2, stone: 2, glass: 1 },
    { glass: 5, stone: 3, wood: 2 },
    { wood: 4, stone: 3, metal: 1 },
    { stone: 5, wood: 2, metal: 2 },
    { metal: 3, stone: 3, glass: 3, wood: 1 }
  ];
  var SEED_FIX = { 30: 1, 32: 1, 33: 1, 35: 1, 61: 1, 76: 1, 84: 1, 90: 1, 93: 1, 97: 3 };
  // EXTRA_BIRDS gives a level more birds when the test run needed them to clear it
  var EXTRA_BIRDS = { 67: 1, 78: 1 };
  // EASIER: fewer helmet bugs and no bug under a pillar ledge, for levels the test run could not clear
  var EASIER = { 30: 1, 67: 1, 78: 1, 97: 1 };
  function rng(seed) {
    return function () {
      seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function makeLevel(w, n) {
    var id = w * 10 + n;
    return {
      name: NAMES[w - 3][n], boss: n === 9, birds: null,
      build: function (b) { genBuild(b, w, n, {}); }, gen: true,
      init: function () {
        var tmp = { birds: null }; genBuild(null, w, n, tmp); this.birds = tmp.birds;
        for (var i = 0; i < (EXTRA_BIRDS[id] || 0); i++) this.birds.push(['mint', 'ember', 'lilac'][i % 3]);
      }
    };
  }
  // b may be null: then only the bird list is worked out
  function genBuild(b, w, n, lv) {
    var R = rng(w * 1000 + n * 37 + (SEED_FIX[w * 10 + n] || 0) * 7919);
    var d = (w * 10 + n) / 100, pal = THEME_MATS[w - 3], easy = !!EASIER[w * 10 + n];
    function pick(o) { var t = 0, k; for (k in o) t += o[k]; var r = R() * t; for (k in o) { r -= o[k]; if (r <= 0) return k; } return k; }
    function thick(m) { return m === 'metal' ? 28 : m === 'stone' ? 24 : 20; }
    function bugFor(inner) {
      var r = R(), k = r < (easy ? .04 : .12 + d * .18) ? 'h' : r < .45 + d * .1 ? 'l' : R() < .55 ? 'm' : 's';
      var order = ['l', 'h', 'm', 's'], i = order.indexOf(k);
      while (i < 3 && BUGS[order[i]].r * 2 + 6 > inner) i++;
      return BUGS[order[i]].r * 2 + 6 > inner ? null : order[i];
    }
    var B = b || { hut: function (x, yb, wd, ht, m, top, t, th) { return yb - ht - (th || 20); }, post: function () { }, slab: function () { }, bug: function () { }, plat: function () { }, cell: function () { }, ball: function () { }, tri: function () { } };
    var bugs = 0;
    function bug(x, yb, k) { B.bug(x, yb, k); bugs++; }
    function hutWithBug(x, yb, wd, ht, m, top, p) {
      var t = thick(m), inner = wd - 2 * t;
      var nt = B.hut(x, yb, wd, ht, m, top, t, 20);
      if (R() < p) { var bk = bugFor(inner); if (bk) bug(x, yb, bk); }
      return nt;
    }
    function tower(x, yb, floors, bw) {
      var t = yb;
      for (var i = 0; i < floors; i++) {
        var m = pick(pal), wd = bw - i * 14, top = R() < .5 ? m : pick(pal);
        t = hutWithBug(x, t, wd, 60 + Math.floor(R() * 30), m, top, i === 0 ? 1 : .75);
      }
      if (R() < .65) { if (R() < .25 && bw - floors * 14 > 80) B.tri(x, t, bw - floors * 14, 40, pick(pal)); else bug(x, t, R() < (easy ? .05 : .3 + d * .3) ? 'h' : 'm'); }
      return t;
    }
    var MODS = {
      tower: { w: function () { return 110 + Math.floor(R() * 36); }, build: function (x, wd) { tower(x, G, 1 + Math.min(3, Math.floor(R() * (1.5 + d * 3))), wd); } },
      fort: { w: function () { return 250; }, build: function (x) {
        var m = pick(pal);
        hutWithBug(x - 65, G, 120, 80, m, m, 1); hutWithBug(x + 65, G, 120, 80, m, m, 1);
        B.slab(x, G - 100, 260, pick(pal));
        tower(x, G - 120, 1 + (R() < d ? 1 : 0), 150);
      } },
      plat: { w: function () { return 190 + Math.floor(R() * 40); }, build: function (x, wd) {
        var ph = 60 + Math.floor(R() * 80); B.plat(x, G - ph, wd, ph);
        tower(x, G - ph, 1 + (R() < .5 + d * .3 ? 1 : 0), Math.min(140, wd - 40));
      } },
      pillar: { w: function () { return 190; }, build: function (x) {
        var ph = 130 + Math.floor(R() * 90); B.plat(x, G - ph, 190, 26); B.post(x, G, 40, ph, 'stone', true);
        tower(x, G - ph, 1, 130);
        if (!easy) bug(x + 62, G, 'm');
      } },
      shield: { w: function () { return 180; }, build: function (x) {
        var m = R() < .5 ? 'glass' : pick(pal);
        for (var i = 0; i < 3; i++) B.post(x - 64, G - i * 60, 26, 60, m);
        tower(x + 30, G, 1 + (R() < d ? 1 : 0), 110);
      } },
      cell: { w: function () { return 150; }, build: function (x) {
        var m = pick(pal), t = B.hut(x, G, 150, 90, m, m, 20, 20);
        B.cell(x, G); bug(x - 38, G, 's'); bug(x + 38, G, 's');
        if (R() < .6) tower(x, t, 1, 120);
      } }
    };
    var kinds = { tower: 4, fort: 2, plat: 2, pillar: 1.2, shield: 1.5, cell: 1 + d };
    var mods = [];
    if (n === 9) {
      // boss fortress on the right, one guard module in front
      var strong = pal.metal ? 'metal' : pal.stone ? 'stone' : 'wood', ph = 60 + Math.floor(R() * 30);
      if (b) {
        B.plat(1000, G - ph, 260, ph);
        B.post(900, G - ph, 30, 150, strong); B.post(1100, G - ph, 30, 150, strong);
        B.slab(1000, G - ph - 150, 260, pick(pal), 24);
        B.cell(934, G - ph);
        bug(1000, G - ph, 'boss');
        B.post(925, G - ph - 174, 24, 70, pick(pal)); B.post(1075, G - ph - 174, 24, 70, pick(pal));
        B.slab(1000, G - ph - 244, 190, pick(pal), 22);
        bug(1000, G - ph - 174, 'h');
        tower(760, G, 2, 130);
      }
      lv.birds = ['ember', 'mint', 'lilac', 'ember', 'sky', 'mint'];
      return;
    }
    var count = d < .45 ? 2 : (R() < .55 ? 3 : 2), budget = 540, used = 0;
    for (var i = 0; i < count; i++) {
      var k = pick(kinds), wd = MODS[k].w();
      if (used + wd + (mods.length ? 34 : 0) > budget) { if (k !== 'tower') { k = 'tower'; wd = 110; } if (used + wd + 34 > budget) break; }
      mods.push({ k: k, w: wd }); used += wd + (mods.length > 1 ? 34 : 0);
    }
    var x = 1160 - used + (R() * Math.min(60, budget - used)) * -1;
    x = Math.max(620, x);
    if (b) mods.forEach(function (m) { MODS[m.k].build(x + m.w / 2, m.w); x += m.w + 34; });
    else mods.forEach(function (m) { MODS[m.k].build(0, m.w); });
    var nb = Math.max(3, Math.min(5, 1 + mods.length + (R() < .5 ? 1 : 0)));
    var pool = { sky: 2, lilac: 2.2, mint: 2.2, ember: 2 }, list = [];
    for (i = 0; i < nb; i++) list.push(pick(pool));
    lv.birds = list;
  }
  for (var gw = 3; gw < 10; gw++) for (var gn = 0; gn < 10; gn++) { var gl = makeLevel(gw, gn); gl.init(); LEVELS.push(gl); }
  // Three levels in each world get a creature floating in a soap bubble, and one more bird for it
  LEVELS.forEach(function (l, i) {
    if ([2, 5, 8].indexOf(i % 10) < 0) return;
    var base = l.build;
    l.build = function (b) {
      base.call(this, b);
      b.bubble(512 + (i * 37) % 60, 500, 170 + (i * 53) % 60, 400 + (i * 29) % 120, (i * .37) % 1, i % 2 ? 's' : 'm');
    };
    l.birds = l.birds.concat(['sky']);
  });
  LEVELS.forEach(function (l, i) { l.world = Math.floor(i / 10); l.n = i % 10 + 1; l.id = i; });

  // ---------- builder ----------
  function Builder(sim) {
    var w = sim.eng.world;
    function add(b) { b.x0 = b.position.x; b.y0 = b.position.y; Composite.add(w, b); return b; }
    function block(x, cy, wd, ht, mat, isStatic) {
      if (wd < 1) return null;
      var m = MAT[mat];
      var b = Bodies.rectangle(x, cy, wd, ht, { density: m.den, friction: m.fr, frictionStatic: 1, restitution: .05, label: isStatic ? 'plat' : 'block', isStatic: !!isStatic });
      b.mat = mat; b.shape = 'rect'; b.w = wd; b.h = ht; b.hp = b.hp0 = m.hp;
      if (isStatic) { b.mat = mat; sim.statics.push(b); } else sim.blocks.push(b);
      return add(b);
    }
    var api = {
      post: function (x, yb, wd, ht, mat, isStatic) { return block(x, yb - ht / 2, wd, ht, mat, isStatic); },
      slab: function (x, yb, wd, mat, ht) { ht = ht || 20; return block(x, yb - ht / 2, wd, ht, mat); },
      hut: function (x, yb, wd, ht, mat, top, t, th) {
        t = t || 20; th = th || 20;
        api.post(x - wd / 2 + t / 2, yb, t, ht, mat);
        api.post(x + wd / 2 - t / 2, yb, t, ht, mat);
        api.slab(x, yb - ht, wd, top || mat, th);
        return yb - ht - th;
      },
      ball: function (x, yb, r, mat, skin) {
        var m = MAT[mat];
        var b = Bodies.circle(x, yb - r, r, { density: m.den, friction: m.fr, frictionStatic: 1, restitution: .1, label: 'block' });
        b.mat = mat; b.shape = 'ball'; b.r = r; b.skin = skin; b.hp = b.hp0 = m.hp * .8;
        sim.blocks.push(b); return add(b);
      },
      tri: function (x, yb, wd, ht, mat) {
        var m = MAT[mat];
        var b = Bodies.fromVertices(x, yb - ht / 3, [[{ x: -wd / 2, y: ht / 3 }, { x: wd / 2, y: ht / 3 }, { x: 0, y: -2 * ht / 3 }]],
          { density: m.den, friction: m.fr, frictionStatic: 1, restitution: .05, label: 'block' });
        Body.setPosition(b, { x: x, y: yb - ht / 3 });
        b.mat = mat; b.shape = 'tri'; b.w = wd; b.h = ht; b.hp = b.hp0 = m.hp * .8;
        sim.blocks.push(b); return add(b);
      },
      cell: function (x, yb) { return block(x, yb - 22, 34, 44, 'cell'); },
      plat: function (x, yTop, wd, ht) {
        var b = Bodies.rectangle(x, yTop + ht / 2, wd, ht, { isStatic: true, label: 'plat', friction: .9 });
        b.w = wd; b.h = ht; b.shape = 'rect'; b.mat = 'plat'; sim.statics.push(b); return add(b);
      },
      // a creature in a soap bubble that drifts smoothly up and down; any bird or flying block pops it
      bubble: function (x, yLow, yHigh, period, phase, kind) {
        var R = 32, b = Bodies.circle(x, yLow, R, { isStatic: true, isSensor: true, label: 'bug' });
        b.kind = kind; b.r = R; b.inner = BUGS[kind].r * .95; b.bubble = true; b.hp = b.hp0 = 1;
        b.path = { x: x, low: yLow, high: yHigh, period: period, phase: phase };
        sim.bugs.push(b); return add(b);
      },
      bug: function (x, yb, kind) {
        var k = BUGS[kind];
        var b = Bodies.circle(x, yb - k.r, k.r, { density: k.den, friction: .7, frictionStatic: 1, restitution: .2, label: 'bug' });
        b.kind = kind; b.r = k.r; b.hp = b.hp0 = k.hp; b.boss = !!k.boss; b.helmet = !!k.helmet;
        sim.bugs.push(b); return add(b);
      }
    };
    return api;
  }

  // ---------- simulation ----------
  function Sim(index, hooks, raw) {
    var s = this;
    s.index = index; s.lv = LEVELS[index]; s.h = hooks || {};
    s.eng = Engine.create({ enableSleeping: true });
    s.eng.positionIterations = 8; s.eng.velocityIterations = 6;
    s.blocks = []; s.bugs = []; s.statics = []; s.birds = []; s.doomed = [];
    s.score = 0; s.frame = 0; s.live = false; s.shake = 0;
    Composite.add(s.eng.world, Bodies.rectangle(W / 2, G + 60, W * 5, 120, { isStatic: true, label: 'ground', friction: .9 }));
    s.lv.build(Builder(s));
    Events.on(s.eng, 'collisionStart', function (e) { s.onHits(e.pairs); });
    if (raw) return;
    for (var i = 0; i < 150; i++) s.physics();   // let towers settle before play
    s.live = true;
    var bugPts = 0, blockPts = 0;
    s.bugs.forEach(function (b) { bugPts += b.boss ? BOSS_SCORE : BUG_SCORE; });
    s.blocks.forEach(function (b) { blockPts += MAT[b.mat].score; });
    s.t2 = Math.round((bugPts + blockPts * .2) / 1000) * 1000;
    s.t3 = Math.round((bugPts + blockPts * .45 + SPARE) / 1000) * 1000;
    s.queue = s.lv.birds.slice();
    s.cur = s.queue.shift();
    s.state = 'aim'; s.pull = { x: 0, y: 0 };
    s.settleT = 0; s.calmT = 0; s.winT = 0; s.flyT = 0;
  }
  var P = Sim.prototype;
  function Raw(index) { return new Sim(index, null, true); }
  P.emit = function (t, d) { var f = this.h[t]; if (f) f(d); };

  P.physics = function () {
    for (var i = 0; i < SUB; i++) {
      M.Engine.update(this.eng, 1000 / 60 / SUB);
      this.flushDoomed();
    }
  };
  P.flushDoomed = function () {
    var s = this, removed = false;
    while (s.doomed.length) {
      var d = s.doomed.shift();
      if (d.type === 'blast') { s.blast(d.x, d.y, d.R, d.power, d.dmg, d.src); continue; }
      Composite.remove(s.eng.world, d.body); removed = true;
    }
    if (removed) s.wakeAll();
  };
  P.wakeAll = function () {
    var all = Composite.allBodies(this.eng.world);
    for (var i = 0; i < all.length; i++) if (!all[i].isStatic && all[i].isSleeping) Sleeping.set(all[i], false);
  };
  P.moveBubbles = function () {
    for (var i = 0; i < this.bugs.length; i++) {
      var b = this.bugs[i]; if (!b.bubble || b.dead) continue;
      var p = b.path, k = (this.frame / p.period + p.phase) % 1, ease = .5 - .5 * Math.cos(k * Math.PI * 2);
      Body.setPosition(b, { x: p.x + Math.sin(this.frame / 45 + p.phase * 6) * 14, y: p.low - (p.low - p.high) * ease });
    }
  };
  P.alive = function () { var n = 0; for (var i = 0; i < this.bugs.length; i++) if (!this.bugs[i].dead) n++; return n; };
  P.boss = function () { for (var i = 0; i < this.bugs.length; i++) if (this.bugs[i].boss) return this.bugs[i]; return null; };

  function vel(b) { return b.isStatic ? { x: 0, y: 0 } : Body.getVelocity(b); }
  P.onHits = function (pairs) {
    if (!this.live) return;
    for (var i = 0; i < pairs.length; i++) {
      var p = pairs[i], a = p.bodyA.parent || p.bodyA, b = p.bodyB.parent || p.bodyB;
      if (a.dead || b.dead) continue;
      if (a.bubble || b.bubble) {
        var bub = a.bubble ? a : b, oth = a.bubble ? b : a;
        if (oth.label === 'bird' || (oth.label === 'block' && Body.getSpeed(oth) > 1.5)) this.kill(bub);
        continue;
      }
      var va = vel(a), vb = vel(b), n = p.collision.normal;
      var vn = Math.abs((va.x - vb.x) * n.x + (va.y - vb.y) * n.y);
      var ma = a.isStatic ? 0 : a.mass, mb = b.isStatic ? 0 : b.mass;
      var mu = !ma ? mb : !mb ? ma : ma * mb / (ma + mb);
      var E = .5 * mu * vn * vn;
      if (a.label === 'bird') a.touched = true;
      if (b.label === 'bird') b.touched = true;
      if (E < 2.5) continue;
      this.hurt(a, E, b); this.hurt(b, E, a);
      this.emit('hit', { a: a, b: b, E: E, x: p.collision.supports[0] ? p.collision.supports[0].x : a.position.x, y: p.collision.supports[0] ? p.collision.supports[0].y : a.position.y });
    }
  };
  function birdMul(bird, key) {
    var m = HITMUL[bird.kind][key];
    if (bird.dashed) m *= DASHMUL[key];
    return m;
  }
  P.hurt = function (x, E, by) {
    if (x.dead) return;
    if (x.label === 'block') {
      var m = by.label === 'bird' ? birdMul(by, x.mat) : 1;
      x.hp -= E * m;
      if (x.hp <= 0) this.breakBlock(x);
    } else if (x.label === 'bug') {
      var k = x.boss ? 'boss' : 'bug';
      var mb = by.label === 'bird' ? birdMul(by, k) : (x.boss ? .8 : 1);
      if (x.helmet && by.label !== 'bird') mb *= .6;
      x.hp -= E * mb; x.hurtT = 12;
      if (x.hp <= 0) this.kill(x);
      else if (E * mb > 4) this.emit('ouch', x);
    }
  };
  P.breakBlock = function (x) {
    x.dead = true; this.score += MAT[x.mat].score;
    this.doomed.push({ body: x });
    this.emit('break', x);
    if (x.mat === 'cell') this.doomed.push({ type: 'blast', x: x.position.x, y: x.position.y, R: 120, power: 10, dmg: 240, src: 'cell' });
  };
  P.kill = function (x, fell) {
    if (x.dead) return;
    x.dead = true; this.score += x.boss ? BOSS_SCORE : BUG_SCORE;
    this.doomed.push({ body: x });
    this.emit('kill', { b: x, fell: !!fell });
  };
  P.blast = function (x, y, R, power, dmg, src) {
    var s = this, list = s.blocks.concat(s.bugs);
    s.shake = Math.max(s.shake, src === 'bomb' ? 16 : 10);
    s.emit('boom', { x: x, y: y, R: R, src: src });
    for (var i = 0; i < list.length; i++) {
      var b = list[i]; if (b.dead) continue;
      var dx = b.position.x - x, dy = b.position.y - y, d = Math.sqrt(dx * dx + dy * dy);
      if (d >= R) continue;
      if (b.bubble) { s.kill(b); continue; }
      var f = 1 - d / R, ux = d > 1 ? dx / d : 0, uy = d > 1 ? dy / d : -1;
      Sleeping.set(b, false);
      var k = power * f * 2 / Math.sqrt(Math.max(b.mass, .5));
      var v = Body.getVelocity(b);
      Body.setVelocity(b, { x: v.x + ux * k, y: v.y + uy * k - k * .25 });
      Body.setAngularVelocity(b, b.angularVelocity + (((s.frame * 9301 + i * 49297) % 233280) / 233280 - .5) * .02 * f);
      if (b.label === 'block') {
        b.hp -= dmg * f * (src === 'bomb' ? BOMBMUL[b.mat] : 1);
        if (b.hp <= 0) s.breakBlock(b);
      } else {
        b.hp -= dmg * f * (b.boss ? .7 : 1.5); b.hurtT = 12;
        if (b.hp <= 0) s.kill(b); else s.emit('ouch', b);
      }
    }
  };

  // aiming: pull is the bird's offset from the pouch
  P.setPull = function (dx, dy) {
    var l = Math.sqrt(dx * dx + dy * dy);
    if (l > MAXP) { dx *= MAXP / l; dy *= MAXP / l; }
    this.pull = { x: dx, y: dy };
    return this.pull;
  };
  P.release = function () {
    var s = this, p = s.pull;
    if (s.state !== 'aim') return false;
    if (Math.sqrt(p.x * p.x + p.y * p.y) < 18) { s.pull = { x: 0, y: 0 }; return false; }
    var k = BIRDS[s.cur];
    var bird = Bodies.circle(SL.x + p.x, SL.y + p.y, k.r, { density: k.den, restitution: .35, friction: .6, frictionAir: .005, label: 'bird' });
    bird.kind = s.cur; bird.r = k.r; bird.still = 0; bird.fuse = 0;
    Composite.add(s.eng.world, bird);
    Body.setVelocity(bird, { x: -p.x * POW, y: -p.y * POW });
    s.birds = [bird]; s.state = 'fly'; s.flyT = 0; s.pull = { x: 0, y: 0 };
    s.emit('launch', bird);
    return true;
  };
  P.canPower = function () {
    var b = this.birds[0];
    return this.state === 'fly' && b && !b.dead && !b.powerUsed && !!BIRDS[b.kind].power;
  };
  P.power = function () {
    var s = this;
    if (!s.canPower()) return false;
    var b = s.birds[0], kind = BIRDS[b.kind].power, v = Body.getVelocity(b);
    b.powerUsed = true;
    if (kind === 'split') {
      var sp = Math.sqrt(v.x * v.x + v.y * v.y), ang = Math.atan2(v.y, v.x);
      [-.24, .24].forEach(function (da) {
        var a = ang + da, r = b.r * .86;
        var c = Bodies.circle(b.position.x + Math.cos(a + da * 4) * b.r * 1.3, b.position.y + Math.sin(a + da * 4) * b.r * 1.3, r,
          { density: BIRDS.lilac.den, restitution: .35, friction: .6, frictionAir: .005, label: 'bird' });
        c.kind = 'lilac'; c.r = r; c.still = 0; c.powerUsed = true; c.child = true;
        Composite.add(s.eng.world, c);
        Body.setVelocity(c, { x: Math.cos(a) * sp, y: Math.sin(a) * sp });
        s.birds.push(c);
      });
      s.emit('split', b);
    } else if (kind === 'dash') {
      var sp2 = Math.sqrt(v.x * v.x + v.y * v.y); if (sp2 < 1) sp2 = 1;
      var t = Math.max(sp2 * 1.8, 27);
      Body.setVelocity(b, { x: v.x / sp2 * t, y: v.y / sp2 * t });
      b.dashed = true; b.frictionAir = 0;
      s.emit('dash', b);
    } else if (kind === 'bomb') {
      s.bomb(b);
    }
    return true;
  };
  P.bomb = function (b) {
    b.powerUsed = true; b.dead = true;
    Composite.remove(this.eng.world, b);
    this.blast(b.position.x, b.position.y, 150, 12, 450, 'bomb');
    this.wakeAll();
  };

  // one frame of play (1/60 s)
  P.update = function () {
    var s = this;
    s.frame++;
    if (s.shake > 0) s.shake *= .88;
    s.moveBubbles();
    s.physics();
    var i, b;
    for (i = 0; i < s.bugs.length; i++) {
      b = s.bugs[i];
      if (b.hurtT) b.hurtT--;
      if (!b.dead && (b.position.y > H + 80 || b.position.x < -150 || b.position.x > W + 250)) s.kill(b, true);
    }
    for (i = 0; i < s.blocks.length; i++) {
      b = s.blocks[i];
      if (!b.dead && (b.position.y > H + 120 || b.position.x < -200 || b.position.x > W + 300)) { b.dead = true; b.gone = true; s.doomed.push({ body: b }); }
    }
    s.flushDoomed();
    if (s.state === 'won' || s.state === 'lost') return;
    if (s.alive() === 0) {
      if (++s.winT >= 50) {
        var spare = s.queue.length + (s.state === 'aim' ? 1 : 0);
        s.bonus = spare * SPARE; s.spare = spare; s.score += s.bonus;
        s.prevState = s.state; s.state = 'won'; s.stars = s.starsFor(s.score);
        s.emit('won', s);
        return;
      }
    }
    if (s.state === 'fly') {
      s.flyT++;
      var any = false;
      for (i = 0; i < s.birds.length; i++) {
        b = s.birds[i]; if (b.dead) continue;
        var sp = Body.getSpeed(b);
        if (b.kind === 'ember' && !b.powerUsed && b.touched && ++b.fuse > 75) { s.bomb(b); continue; }
        b.still = sp < .4 ? b.still + 1 : 0;
        if (b.still > 40 || b.position.x > W + 150 || b.position.x < -150 || b.position.y > H + 100 || s.flyT > 600) {
          b.dead = true; Composite.remove(s.eng.world, b); s.emit('poof', b); continue;
        }
        any = true;
      }
      if (!any) { s.state = 'settle'; s.settleT = 0; s.calmT = 0; }
    } else if (s.state === 'settle') {
      s.settleT++;
      var calm = true, list = s.blocks.concat(s.bugs);
      for (i = 0; i < list.length && calm; i++) {
        b = list[i];
        if (b.dead || b.isSleeping || b.bubble) continue;
        if (Body.getSpeed(b) > .25 || Math.abs(Body.getAngularVelocity(b)) > .02) calm = false;
      }
      s.calmT = calm ? s.calmT + 1 : 0;
      if (s.calmT >= 20 || s.settleT > 300) s.endTurn();
    }
  };
  P.endTurn = function () {
    var s = this;
    if (s.alive() === 0) return;
    if (s.queue.length) { s.cur = s.queue.shift(); s.state = 'aim'; s.emit('ready', s.cur); }
    else { s.state = 'lost'; s.emit('lost', s); }
  };
  P.starsFor = function (score) { return score >= this.t3 ? 3 : score >= this.t2 ? 2 : 1; };

  return { W: W, H: H, G: G, SL: SL, MAXP: MAXP, POW: POW, MAT: MAT, BIRDS: BIRDS, BUGS: BUGS, LEVELS: LEVELS, Sim: Sim,
    Raw: Raw, SEED_FIX: SEED_FIX };
})(Matter);
