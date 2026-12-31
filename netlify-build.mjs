import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectDirectory = dirname(fileURLToPath(import.meta.url));
const outputDirectory = join(projectDirectory, 'dist');
const apiAddress = process.env.SGES_API_URL?.trim();

if (!apiAddress) {
  throw new Error('Missing SGES_API_URL. Set it to the public HTTPS backend origin in Netlify.');
}

let apiUrl;
try {
  apiUrl = new URL(apiAddress);
} catch {
  throw new Error('SGES_API_URL must be an absolute HTTPS backend URL.');
}

if (
  apiUrl.protocol !== 'https:'
  || apiUrl.username
  || apiUrl.password
  || (apiUrl.pathname !== '' && apiUrl.pathname !== '/')
  || apiUrl.search
  || apiUrl.hash
) {
  throw new Error('SGES_API_URL must be an HTTPS origin without a path, credentials, query, or fragment.');
}

const normalizedApiUrl = apiUrl.origin;

await rm(outputDirectory, { recursive: true, force: true });
await mkdir(outputDirectory, { recursive: true });

for (const entry of [
  'assets-config.js',
  'api-config.js',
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

await writeFile(
  join(outputDirectory, 'api-config.js'),
  `window.SGES_API_URL = ${JSON.stringify(normalizedApiUrl)};\n`,
  'utf8'
);

console.log('Netlify frontend built with direct HTTPS API configuration.');
