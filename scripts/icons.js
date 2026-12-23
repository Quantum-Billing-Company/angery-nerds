// Draws the app icons from the game's own bird art.
// Needs a canvas package once: npm i --no-save @napi-rs/canvas   then: node scripts/icons.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const { createCanvas } = require('@napi-rs/canvas');
const root = path.join(__dirname, '..');
const ctx = { console }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root, 'src', 'draw.js'), 'utf8') + ';this.Draw=Draw;', ctx);
ctx.Draw.init((w, h) => createCanvas(w, h));

function icon(size, { full = true, pad = 0 } = {}) {
  const c = createCanvas(size, size), g = c.getContext('2d');
  if (full) {
    const bg = g.createLinearGradient(0, 0, 0, size);
    bg.addColorStop(0, '#3fa9f5'); bg.addColorStop(.62, '#9fdcff'); bg.addColorStop(.63, '#5cc85a'); bg.addColorStop(1, '#2f7d32');
    g.fillStyle = bg; g.fillRect(0, 0, size, size);
    g.fillStyle = 'rgba(255,255,255,.9)';
    [[.22, .2, .09], [.3, .17, .11], [.39, .2, .08], [.72, .3, .07], [.8, .27, .09]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x * size, y * size, r * size, 0, 7); g.fill(); });
  }
  const inner = size * (1 - pad * 2);
  g.save(); g.translate(size * pad + inner / 2, size * pad + inner / 2); g.scale(1.05, 1.05); g.translate(-inner / 2 + inner * .04, -inner / 2 - inner * .02);
  ctx.Draw.portrait(g, 'sky', inner);
  g.restore();
  return c;
}
fs.mkdirSync(path.join(root, 'resources'), { recursive: true });
fs.writeFileSync(path.join(root, 'resources', 'icon.png'), icon(1024).toBuffer('image/png'));
const res = path.join(root, 'android', 'app', 'src', 'main', 'res');
if (fs.existsSync(res)) {
  const dens = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
  for (const [d, s] of Object.entries(dens)) {
    const dir = path.join(res, 'mipmap-' + d);
    fs.writeFileSync(path.join(dir, 'ic_launcher.png'), icon(s).toBuffer('image/png'));
    fs.writeFileSync(path.join(dir, 'ic_launcher_round.png'), icon(s).toBuffer('image/png'));
    fs.writeFileSync(path.join(dir, 'ic_launcher_foreground.png'), icon(Math.round(s * 2.25), { full: false, pad: .2 }).toBuffer('image/png'));
  }
  const bgXml = path.join(res, 'values', 'ic_launcher_background.xml');
  fs.writeFileSync(bgXml, '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#7CC8FA</color>\n</resources>\n');
  // launch screens: the bird and the game name on the night purple

  const sizes = { drawable: [480, 320], 'drawable-land-mdpi': [480, 320], 'drawable-land-hdpi': [800, 480], 'drawable-land-xhdpi': [1280, 720], 'drawable-land-xxhdpi': [1600, 960], 'drawable-land-xxxhdpi': [1920, 1280],
    'drawable-port-mdpi': [320, 480], 'drawable-port-hdpi': [480, 800], 'drawable-port-xhdpi': [720, 1280], 'drawable-port-xxhdpi': [960, 1600], 'drawable-port-xxxhdpi': [1280, 1920] };
  for (const [d, [w, h]] of Object.entries(sizes)) {
    const c = createCanvas(w, h), g = c.getContext('2d'), m = Math.min(w, h);
    const bg = g.createRadialGradient(w / 2, h * .42, 10, w / 2, h / 2, Math.max(w, h) * .7); bg.addColorStop(0, '#3b2a8a'); bg.addColorStop(1, '#1d1440');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.save(); g.translate(w / 2 - m * .3, h * .42 - m * .3); ctx.Draw.portrait(g, 'sky', m * .6); g.restore();
    g.font = `800 ${Math.round(m * .12)}px sans-serif`; g.textAlign = 'center'; g.fillStyle = '#e8452c'; g.fillText('Angry Nerds', w / 2 + m * .008, h * .42 + m * .36 + m * .008);
    g.fillStyle = '#ffd23f'; g.fillText('Angry Nerds', w / 2, h * .42 + m * .36);
    fs.writeFileSync(path.join(res, d, 'splash.png'), c.toBuffer('image/png'));
  }
}
console.log('icons written');
