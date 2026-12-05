// Verkleinert die Videos des Karussells für das Web (braucht ffmpeg im Pfad).
//
//   node shopware/videos-verkleinern.mjs
//
// Liest die Videos aus shopware/medien-upload/ und schreibt verkleinerte Fassungen
// (960 × 540, H.264, ohne Ton, Dateikopf am Anfang) nach shopware/medien-upload/videos-klein/.
// Die Kacheln sind höchstens 480 × 360 px groß – 960 × 540 reicht auch für scharfe Displays.
// Mit FFMPEG=<Pfad> lässt sich ein bestimmtes ffmpeg angeben.

import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const sourceDir = join(here, 'medien-upload');
const targetDir = join(sourceDir, 'videos-klein');
const ffmpeg = process.env.FFMPEG || 'ffmpeg';

const sources = readdirSync(sourceDir)
    .filter((name) => /^hamburgpapier-produktion-\d{2}-[a-z-]+\.mp4$/.test(name))
    .map((name) => join(sourceDir, name));
// Das Stapelroboter-Video stammt aus den Shop-Medien und liegt in einem eigenen Ordner
const extra = join(sourceDir, 'original-stapelroboter', 'hamburgpapier-produktion-12-stapelroboter.mp4');
if (existsSync(extra)) sources.push(extra);

if (!sources.length) { console.error('Keine Videos in ' + sourceDir + ' gefunden.'); process.exit(1); }
mkdirSync(targetDir, { recursive: true });

const mb = (bytes) => (bytes / 1048576).toFixed(2).padStart(6) + ' MB';
let before = 0;
let after = 0;

for (const source of sources.sort((a, b) => basename(a).localeCompare(basename(b)))) {
    const target = join(targetDir, basename(source).replace(/\.mp4$/, '-540p.mp4'));
    execFileSync(ffmpeg, [
        '-y', '-loglevel', 'error', '-i', source,
        '-vf', 'scale=960:540:flags=lanczos',
        '-c:v', 'libx264', '-preset', 'slow', '-crf', '27',
        '-maxrate', '1800k', '-bufsize', '3600k',
        '-profile:v', 'high', '-pix_fmt', 'yuv420p',
        '-an', '-movflags', '+faststart',
        target
    ], { stdio: ['ignore', 'inherit', 'inherit'] });
    const a = statSync(source).size;
    const b = statSync(target).size;
    before += a;
    after += b;
    console.log(`${basename(target).padEnd(58)} ${mb(a)} -> ${mb(b)}  (${Math.round((b / a) * 100)} %)`);
}
console.log(`${'gesamt'.padEnd(58)} ${mb(before)} -> ${mb(after)}  (${Math.round((after / before) * 100)} %)`);
