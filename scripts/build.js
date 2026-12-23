// Builds the game.
//   node scripts/build.js            -> www/ (offline app files for Android and desktop)
//   node scripts/build.js --single   -> dist/angry-nerds.html (one web page that loads Matter.js and the font from CDNs)
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), src = path.join(root, 'src');
const read = f => fs.readFileSync(path.join(src, f), 'utf8');
let html = read('shell.html');
for (const [mark, file] of [['/*CORE*/', 'core.js'], ['/*DRAW*/', 'draw.js'], ['/*UI*/', 'ui.js']]) html = html.replace(mark, () => read(file));

if (process.argv.includes('--single')) {
  fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
  fs.writeFileSync(path.join(root, 'dist', 'angry-nerds.html'), html);
  console.log('dist/angry-nerds.html', html.length, 'bytes');
  process.exit(0);
}

const www = path.join(root, 'www');
fs.rmSync(www, { recursive: true, force: true });
fs.mkdirSync(path.join(www, 'fonts'), { recursive: true });
fs.copyFileSync(require.resolve('matter-js/build/matter.min.js'), path.join(www, 'matter.min.js'));
const fontDir = path.join(path.dirname(require.resolve('@fontsource/baloo-2/package.json')), 'files');
let faces = '';
for (const wgt of [600, 800]) {
  const f = `baloo-2-latin-${wgt}-normal.woff2`;
  fs.copyFileSync(path.join(fontDir, f), path.join(www, 'fonts', f));
  faces += `@font-face{font-family:"Baloo 2";font-style:normal;font-weight:${wgt};font-display:swap;src:url(fonts/${f}) format("woff2")}`;
}
html = html
  .replace(/<link rel="preconnect"[^\n]*\n/, '')
  .replace(/<link href="https:\/\/fonts\.googleapis\.com[^>]*>/, `<style>${faces}</style>`)
  .replace(/<script src="https:\/\/cdnjs[^>]*><\/script>/, '<script src="matter.min.js"></script>');
if (/https?:\/\/(cdnjs|fonts\.g)/.test(html)) throw new Error('a CDN link is still in the app build');
fs.writeFileSync(path.join(www, 'index.html'), html);
fs.copyFileSync(path.join(root, 'resources', 'icon.png'), path.join(www, 'icon.png'));
console.log('www/ built,', html.length, 'bytes of HTML');
