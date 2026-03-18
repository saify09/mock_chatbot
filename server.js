/**
 * MedAssist — Local Development Server
 * Uses ONLY Node.js built-in modules (http, fs, path, url).
 * Zero external dependencies required for local dev.
 *
 * On Vercel: /api/*.js run as individual serverless functions.
 * Locally:   node server.js  →  http://localhost:3000
 */
'use strict';

const http = require('http');
const fs   = require('fs');
const path = require('path');
const url  = require('url');

const PORT   = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, 'public');
const APIS   = path.join(__dirname, 'api');

const MIME = {
  '.html':'text/html; charset=utf-8', '.js':'application/javascript',
  '.css':'text/css', '.json':'application/json', '.png':'image/png',
  '.svg':'image/svg+xml', '.ico':'image/x-icon', '.woff2':'font/woff2',
};

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', c => { raw += c; });
    req.on('end', () => { try { resolve(raw ? JSON.parse(raw) : {}); } catch { resolve({}); } });
    req.on('error', reject);
  });
}

function shimRes(res) {
  res.status = code => { res.statusCode = code; return res; };
  res.json   = data => {
    const body = JSON.stringify(data);
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Length', Buffer.byteLength(body));
    res.end(body); return res;
  };
  res.setHeader('X-Content-Type-Options',    'nosniff');
  res.setHeader('X-Frame-Options',           'DENY');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000');
  res.setHeader('Access-Control-Allow-Origin',  '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
}

// Load handlers
const handlers = {};
fs.readdirSync(APIS).filter(f => f.endsWith('.js')).forEach(f => {
  handlers[f.replace('.js','')] = require(path.join(APIS, f));
});

function serveStatic(res, fp) {
  fs.readFile(fp, (err, data) => {
    if (err) {
      fs.readFile(path.join(PUBLIC,'index.html'), (e2, spa) => {
        if (e2) { res.statusCode=404; res.end('Not found'); return; }
        res.setHeader('Content-Type', MIME['.html']); res.end(spa);
      }); return;
    }
    const ext = path.extname(fp);
    res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  const parsed   = url.parse(req.url, true);
  const pathname = parsed.pathname;
  shimRes(res);
  if (req.method === 'OPTIONS') { res.statusCode=200; res.end(); return; }

  if (pathname.startsWith('/api/')) {
    const name    = pathname.split('/')[2];
    const handler = handlers[name];
    if (!handler) { res.statusCode=404; res.json({ error: `Unknown API: ${name}` }); return; }
    try {
      const body = await readBody(req);
      req.body  = body;
      req.query = parsed.query;
      handler(req, res);
    } catch(err) {
      res.statusCode=500; res.json({ error:'Internal error', detail: err.message });
    }
    return;
  }

  const safe = pathname.replace(/\.\./g,'').replace(/^\//,'');
  serveStatic(res, path.join(PUBLIC, safe || 'index.html'));
});

server.listen(PORT, () => {
  console.log(`\nMedAssist running → http://localhost:${PORT}`);
  console.log(`APIs: ${Object.keys(handlers).map(h=>`/api/${h}`).join(', ')}\n`);
});

server.on('error', err => {
  if (err.code==='EADDRINUSE') console.error(`Port ${PORT} busy. Try PORT=3001 node server.js`);
  else console.error('Server error:', err);
  process.exit(1);
});
