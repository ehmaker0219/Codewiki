const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const port = Number(process.argv[2] || process.env.PORT || 4175);
const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon','.webmanifest':'application/manifest+json','.xml':'application/xml; charset=utf-8'};
const rootFiles = new Set(['index.html', 'planner.html', 'favicon.ico', 'site.webmanifest', 'sitemap.xml']);
http.createServer(async (req, res) => {
  try {
    const name = decodeURIComponent(new URL(req.url, 'http://localhost').pathname).slice(1) || 'index.html';
    if (!rootFiles.has(name) && !/^(css|js|assets)\/[a-zA-Z0-9_./-]+$/.test(name)) throw new Error('Not found');
    if (name.split('/').some(part => part === '..' || part.startsWith('.'))) throw new Error('Not found');
    const file = path.join(root, name);
    const content = await fs.readFile(file);
    res.writeHead(200, {'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control':'no-store'});
    res.end(content);
  } catch {
    res.writeHead(404); res.end('Not found');
  }
}).listen(port, '127.0.0.1', () => console.log(`CodeWiki: http://localhost:${port}/`));
