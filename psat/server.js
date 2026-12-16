// Minimal static file server: serves public/ plus the two vocabulary CSVs.
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3004;
const PUBLIC = path.join(__dirname, 'public');
const CSVS = ['/psat-words.csv', '/psat-word-parts.csv'];

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
};

function send(res, file) {
  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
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
