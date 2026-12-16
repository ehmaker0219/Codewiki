// Record first appearance, not the last content edit. Persisting only public
// route keys keeps subsequent builds deterministic without Git or a clock.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const file = path.join(root, 'js/spotlight.js');

function loadCatalog() {
  const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');
  const html = read('index.html').replace(/<!--[\s\S]*?-->/g, '');
  const files = Array.from(html.matchAll(/<script\s+src="(js\/[\w.-]+\.js)(?:\?[^"]*)?"/g), match => match[1]);
  // Document providers run before app.js. Load them in the same order as
  // the site, including new providers added to the entry point.
  const end = files.indexOf('js/app.js');
  if (end < 1) throw new Error('Missing wiki document providers');
  const context = vm.createContext({ window: { addEventListener() {} }, document: { addEventListener() {} } });
  for (const name of [...files.slice(0, end), 'js/telemetry.js', 'js/spotlight.js']) {
    vm.runInContext(read(name), context, { filename: name });
  }
  return context.window;
}

function withOrder(source, rows) {
  const groups = [];
  const seen = new Set();
  let previous;
  for (const { key, id, section, title } of rows) {
    if (seen.has(key) || !title || id.length > 120 || section.length > 120 || title.length > 140) {
      throw new Error('Duplicate, empty or oversized Spotlight target: ' + key);
    }
    seen.add(key);
    if (previous !== id) groups.push([]);
    groups.at(-1).push(JSON.stringify(key));
    previous = id;
  }
  const marker = /(    \/\/ Begin generated Spotlight order\r?\n)[\s\S]*?(    \/\/ End generated Spotlight order)/;
  if (!marker.test(source) || !groups.length) throw new Error('Missing Spotlight catalog or generation markers');
  const newline = source.includes('\r\n') ? '\r\n' : '\n';
  const lines = groups.map(keys => '    ' + keys.join(', ') + ',').join(newline);
  return source.replace(marker, (_, start, end) => start + lines + newline + end);
}

function updateSpotlight(check) {
  const source = fs.readFileSync(file, 'utf8');
  const next = withOrder(source, loadCatalog().CodeWikiSpotlight.catalog());
  if (next === source) return;
  if (check) throw new Error('Spotlight destinations changed. Run: node scripts/update-assets.cjs');
  fs.writeFileSync(file, next);
}
module.exports = { loadCatalog, withOrder, updateSpotlight };
