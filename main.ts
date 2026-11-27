// Black Friday deal finder entry (Node 22, standard library only).
// The site lives in app/ beside this file: plain static files a browser
// opens at app/index.html (HTML, CSS, ES modules, no build step), with
// nothing it runs, styles or shows loaded over the network. Its 24 deals
// are real Black Friday 2026 prices the agent found and checked itself on
// 27 Nov 2026 at the stores named on each deal, held in app/deals.js, each
// with its store link, sale price, usual price, discount, savings, check
// time, source and an honest verdict on whether it is really a deal.
// This program hands the site in: it copies app/ and screenshots/ to the
// output directory and writes dossier.json there with the vendored
// make.fun library. Leave vendor/makefun-frontend.ts as it is: the scorer
// requires dossier.json to be byte for byte what its own copy writes.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function copySite() {
  if (!existsSync(join(here, 'app', 'index.html'))) {
    throw new Error('app/index.html is missing; the site cannot be handed in.');
  }
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'app'), join(out, 'app'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }
}

copySite();

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the bytes; the others refuse an entry the
// scorer would refuse (more than 4 screenshots or one over 256 KiB; more than 993 files and directories in app/ or
// 16 MiB of app files: app/ counts beside /output's own 1000-entry cap, its screenshots/ and dossier.json).
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, { text_max_bytes: 163840, screenshots: { max: 4, max_bytes: 262144 }, app_max_files: 993, app_max_bytes: 16777216 }),
);

console.log('Black Friday deal finder handed in to ' + out);
