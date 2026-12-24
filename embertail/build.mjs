// node build.mjs → concatenates src/ into one self-contained embertail.html (comments and indentation left out, --full keeps them; no dependencies)
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { simFiles } from './tools/load.mjs'; import { strip } from './tools/strip.mjs';
const R = path.dirname(fileURLToPath(import.meta.url)), rd = f => fs.readFileSync(path.join(R, f), 'utf8');
const out = process.argv[2] && !process.argv[2].startsWith('--') ? path.resolve(process.argv[2]) : path.join(R, 'embertail.html');
const land = (d, re) => fs.readdirSync(path.join(R, 'src', d)).filter(f => re.test(f)).sort().map(f => `src/${d}/${f}`);
export const FILES = [...simFiles(), 'src/save.js', ...['themes', 'view', 'sky', 'tiles', 'objects', 'foes', 'bossart_a', 'bossart_b', 'hero', 'fx'].map(f => `src/gfx/${f}.js`), ...land('gfx', /^(land_|mechart|foes_|boss_).*\.js$/), 'src/audio/audio.js', ...land('audio', /^songs_.*\.js$/), 'src/ui/input.js', 'src/ui/hud.js', 'src/ui/screens.js', ...land('ui', /^x_.*\.js$/), 'src/main.js'];
const full = process.argv.includes('--full'), js = "'use strict';\n(() => {\n" + FILES.map(f => full ? `// ======== ${f}\n` + rd(f) : strip(rd(f))).join('\n') + '\n})();';
try { new Function(js); } catch (e) { console.error('SYNTAX:', e.message); fs.writeFileSync('/tmp/embertail_bad.js', js); process.exitCode = 1; }
if (/<\/script/i.test(js)) { console.error('contains </script'); process.exit(1); }
const html = rd('src/shell.html').replace('/*CSS*/', () => ['src/ui/style.css', ...land('ui', /^x_.*\.css$/)].map(rd).join('\n')).replace('/*JS*/', () => js);
fs.writeFileSync(out, html); console.log('built', out, (html.length / 1024).toFixed(0) + ' KB');
