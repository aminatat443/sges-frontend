import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectDirectory = dirname(fileURLToPath(import.meta.url));
const outputDirectory = join(projectDirectory, 'dist');
const portalAddress = process.env.SGES_PATIENT_PORTAL_URL?.trim();

if (!portalAddress) {
  throw new Error(
    'Missing SGES_PATIENT_PORTAL_URL. Set it in Netlify to the public HTTPS URL of the PHP patient portal.'
  );
}

let portalUrl;
try {
  portalUrl = new URL(portalAddress);
} catch {
  throw new Error('SGES_PATIENT_PORTAL_URL must be an absolute HTTPS URL.');
}

if (
  portalUrl.protocol !== 'https:'
  || portalUrl.username
  || portalUrl.password
  || portalUrl.search
  || portalUrl.hash
) {
  throw new Error(
    'SGES_PATIENT_PORTAL_URL must be an HTTPS URL without credentials, query parameters, or a fragment.'
  );
}

const normalizedPortalUrl = portalUrl.toString().replace(/\/+$/, '');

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

await writeFile(
  join(outputDirectory, 'portal-config.js'),
  `window.SGES_PATIENT_PORTAL_URL = ${JSON.stringify(normalizedPortalUrl)};\n`,
  'utf8'
);

console.log('Netlify frontend built with SGES_PATIENT_PORTAL_URL.');
