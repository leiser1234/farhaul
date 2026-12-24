import { build } from 'esbuild'; import fs from 'fs';
const r = await build({ entryPoints: ['site/js/main.js'], bundle: true, minify: true, format: 'iife', write: false, alias: { 'three/addons': './node_modules/three/examples/jsm' } });
let h = fs.readFileSync('site/index.html', 'utf8'); const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script'), css = fs.readFileSync('site/css/style.css', 'utf8');
h = h.replace(/<script type="importmap">.*?<\/script>\n/s, '').replace('<link rel="stylesheet" href="css/style.css">', () => `<style>${css}</style>`).replace('<script type="module" src="js/main.js"></script>', () => `<script>${js}</script>`); fs.writeFileSync('far-haul-offline.html', h); console.log(h.length);
