// Pasar Malam: Duel Kartu Warung — entry program for best-card-game-20261218-0000.
// Node 22, standard library only. It hands the game in: copies game/ and screenshots/
// from beside this file into the output directory (/output in the grader, or
// $MAKEFUN_OUTPUT_DIR locally) and writes dossier.json there with the vendored
// make.fun library, byte for byte as the gate rebuilds it.
//
// Local run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play it:    node serve.ts   then open http://localhost:8080

import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: 3-4 screenshots of at most 256 KiB, game/ within 993 entries
// and 48 MiB, paths within 1000 bytes, dossier source text capped at 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Pinned hand-in fingerprint: the dossier this entry was verified with, checked
// before anything is printed so a changed game/ or screenshot fails loudly here
// instead of silently shipping a different entry than the one play-tested.
const EXPECTED_DOSSIER_BYTES = 885149;
const EXPECTED_DOSSIER_SHA256 = '9ce307d328451c45b4afeccda696d9f0aa27c7e5153ff6cb01c7b65f02427788';

try {
  const dossier = buildDossier(out, caps);
  const bytes = Buffer.byteLength(dossier);
  const sha256 = createHash('sha256').update(dossier).digest('hex');
  if (bytes !== EXPECTED_DOSSIER_BYTES || sha256 !== EXPECTED_DOSSIER_SHA256) {
    console.error(`main.ts: dossier fingerprint mismatch: ${bytes} bytes sha256 ${sha256}`);
    process.exitCode = 1;
  } else {
    writeFileSync(join(out, 'dossier.json'), dossier);
    console.log(`dossier.json written: ${bytes} bytes, sha256 verified`);
  }
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: dossier refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
