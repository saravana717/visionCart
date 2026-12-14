import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createNetlifyRedirects } from './netlify-redirects.mjs';

const redirects = createNetlifyRedirects(
  process.env.VITE_API_BASE_URL?.trim(),
  process.env.NETLIFY === 'true',
);
await writeFile(resolve('dist/_redirects'), redirects, 'utf8');
