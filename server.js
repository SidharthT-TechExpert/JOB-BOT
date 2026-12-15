/**
 * server.js
 * Local Job Co-Pilot Server:
 * - Serves the interactive Dashboard & Resumes strictly from ./output
 * - Allows 1-Click Launch of Chrome Auto-Filler from the local web dashboard
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const { launchAutofill } = require('./lib/autofill');

const PORT = Number(process.env.PORT) || 3000;
const HOST = '127.0.0.1';
const OUTPUT_DIR = path.resolve(__dirname, 'output');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.pdf': 'application/pdf',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.png': 'image/png'
};

function isAllowedLocalOrigin(origin, expectedPort = PORT) {
  if (!origin) return true;
  try {
    const parsed = new URL(origin);
    return (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') && parsed.port === String(expectedPort);
  } catch (_) {
    return false;
  }
}

function resolveSafeOutputPath(rawPathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(rawPathname);
  } catch (_) {
    return { errorStatus: 400, errorMessage: '400 Bad Request' };
  }

  if (decoded.includes('\0')) {
    return { errorStatus: 400, errorMessage: '400 Bad Request' };
  }

  const relativePath = decoded === '/' ? 'dashboard.html' : decoded.replace(/^\/+/, '');
  const resolved = path.resolve(OUTPUT_DIR, relativePath);

  if (resolved !== OUTPUT_DIR && !resolved.startsWith(OUTPUT_DIR + path.sep)) {
    return { errorStatus: 403, errorMessage: '403 Forbidden' };
  }

  const relParts = path.relative(OUTPUT_DIR, resolved).split(path.sep);
  if (relParts.some(part => part.startsWith('.'))) {
    return { errorStatus: 403, errorMessage: '403 Forbidden' };
  }

  return { filePath: resolved };
}

const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');

  let parsedUrl;
  try {
    parsedUrl = new URL(req.url, `http://${HOST}:${PORT}`);
  } catch (_) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('400 Bad Request');
    return;
  }
  const pathname = parsedUrl.pathname;

  if (pathname === '/api/autofill') {
    if (req.method !== 'POST') {
      res.writeHead(405, { 'Content-Type': 'application/json; charset=utf-8', 'Allow': 'POST' });
      res.end(JSON.stringify({ success: false, error: 'Method Not Allowed. Use POST.' }));
      return;
    }

    const activePort = (req.socket && req.socket.localPort) || PORT;
    if (!isAllowedLocalOrigin(req.headers.origin, activePort)) {
      res.writeHead(403, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ success: false, error: 'Forbidden cross-origin request.' }));
      return;
    }

    const rawIndex = parsedUrl.searchParams.get('index') || '0';
    if (!/^\d+$/.test(rawIndex)) {
      res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ success: false, error: 'Invalid job index.' }));
      return;
    }

    const jobIdx = parseInt(rawIndex, 10);
    console.log(`📡 Dashboard requested Chrome Auto-Filler for Job #${jobIdx}`);

    try {
      const result = await launchAutofill(jobIdx);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ success: true, message: `Chrome Auto-Filler launched for Job #${jobIdx}`, job: result }));
    } catch (err) {
      console.error('Autofill error:', err.message);
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('405 Method Not Allowed');
    return;
  }

  const resolved = resolveSafeOutputPath(pathname);
  if (resolved.errorStatus) {
    res.writeHead(resolved.errorStatus, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(resolved.errorMessage);
    return;
  }

  const filePath = resolved.filePath;
  let stat;
  try {
    stat = fs.statSync(filePath);
  } catch (_) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('404 Not Found');
    return;
  }

  if (!stat.isFile()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('404 Not Found');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Server Error');
    } else {
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(req.method === 'HEAD' ? undefined : content);
    }
  });
});

if (require.main === module) {
  server.listen(PORT, HOST, () => {
    console.log('====================================================');
    console.log(`🚀 Job Co-Pilot Server running at: http://localhost:${PORT}`);
    console.log('👉 1-Click Chrome Auto-Filler is now ENABLED!');
    console.log('====================================================');
  });
}

module.exports = { server, resolveSafeOutputPath, isAllowedLocalOrigin };
