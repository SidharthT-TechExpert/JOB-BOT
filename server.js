/**
 * server.js
 * Local Job Co-Pilot Server:
 * - Serves the interactive Dashboard & Resumes
 * - Allows 1-Click Launch of Chrome Auto-Filler directly from the web dashboard
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const { launchAutofill } = require('./lib/autofill');

const PORT = 3000;
const OUTPUT_DIR = path.join(__dirname, 'output');

const MIME_TYPES = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.pdf': 'application/pdf',
  '.png': 'image/png'
};

const server = http.createServer(async (req, res) => {
  const parsedUrl = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = parsedUrl.pathname;

  // Endpoint: 1-Click Chrome Auto-Filler
  if (pathname === '/api/autofill') {
    const jobIdx = parseInt(parsedUrl.searchParams.get('index') || '0', 10);
    console.log(`📡 Dashboard requested Chrome Auto-Filler for Job #${jobIdx}`);
    
    // Launch Chrome in background
    launchAutofill(jobIdx).catch(err => console.error('Autofill error:', err.message));

    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: true, message: `Chrome Auto-Filler launched for Job #${jobIdx}` }));
    return;
  }

  // Serve static dashboard and resumes
  let filePath = path.join(OUTPUT_DIR, pathname === '/' ? 'dashboard.html' : pathname);
  
  if (!fs.existsSync(filePath)) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('404 Not Found');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(500);
      res.end('Server Error');
    } else {
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(content);
    }
  });
});

server.listen(PORT, () => {
  console.log(`====================================================`);
  console.log(`🚀 Job Co-Pilot Server running at: http://localhost:${PORT}`);
  console.log(`👉 1-Click Chrome Auto-Filler is now ENABLED!`);
  console.log(`====================================================`);
});
