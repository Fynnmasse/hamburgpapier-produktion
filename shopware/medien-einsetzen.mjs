// Trägt die Shopware-Adressen der hochgeladenen Videos in den Block ein.
//
//   1. Videos aus shopware/medien-upload/ in Shopware hochladen (Inhalte → Medien).
//   2. In shopware/medien-urls.json bei jedem Video unter "neu" die Adresse eintragen.
//   3. node shopware/medien-einsetzen.mjs
//
// Ersetzt die alten Adressen in src/produktion.html und baut den Block neu.
// Einträge ohne "neu" bleiben unverändert; das Skript lässt sich beliebig oft ausführen.

import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = new URL('.', import.meta.url);
const listPath = new URL('medien-urls.json', here);
const htmlPath = new URL('src/produktion.html', here);
const oldHost = 'hamburgpapier-shop-produktion.de';

const { videos } = JSON.parse(readFileSync(listPath, 'utf8'));
let html = readFileSync(htmlPath, 'utf8');

const problems = [];
let replaced = 0;
let open = 0;

for (const video of videos) {
    const target = (video.neu || '').trim();
    if (!target) {
        if (html.includes(video.alt)) open += 1;
        continue;
    }
    if (!/^https:\/\/[^\s"<>]+\.mp4(\?[^\s"<>]*)?$/i.test(target)) {
        problems.push(`${video.datei}: "${target}" ist keine https-Adresse einer .mp4-Datei.`);
        continue;
    }
    if (html.includes(video.alt)) {
        html = html.split(video.alt).join(target);
        replaced += 1;
    } else if (!html.includes(target)) {
        problems.push(`${video.datei}: alte Adresse steht nicht mehr im Block und die neue auch nicht.`);
    }
}

if (problems.length) {
    console.error('Abgebrochen, nichts geändert:\n - ' + problems.join('\n - '));
    process.exit(1);
}

writeFileSync(htmlPath, html, 'utf8');
execFileSync(process.execPath, [fileURLToPath(new URL('build.mjs', here))], { stdio: 'inherit' });

const left = (html.match(new RegExp(oldHost.replace(/\./g, '\\.') + '/Assents/', 'g')) || []).length;
console.log(`${replaced} Adresse(n) eingesetzt, ${open} noch offen.`);
if (left) {
    console.log(`Im Block stehen noch ${left} Video-Adresse(n) der alten Seite – diese Videos laden im Shop nicht.`);
} else {
    console.log('Alle Videos zeigen jetzt auf den Shop. Der Block kann eingefügt werden.');
}
