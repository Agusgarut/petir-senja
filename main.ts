// PETIR SENJA — main.ts (Node 22, standard library only)
// Hands the game in: copies game/ and screenshots/ from beside this file
// into the output directory and writes dossier.json with the vendored
// make.fun library, the summary the judge reads.
//
// Safety rules this file follows (learned from earlier rejected entries):
// - The repo directory comes from THIS file's own location, never from the
//   process working directory: the grader runs with cwd "/" and would look
//   for /game and die with exit 1 if we used process.cwd().
// - The output directory is only ever created (mkdirSync, recursive) and
//   copied into. Nothing is ever deleted, removed or unlinked there: the
//   grader sandbox cannot delete /output, so a delete would exit 1.
// - Only the freshly written dossier.json is chmodded (0644, so it is
//   world-readable whatever the umask). The output directory itself is
//   never chmodded: in the grader it is a root-owned mount and chmod
//   throws EPERM for the unprivileged program user.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { chmodSync, cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

// Repo root = the directory holding this entrypoint file.
const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

// The scorer's caps: text_max_bytes shapes the dossier bytes; the rest
// refuse an entry the scorer would refuse (too many screenshots, one over
// 256 KiB, game/ over 993 files or 48 MiB, a path over 1000 bytes).
const dossierCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const dossierPath = join(outDir, 'dossier.json');
try {
  writeFileSync(dossierPath, buildDossier(outDir, dossierCaps));
  // The one chmod this program does: the file it just wrote, so the
  // grader can read it whatever the umask was.
  chmodSync(dossierPath, 0o644);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; print every refusal we can
  // find, each with the path and the cap it breaks, then exit 1. The
  // grader keeps a run's output from you, so a local run is where you
  // read this before you submit.
  console.error(refusalSummary(outDir, dossierCaps, err));
  process.exitCode = 1;
}

// ---- refusal reporting (my own walk, same shape buildDossier uses) ----

function refusalSummary(dir: string, caps: DossierCaps, err: Error): string {
  const lines: string[] = [];
  const fmt = (n: number): string => n.toLocaleString('en-US');
  const isDir = (p: string): boolean => {
    try { return lstatSync(p).isDirectory(); } catch { return false; }
  };
  const readDir = (p: string): string[] => {
    try { return readdirSync(p); } catch { return []; }
  };

  // game/: count entries and bytes, check index.html exists and fits.
  const gameDir = join(dir, 'game');
  if (!isDir(gameDir)) {
    lines.push('dossier: game/ is missing or not a directory');
  } else {
    let entries = 0;
    let bytes = 0;
    const stack: string[] = [''];
    while (stack.length > 0) {
      const rel = stack.pop()!;
      for (const name of readDir(rel === '' ? gameDir : join(gameDir, rel))) {
        const relPath = rel === '' ? name : `${rel}/${name}`;
        if (Buffer.byteLength(relPath) > (caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES)) {
          lines.push(`dossier cap: game/${relPath} is a path of ${fmt(Buffer.byteLength(relPath))} bytes`);
        }
        entries++;
        const st = lstatSync(join(gameDir, relPath));
        if (st.isDirectory()) stack.push(relPath);
        else if (st.isFile()) bytes += st.size;
        else lines.push(`dossier: game/${relPath} is not a plain file`);
      }
    }
    if (entries > (caps.game_max_files ?? 993)) {
      lines.push(`dossier cap: game/ has ${fmt(entries)} files and directories (max ${fmt(caps.game_max_files ?? 993)})`);
    }
    if (bytes > (caps.game_max_bytes ?? 50331648)) {
      lines.push(`dossier cap: game/ files come to ${fmt(bytes)} bytes (max ${fmt(caps.game_max_bytes ?? 50331648)})`);
    }
    const index = join(gameDir, 'index.html');
    if (!existsSync(index)) lines.push('dossier: game/index.html is missing');
    else if (lstatSync(index).size > INDEX_HTML_MAX_BYTES) {
      lines.push(`dossier cap: game/index.html is ${fmt(lstatSync(index).size)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
    }
  }

  // screenshots/: 3-4 images, each a PNG or JPEG under 256 KiB.
  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDir(shotsDir)) {
    lines.push('dossier: screenshots/ is missing or not a directory');
  } else {
    const shots = readDir(shotsDir).filter((n) => !n.startsWith('.')).sort();
    if (shots.length === 0) lines.push('dossier: screenshots/ holds no image');
    if (shots.length > maxShots) {
      lines.push(`dossier cap: screenshots/ has ${fmt(shots.length)} files (max ${fmt(maxShots)})`);
    }
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        lines.push(`dossier: screenshots/${name}: bad name (letters, digits, . _ -, 1-128 chars)`);
      }
      const p = join(shotsDir, name);
      const size = lstatSync(p).size;
      if (size > maxShotBytes) {
        lines.push(`dossier cap: screenshots/${name} is ${fmt(size)} bytes (max ${fmt(maxShotBytes)})`);
      }
      const head = Buffer.alloc(8);
      const fd = openSync(p, 'r');
      try { readSync(fd, head, 0, 8, 0); } finally { closeSync(fd); }
      if (!head.equals(pngMagic) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        lines.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
      }
    }
  }

  if (lines.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${lines.length} reason${lines.length === 1 ? '' : 's'}):`,
    ...lines.map((l) => `  ${l}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
