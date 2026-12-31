import { cp, mkdir, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectDirectory = dirname(fileURLToPath(import.meta.url));
const outputDirectory = join(projectDirectory, 'dist');

await rm(outputDirectory, { recursive: true, force: true });
await mkdir(outputDirectory, { recursive: true });

for (const entry of [
  'assets-config.js',
  'connexion.html',
  'css',
  'images',
  'index.html',
  'js',
  'manifest.json',
  'public/assets',
]) {
  const outputPath = entry === 'public/assets'
    ? join(outputDirectory, 'assets')
    : join(outputDirectory, entry);
  await cp(join(projectDirectory, entry), outputPath, { recursive: true });
}

console.log('Netlify frontend built with same-origin backend proxy routes.');
