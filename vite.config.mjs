import { defineConfig } from 'vite';
import path from 'node:path';
import { readFileSync, existsSync } from 'node:fs';
import { renderPage, root } from './scripts/templates.mjs';

// Serve missing document requests with the same shared template as /404.html.
function missingPage(preview = false) {
  const directory = preview ? path.join(root, 'dist') : root;
  return (req, res, next) => {
    if (!['GET', 'HEAD'].includes(req.method) || !req.headers.accept?.includes('text/html')) return next();
    const { pathname } = new URL(req.url, 'http://localhost');
    const file = path.join(directory, pathname);
    if (pathname.startsWith('/@') || existsSync(file) || existsSync(file + '.html')) return next();
    const source = readFileSync(path.join(directory, '404.html'), 'utf8');
    const html = preview ? source : renderPage('404.html', source);
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(req.method === 'HEAD' ? undefined : html);
  };
}

export default defineConfig({
  server: {
    host: '127.0.0.1',
    port: 3000,
    strictPort: true,
    watch: { usePolling: true, interval: 300, ignored: ['**/dist/**', '**/flat/**', '**/.git/**'] },
  },
  plugins: [
    {
      name: 'html-includes',
      transformIndexHtml: {
        order: 'pre',
        handler(html, context) {
          return renderPage(path.basename(context.filename), html);
        },
      },
      configurePreviewServer(server) {
        server.middlewares.use(missingPage(true));
      },
      configureServer(server) {
        server.middlewares.use(missingPage());
        // Vite watches the entire project; reload HTML, CSS, JS and image edits.
        server.watcher.on('all', (event, file) => {
          if (
            ['add', 'unlink', 'change'].includes(event) &&
            /\.(html|json|css|js|mjs|svg|png|jpe?g|webp)$/i.test(file)
          ) {
            server.ws.send({ type: 'full-reload' });
          }
        });
      },
    },
  ],
});
