const fs = require('fs');
const path = require('path');

const projectRoot = path.resolve(__dirname, '..');
const legacyPaths = [
  path.join(projectRoot, 'assets', 'branding', 'outfyt-logo.png'),
  path.join(projectRoot, 'assets', 'outfyt-logo.png'),
];
const targetDir = path.join(projectRoot, 'assets', 'images');
const targetPath = path.join(targetDir, 'outfyt-logo.png');

const sourcePath = legacyPaths.find((candidate) => fs.existsSync(candidate));

if (!sourcePath) {
  console.error('Could not find existing OutFyt logo to relocate.');
  process.exit(1);
}

fs.mkdirSync(targetDir, { recursive: true });
fs.copyFileSync(sourcePath, targetPath);

// Remove any legacy copies except the chosen source if it matches target
legacyPaths.forEach((legacy) => {
  if (fs.existsSync(legacy) && legacy !== targetPath) {
    fs.rmSync(legacy, { force: true });
  }
});

console.log(`OutFyt logo relocated to ${path.relative(projectRoot, targetPath)}`);
