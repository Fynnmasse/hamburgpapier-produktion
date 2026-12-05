# Produktionsseite als Erlebniswelt-Block

Die Produktionsseite als ein Block für das ThemeWare®-Element
**„Individueller Code (HTML/CSS/JS)"**.

| Datei | Zweck |
| --- | --- |
| `produktion-erlebniswelt.html` | **Der fertige Block.** Komplett kopieren und in Shopware einfügen. |
| `src/produktion.css` / `.html` / `.js` | Quellen. Hier ändern, dann `node shopware/build.mjs` ausführen. |
| `vorschau.html`, `vorschau-server.mjs` | Lokale Vorschau im nachgebauten Shop-Rahmen. |

## Einbau in Shopware

1. **Erlebniswelt** anlegen (Landingpage oder Shopseite) mit einer Sektion, Größenmodus **„Volle Breite"**.
2. Einen Block mit dem Element **„Individueller Code (HTML/CSS/JS)"** einfügen und in den
   Block-Einstellungen **alle Abstände auf 0** setzen.
3. Im Element den Tab **HTML** öffnen und den **gesamten Inhalt** von
   `produktion-erlebniswelt.html` einfügen. Die Tabs CSS und JavaScript bleiben leer,
   „Twig-Variablen erlauben" bleibt aus.
4. Layout der Landingpage bzw. Kategorie zuweisen und dort die SEO-Angaben eintragen:
   - Titel: `Herstellung von Toilettenpapier & Papierhandtüchern | Hamburgpapier`
   - Beschreibung: `Wie wird Toilettenpapier hergestellt? Zehn Produktionsschritte im Video. Hygienepapier im Großhandel: Lieferung in 1–5 Werktagen, auf Rechnung, per Paket oder Palette.`
5. Speichern, Shop-Cache leeren, Seite am Desktop und am Handy ansehen.

## Aufbau und Gestaltung

Die Seite folgt einem ruhigen Unternehmensauftritt (Vorbild: Nachhaltigkeitsseite von Tork) –
viel Weißraum, getönte Felder, Karten. Die **Farben sind die der Shop-Startseite**: Marine `#0f3d56`,
Petrol `#0e7c96`, Ink `#16232f`, Fließtext `#3b4b57`, als getönte Fläche das helle Blau `#eef4f7`,
Linien `#e3e7ea`. Alle Werte stehen als `--hpp-…`-Variablen oben in `src/produktion.css`.

1. **Einblicke aus der Produktion** – erster Abschnitt der Seite mit der Hauptüberschrift (H1), darunter ein Coverflow-Karussell mit den zehn Produktionsschritten und zwei weiteren Einblicken (Förderband, Stapelroboter – die Videos aus dem früheren Hero): der aktive Schritt steht flach in der Mitte und spielt sein Video, die Nachbarn sind um 40° nach hinten gekippt. Es läuft endlos im Kreis. Gewechselt wird durch Ziehen oder Wischen, Klick auf eine Nachbar-Kachel, die Punkte, die Pfeile (ab 640 px) oder die Pfeiltasten. Darunter Pause-Taste und der Text zum aktiven Schritt. Reines HTML, CSS und JavaScript, ohne Bibliothek. **Einstieg beim Laden:** Zuerst liegt nur die mittlere Kachel klein in der Bühnenmitte, darunter zählt eine Ladeanzeige (Linie und Prozentzahl) hoch, bis das erste Video ein Bild liefert (mindestens 0,9 s, höchstens 2,6 s). Dann wächst die Kachel auf volle Größe, die Nachbarn fächern sich auf, Steuerung und Text steigen ein. Bei „Bewegung reduzieren" entfällt der Einstieg.
2. **Häufige Fragen** – Überschrift links (läuft am Desktop mit), Akkordeon rechts. Fragen in Ich-Form, Antworten in Wir-Form wie im restlichen Shop; die Themen stammen aus den Suchanfragen der Search Console.

Entfernt sind die früheren Abschnitte „Produktion gesehen? Gleich im Shop bestellen!" (Kategorie-Karten) und „Großhandel für Ihren Betrieb" (drei Vorteils-Karten und das Feld „Wir bieten").

## Technik

- **Entfallen**, weil der Shop es mitbringt: eigener Header mit Menü, Ladebildschirm, Footer,
  Cookiebot, Google Analytics, Smartlook, Meta-Angaben im `<head>`.
- **Schriften** kommen vom Theme (Comfortaa für Überschriften, Open Sans für Text).
  Bekommt das Theme andere Schriften: in `src/produktion.css` bei `--hpp-font-heading` / `--hpp-font-body` anpassen.
- **Keine externe Bibliothek**, keine Schrift- oder Skript-Aufrufe zu Drittanbietern.
- Alles liegt unter der Klasse `.hpp`, alle Maße in px – das Theme verändert den Block nicht und umgekehrt.
- Die Höhe eines mitlaufenden Shop-Headers wird automatisch erkannt.
- **Videos:** Es lädt immer nur ein Video zur Zeit (aktiver Schritt, dann der nächste, dann der vorherige).
  Gezeichnet wird nur das Video des aktiven Schritts; es startet erst, wenn die Kachel angekommen ist.
  Alle anderen Kacheln zeigen ihr Cover-Bild, Kacheln außerhalb des sichtbaren Bereichs werden nicht
  gezeichnet – so bewegen sich beim Blättern nur Bilder.
- **Barrierefreiheit:** Alle Videos lassen sich anhalten. Hat ein Besucher „Bewegung reduzieren" eingestellt,
  starten sie erst auf Knopfdruck. Im Karussell liegt nur der aktive Schritt in der Tab-Reihenfolge;
  Blättern wird für Screenreader angesagt.
- Strukturierte Daten: FAQ und Herstellungsschritte sind enthalten. Website/Organisation liefert der Shop selbst.
- Der Build verdichtet CSS und Skript (Kommentare und Einrückung entfallen); das HTML bleibt lesbar,
  damit sich Texte auch direkt im Shop ändern lassen.

## Medien

Alle zwölf Videos liegen in den Shop-Medien (`https://www.hamburgpapier-shop.de/media/…`) und werden von
dort geladen. Elf davon wurden am 05.12.2026 aus dem Ordner `medien-upload/` hochgeladen
(`hamburgpapier-produktion-01-aufbereitung.mp4` bis `…-11-foerderband.mp4`); ihre Adressen stehen in
`medien-urls.json`. Die alte Adresse `hamburgpapier-shop-produktion.de` wird nicht mehr gebraucht.

**Ein Video austauschen:** neue Datei in Shopware hochladen, ihre Adresse in `src/produktion.html` beim
passenden `<video src="…">` eintragen, `node shopware/build.mjs` ausführen und den Block im Shop neu einfügen.
Wird ein Video in der Medienverwaltung ersetzt oder umbenannt, ändert sich seine Adresse.

### Cover-Bilder (schnelleres Laden)

Ohne Cover zeigt jede Kachel das erste Bild ihres Videos. Dafür muss der Browser bis zu sieben Videos
gleichzeitig anfragen, der Shop lässt aber nur sechs Verbindungen zu – die Kacheln füllen sich langsam.
Mit Cover-Bild steht jede Kachel sofort, und geladen wird nur noch das Video des aktiven Schritts
(die beiden direkten Nachbarn erst, wenn es abspielbar ist).

Die zwölf Cover (WebP, 960 × 540, zusammen 479 KB, erzeugt aus dem jeweils ersten Videobild) liegen seit dem
05.12.2026 in den Shop-Medien (`hamburgpapier-produktion-01-aufbereitung-cover.webp` bis
`…-12-stapelroboter-cover.webp`). Ihre Adressen stehen in `medien-urls.json` im Abschnitt `"cover"` und im
Block als `<img class="hpp-slide__cover">` vor jedem Video.

**Ein Cover austauschen:** neues Bild im Seitenverhältnis 16:9 in Shopware hochladen, seine Adresse in
`medien-urls.json` unter `"neu"` eintragen, `node shopware/medien-einsetzen.mjs` ausführen und den Block im
Shop neu einfügen. Eine Kachel ohne Cover zeigt wie früher das erste Bild ihres Videos.

### Verkleinerte Videos

Die Originale haben 2 bis 7 Mbit/s (das Förderband-Video 21 Mbit/s) und zusammen 60 MB – auf einer
langsamen Leitung kommen sie langsamer an, als sie abspielen. `node shopware/videos-verkleinern.mjs`
(braucht ffmpeg) schreibt verkleinerte Fassungen nach `medien-upload/videos-klein/`: 960 × 540, H.264,
ohne Ton, zusammen 7,8 MB (13 % der Originale). Die Kacheln sind höchstens 480 × 360 px groß.

So kommen sie in den Block:

1. Die zwölf Dateien aus `medien-upload/videos-klein/` (`…-540p.mp4`) in Shopware hochladen.
2. Ihre Adressen in `medien-urls.json` im Abschnitt `"videos"` unter `"neu"` eintragen.
3. `node shopware/medien-einsetzen.mjs` ausführen und den Block im Shop neu einfügen.

Die großen Fassungen können danach aus den Shop-Medien gelöscht werden.

Das Karussell lädt immer nur ein Video zur Zeit: zuerst das aktive, dann den nächsten, dann den
vorherigen Schritt. Im Datensparmodus bleibt es beim aktiven Video.

`medien-einsetzen.mjs` trägt die Adressen aus `medien-urls.json` in den Block ein. Der Ordner
`medien-upload/` enthält nur Kopien (Originale liegen in `Assents/`, das Stapelroboter-Video stammt aus
den Shop-Medien) und wird nicht ins Repository aufgenommen.

## Lokale Vorschau

```bash
node shopware/vorschau-server.mjs
```

Dann <http://localhost:8765/shopware/vorschau.html> öffnen.
Die Vorschau lädt das echte Theme-CSS des Shops; dessen Adresse steht in `vorschau.html` und ändert sich,
wenn das Theme im Shop neu kompiliert wird.
