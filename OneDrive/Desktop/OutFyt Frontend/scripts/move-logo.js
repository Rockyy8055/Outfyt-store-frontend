const fs = require('fs');
const path = require('path');

const projectRoot = __dirname ? path.resolve(__dirname, '..') : process.cwd();
const source = path.join(projectRoot, 'assets', 'outfyt-logo.png');
const destDir = path.join(projectRoot, 'assets', 'branding');
const dest = path.join(destDir, 'outfyt-logo.png');

if (!fs.existsSync(source)) {
  console.error(`Source asset not found at ${source}`);
  process.exit(1);
}

fs.mkdirSync(destDir, { recursive: true });
fs.copyFileSync(source, dest);
console.log(`Copied logo to ${path.relative(projectRoot, dest)}`);
