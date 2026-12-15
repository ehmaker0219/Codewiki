/* Keep local PDF rendering available on static hosting. */
const fs = require('node:fs');
const path = require('node:path');
const source = path.dirname(require.resolve('pdfjs-dist/package.json'));
const target = path.join(__dirname, '..', 'js', 'vendor', 'pdfjs');
const files = { 'pdf.min.js': 'build/pdf.min.mjs', 'pdf.worker.min.js': 'build/pdf.worker.min.mjs', 'LICENSE': 'LICENSE' };
const check = process.argv.includes('--check');
if (!check) fs.mkdirSync(target, { recursive: true });
for (const [name, file] of Object.entries(files)) {
  const data = fs.readFileSync(path.join(source, file), 'utf8').replace(/\r\n/g, '\n');
  const dest = path.join(target, name);
  if (!check) fs.writeFileSync(dest, data);
  else if (fs.readFileSync(dest, 'utf8').replace(/\r\n/g, '\n') !== data) throw Error('Run node scripts/build-exam-pdf.cjs');
}
