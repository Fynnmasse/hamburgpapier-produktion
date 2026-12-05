// Trägt die Shopware-Adressen der hochgeladenen Medien in den Block ein.
//
//   1. Dateien aus shopware/medien-upload/ in Shopware hochladen (Inhalte → Medien).
//   2. In shopware/medien-urls.json bei jedem Eintrag unter "neu" die Adresse eintragen.
//   3. node shopware/medien-einsetzen.mjs
//
// Videos: ersetzt die alten Adressen in src/produktion.html.
// Cover:  setzt je Kachel ein <img class="hpp-slide__cover"> vor das Video (oder aktualisiert es).
// Danach wird der Block neu gebaut. Einträge ohne "neu" bleiben unverändert;
// das Skript lässt sich beliebig oft ausführen.
//
// Zum Testen vor dem Hochladen:  node shopware/medien-einsetzen.mjs --lokal
// setzt die Cover aus medien-upload/cover/ mit lokaler Adresse ein (nur für die Vorschau,
// so nicht in den Shop einfügen).

import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = new URL('.', import.meta.url);
const listPath = new URL('medien-urls.json', here);
const htmlPath = new URL('src/produktion.html', here);
const oldHost = 'hamburgpapier-shop-produktion.de';
const local = process.argv.includes('--lokal');
const localBase = '/shopware/medien-upload/cover/';

const { videos = [], cover = [] } = JSON.parse(readFileSync(listPath, 'utf8'));
let html = readFileSync(htmlPath, 'utf8');

const problems = [];
let videosSet = 0;
let videosOpen = 0;
let coversSet = 0;
let coversOpen = 0;

// --- Videos -----------------------------------------------------------------
for (const video of videos) {
    const target = (video.neu || '').trim();
    if (!target) {
        if (html.includes(video.alt)) videosOpen += 1;
        continue;
    }
    if (!/^https:\/\/[^\s"<>]+\.mp4(\?[^\s"<>]*)?$/i.test(target)) {
        problems.push(`${video.datei}: "${target}" ist keine https-Adresse einer .mp4-Datei.`);
        continue;
    }
    if (html.includes(video.alt)) {
        html = html.split(video.alt).join(target);
        videosSet += 1;
    } else if (!html.includes(target)) {
        problems.push(`${video.datei}: alte Adresse steht nicht mehr im Block und die neue auch nicht.`);
    }
}

// Verkleinerte Videos (…-540p.mp4) sind keine großen Dateien mehr: Sie dürfen als Nachbar vorgeladen werden
html = html.replace(/(src="[^"]*-540p\.mp4[^"]*"[^>]*?) data-hpp-heavy="true"/g, '$1');

// --- Cover ------------------------------------------------------------------
const lines = html.split('\n');
cover.forEach((entry, index) => {
    const target = local ? localBase + entry.datei : (entry.neu || '').trim();
    const videoLine = lines.findIndex((line) => line.includes('class="hpp-slide__video"') && line.includes(entry.video_enthaelt));
    if (videoLine < 0) {
        problems.push(`${entry.datei}: kein Video mit "${entry.video_enthaelt}" im Block gefunden.`);
        return;
    }
    const hasCover = videoLine > 0 && lines[videoLine - 1].includes('class="hpp-slide__cover"');
    if (!target) {
        // Lokales Test-Cover wieder herausnehmen, solange keine Shop-Adresse eingetragen ist
        if (hasCover && lines[videoLine - 1].includes(localBase)) {
            lines.splice(videoLine - 1, 1);
            coversOpen += 1;
        } else if (!hasCover) {
            coversOpen += 1;
        }
        return;
    }
    if (!local && !/^https:\/\/[^\s"<>]+\.(webp|avif|jpe?g|png)(\?[^\s"<>]*)?$/i.test(target)) {
        problems.push(`${entry.datei}: "${target}" ist keine https-Adresse eines Bildes.`);
        return;
    }
    const indent = lines[videoLine].match(/^\s*/)[0];
    // Das erste Cover ist beim Laden zu sehen und bekommt Vorrang
    const priority = index === 0 ? ' fetchpriority="high"' : '';
    const tag = `${indent}<img class="hpp-slide__cover" src="${target}" alt="" width="960" height="540" decoding="async"${priority}>`;
    if (hasCover) {
        if (lines[videoLine - 1] !== tag) { lines[videoLine - 1] = tag; coversSet += 1; }
    } else {
        lines.splice(videoLine, 0, tag);
        coversSet += 1;
    }
});
html = lines.join('\n');

if (problems.length) {
    console.error('Abgebrochen, nichts geändert:\n - ' + problems.join('\n - '));
    process.exit(1);
}

writeFileSync(htmlPath, html, 'utf8');
execFileSync(process.execPath, [fileURLToPath(new URL('build.mjs', here))], { stdio: 'inherit' });

console.log(`Videos: ${videosSet} eingesetzt, ${videosOpen} offen. Cover: ${coversSet} eingesetzt oder aktualisiert, ${coversOpen} offen.`);
const left = (html.match(new RegExp(oldHost.replace(/\./g, '\\.') + '/Assents/', 'g')) || []).length;
if (left) console.log(`Achtung: ${left} Video-Adresse(n) zeigen noch auf die alte Seite und laden im Shop nicht.`);
if (html.includes(localBase)) {
    console.log('Achtung: Der Block enthält lokale Cover-Adressen (--lokal). So nur in der Vorschau verwenden, nicht in den Shop einfügen.');
} else if (!left && !videosOpen && !coversOpen) {
    console.log('Alle Medien zeigen auf den Shop. Der Block kann eingefügt werden.');
}
