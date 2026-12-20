const http = require('http');
const fs = require('fs');
const path = require('path');

const WMB_PORT = Number(process.env.WMB_PORT || 4173);
const BIBLE_PORT = Number(process.env.BIBLE_PORT || 4174);
const BASE_DIR = __dirname;

const WMB_ROOT =
  [path.join(BASE_DIR, 'wmb-dist'), path.join(BASE_DIR, 'dist'), BASE_DIR].find(
    (dir) => fs.existsSync(path.join(dir, 'index.html'))
  ) || BASE_DIR;

const BIBLE_ROOT = [path.join(BASE_DIR, 'bible-out'), path.join(BASE_DIR, 'out')].find(
  (dir) => fs.existsSync(path.join(dir, 'index.html'))
);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.bat': 'application/octet-stream',
};

function createStaticServer(rootDir, port, label) {
  const server = http.createServer((req, res) => {
    const reqUrl = new URL(req.url || '/', `http://localhost:${port}`);
    let pathname = decodeURIComponent(reqUrl.pathname);

    if (pathname === '/') pathname = '/index.html';

    const safePath = path.normalize(path.join(rootDir, pathname));
    if (!safePath.startsWith(rootDir)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    let filePath = safePath;
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      // Support Next.js static export routes (/dock -> /dock.html)
      const htmlCandidate = `${safePath.replace(/[\\/]+$/, '')}.html`;
      if (fs.existsSync(htmlCandidate) && fs.statSync(htmlCandidate).isFile()) {
        filePath = htmlCandidate;
      } else {
        // SPA fallback for Vite routes (/dock, /lowerthirds, /projector)
        filePath = path.join(rootDir, 'index.html');
      }
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    fs.readFile(filePath, (err, data) => {
      if (err) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(data);
    });
  });

  server.listen(port, '127.0.0.1', () => {
    console.log(`[${label}] Running at http://localhost:${port}`);
  });

  server.on('error', (err) => {
    console.error(`[ERROR] ${label} failed on port ${port}:`, err.message);
    process.exit(1);
  });
}

createStaticServer(WMB_ROOT, WMB_PORT, 'WMB Messages');
if (BIBLE_ROOT) {
  createStaticServer(BIBLE_ROOT, BIBLE_PORT, 'Hindi-English Bible');
}
console.log('Keep this window open while presenting. Close it when finished.');
