import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const publicDir = path.join(rootDir, 'public');

const html = fs.readFileSync(path.join(publicDir, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(publicDir, 'style.css'), 'utf8');
const audioJs = fs.readFileSync(path.join(publicDir, 'js/audio.js'), 'utf8');
const spritesJs = fs.readFileSync(path.join(publicDir, 'js/sprites.js'), 'utf8');
const worldJs = fs.readFileSync(path.join(publicDir, 'js/world.js'), 'utf8');
const gameJs = fs.readFileSync(path.join(publicDir, 'js/game.js'), 'utf8');

let bundled = html.replace(
  '<link rel="stylesheet" href="style.css" />',
  `<style>\n${css}\n</style>`
);

bundled = bundled.replace(
  /<script src="js\/audio\.js"><\/script>\s*<script src="js\/sprites\.js"><\/script>\s*<script src="js\/world\.js"><\/script>\s*<script src="js\/game\.js"><\/script>/,
  `<script>\n${audioJs}\n</script>\n<script>\n${spritesJs}\n</script>\n<script>\n${worldJs}\n</script>\n<script>\n${gameJs}\n</script>`
);

const outDir = path.join(rootDir, 'dist');
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, 'galefalcon-sky-chasm.html');
fs.writeFileSync(outPath, bundled, 'utf8');

const extraOut = process.argv[2];
if (extraOut) {
  fs.mkdirSync(path.dirname(extraOut), { recursive: true });
  fs.writeFileSync(extraOut, bundled, 'utf8');
}

console.log(`Bundled standalone playable HTML (${Math.round(bundled.length / 1024)} KB) -> ${outPath}`);
