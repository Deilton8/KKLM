// Junta e minifica o CSS e o JavaScript de assets/css, assets/js e assets/purek para assets/dist.
// Os ficheiros levam o hash do conteúdo no nome e as páginas HTML são atualizadas para os referenciar,
// o que permite cache de longa duração sem risco de servir versões antigas.
// Uso: npm install && npm run build
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import CleanCSS from 'clean-css';
import { minify } from 'terser';

const site = join(dirname(fileURLToPath(import.meta.url)), '..');
const assets = join(site, 'assets');
const out = join(assets, 'dist');
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const base = ['css/fonts', 'css/tailwind', 'css/icons', 'css/site', 'css/premium', 'css/ux'];
const css = {
  core: base,
  site: [...base, 'css/industries'],
  shop: [...base, 'css/loja'],
  purek: [...base, 'purek/purek'],
  events: [...base, 'css/events'],
};

const js = {
  core: ['data', 'site', 'ux', 'video-card', 'hero-carousel', 'shop-showcase'],
  shop: ['data', 'site', 'ux', 'shop-en', 'loja'],
};

const kb = (n) => (n / 1024).toFixed(1).padStart(6) + ' KB';
const hash = (s) => createHash('sha1').update(s).digest('hex').slice(0, 8);
const names = {};

for (const [name, files] of Object.entries(css)) {
  const src = files.map((f) => readFileSync(join(assets, `${f}.css`), 'utf8')).join('\n');
  const res = new CleanCSS({ level: 1, rebase: false }).minify(src);
  if (res.errors.length) throw new Error(`${name}.css: ${res.errors.join('; ')}`);
  const file = `${name}.${hash(res.styles)}.min.css`;
  writeFileSync(join(out, file), res.styles);
  names[`${name}.css`] = file;
  console.log(`css  ${file.padEnd(26)} ${kb(res.styles.length)}`);
}

for (const [name, files] of Object.entries(js)) {
  const src = files.map((f) => readFileSync(join(assets, 'js', `${f}.js`), 'utf8')).join('\n;\n');
  const res = await minify(src, { compress: { passes: 2 }, mangle: true, format: { comments: /^!|@license/ } });
  const file = `${name}.${hash(res.code)}.min.js`;
  writeFileSync(join(out, file), res.code);
  names[`${name}.js`] = file;
  console.log(`js   ${file.padEnd(26)} ${kb(res.code.length)}`);
}

// atualiza as referências em todas as páginas
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.name === 'node_modules' || e.name.startsWith('.')
      ? []
      : e.isDirectory()
        ? walk(join(dir, e.name))
        : e.name.endsWith('.html')
          ? [join(dir, e.name)]
          : []
  );
let touched = 0;
for (const file of walk(site)) {
  const html = readFileSync(file, 'utf8');
  const next = html.replace(
    /assets\/dist\/([a-z]+)(?:\.[0-9a-f]{8})?\.min\.(css|js)/g,
    (m, name, ext) => `assets/dist/${names[`${name}.${ext}`] ?? `${name}.min.${ext}`}`
  );
  if (next !== html) {
    writeFileSync(file, next);
    touched++;
  }
}
console.log(`${touched} páginas atualizadas`);
