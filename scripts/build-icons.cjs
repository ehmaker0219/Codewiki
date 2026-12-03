// Rebuild desktop/home-screen icons from the existing vector symbol.
// Usage: node scripts/build-icons.cjs [path to a locally available sharp module]
// sharp is only needed when regenerating icons; it is not a site dependency.
const fs = require('node:fs');
const path = require('node:path');
const sharp = require(process.argv[2] || 'sharp');
const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'assets/logo-symbol.svg'));
const destination = path.join(root, 'assets/icons');

async function render(size) {
  return sharp(source, {density: 384})
    .resize(size, size)
    .flatten({background: '#dfe8f6'})
    .png()
    .toBuffer();
}

async function build() {
  fs.mkdirSync(destination, {recursive: true});
  for (const size of [180, 192, 512]) {
    fs.writeFileSync(path.join(destination, `codewiki-${size}.png`), await render(size));
  }

  // PNG-backed ICO frames keep Windows shortcuts sharp at every common scale.
  const sizes = [16, 32, 48, 64, 128, 256];
  const images = await Promise.all(sizes.map(render));
  const directory = Buffer.alloc(6 + sizes.length * 16);
  directory.writeUInt16LE(1, 2);
  directory.writeUInt16LE(sizes.length, 4);
  let offset = directory.length;
  images.forEach((image, index) => {
    const entry = 6 + index * 16;
    directory[entry] = sizes[index] === 256 ? 0 : sizes[index];
    directory[entry + 1] = directory[entry];
    directory.writeUInt16LE(1, entry + 4);
    directory.writeUInt16LE(32, entry + 6);
    directory.writeUInt32LE(image.length, entry + 8);
    directory.writeUInt32LE(offset, entry + 12);
    offset += image.length;
  });
  fs.writeFileSync(path.join(root, 'favicon.ico'), Buffer.concat([directory, ...images]));
  console.log('Generated CodeWiki PNG icons and multi-resolution favicon.ico.');
}

build().catch(error => { console.error(error.message); process.exitCode = 1; });
