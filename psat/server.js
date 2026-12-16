// Minimal static file server: serves public/ plus the two vocabulary CSVs.
// sw.js gets a version stamped in, like the deploy workflow does, so offline use can be tested locally.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3004;
const PUBLIC = path.join(__dirname, 'public');
const CSVS = ['/psat-words.csv', '/psat-word-parts.csv'];

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
};

// "dev-" plus a hash of every served file, so any edit makes the browser install a new version.
function devVersion() {
  const hash = crypto.createHash('sha1');
  for (const f of fs.readdirSync(PUBLIC).sort()) hash.update(fs.readFileSync(path.join(PUBLIC, f)));
  for (const f of CSVS) hash.update(fs.readFileSync(path.join(__dirname, f)));
  return `dev-${hash.digest('hex').slice(0, 7)}`;
}

function send(res, file) {
  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not found');
      return;
    }
    const headers = { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' };
    if (path.basename(file) === 'sw.js') {
      data = data.toString().replace('__VERSION__', devVersion());
      headers['Cache-Control'] = 'no-cache';
    }
    res.writeHead(200, headers);
    res.end(data);
  });
}

http
  .createServer((req, res) => {
    const urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (CSVS.includes(urlPath)) return send(res, path.join(__dirname, urlPath));
    const file = path.normalize(path.join(PUBLIC, urlPath === '/' ? 'index.html' : urlPath));
    if (!file.startsWith(PUBLIC + path.sep)) {
      res.writeHead(403);
      res.end();
      return;
    }
    send(res, file);
  })
  .listen(PORT, () => console.log(`Flashcards running at http://localhost:${PORT}`));
