import { resolve } from 'path';
import fs from 'fs';
import { defineConfig } from 'vite';

// Plugin to support clean URLs and custom 404 preview in local dev server
function cleanUrlsPlugin() {
  return {
    name: 'clean-urls',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const urlObj = new URL(req.url, `http://${req.headers.host}`);
        const pathname = urlObj.pathname;

        // Handle portfolio sub-routes: /portfolio/slug-name -> /project.html
        const parts = pathname.split('/').filter(Boolean);
        if (parts[0] === 'portfolio' && parts.length > 1) {
          req.url = '/project.html' + urlObj.search;
          next();
          return;
        }

        // If the pathname doesn't have an extension and isn't root, map to existing .html or 404.html
        if (pathname && !pathname.includes('.') && pathname !== '/' && !pathname.startsWith('/@')) {
          const candidateHtml = resolve(__dirname, pathname.slice(1) + '.html');
          if (fs.existsSync(candidateHtml)) {
            req.url = req.url.replace(pathname, pathname + '.html');
          } else {
            res.statusCode = 404;
            req.url = '/404.html';
          }
        }
        next();
      });
    }
  }
}

export default defineConfig({
  plugins: [cleanUrlsPlugin()],
  server: {
    watch: {
      ignored: ['**/.figma-export*', '**/*.tmp', '**/*.crdownload', '**/*.part', '**/public/cv/**'],
      awaitWriteFinish: {
        stabilityThreshold: 300,
        pollInterval: 100,
      },
    },
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        project: resolve(__dirname, 'project.html'),
        portfolio: resolve(__dirname, 'portfolio.html'),
        experience: resolve(__dirname, 'experience.html'),
        '404': resolve(__dirname, '404.html'),
      },
    },
  },
});
