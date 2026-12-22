import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pageFiles, renderPage } from './templates.mjs';

mkdirSync('dist/src', {recursive: true});
cpSync('assets', 'dist/assets', {recursive: true});
cpSync('node_modules/@fontsource/inter/files/inter-latin-400-normal.woff2', 'dist/assets/inter.woff2');
const css = readFileSync('dist/assets/header.css', 'utf8');
writeFileSync('dist/assets/header.css', css.replace('../node_modules/@fontsource/inter/files/inter-latin-400-normal.woff2', './inter.woff2'));
cpSync('node_modules/@fontsource/inter/LICENSE', 'dist/assets/inter-license.txt');
for (const file of ['header', 'services', 'home-sections', 'about', 'journal', 'contact', 'reveals', 'locations', 'location']) {
  cpSync('src/' + file + '.js', 'dist/src/' + file + '.js');
}
// Every non-redirect page must render the same shared includes as the homepage.
const home = renderPage('index.html', readFileSync('index.html', 'utf8'));
const shared = [/<header id="site-header"[\s\S]*?<\/header>/g, /<footer id="site-footer"[\s\S]*?<\/footer>/g];
for (const file of pageFiles()) {
  const html = file === 'index.html' ? home : renderPage(file, readFileSync(file, 'utf8'));
  if (!html.includes('<meta http-equiv="refresh"')) {
    for (const pattern of shared) {
      const matches = html.match(pattern);
      if (matches?.length !== 1 || matches[0] !== home.match(pattern)?.[0] || matches[0].match(/<nav\b/g)?.length !== 1) {
        throw new Error(file + ' must use the shared header and footer with one responsive nav each.');
      }
    }
  }
  writeFileSync('dist/' + file, html);
}
