# Produktionsseite als Erlebniswelt-Block

Die Produktionsseite als ein Block für das ThemeWare®-Element
**„Individueller Code (HTML/CSS/JS)"**.

| Datei | Zweck |
| --- | --- |
| `produktion-erlebniswelt.html` | **Der fertige Block.** Komplett kopieren und in Shopware einfügen. |
| `src/produktion.css` / `.html` / `.js` | Quellen. Hier ändern, dann `node shopware/build.mjs` ausführen. |
| `vorschau.html`, `vorschau-server.mjs` | Lokale Vorschau im nachgebauten Shop-Rahmen. |

## Einbau in Shopware

**Vorher die Videos hochladen und ihre Adressen eintragen – siehe „Medien" weiter unten.**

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
- **Schritt-Videos** laden erst, wenn das Karussell in die Nähe des Bildschirms kommt.
- **Barrierefreiheit:** Alle Videos lassen sich anhalten. Hat ein Besucher „Bewegung reduzieren" eingestellt,
  starten sie erst auf Knopfdruck. Im Karussell liegt nur der aktive Schritt in der Tab-Reihenfolge;
  Blättern wird für Screenreader angesagt.
- Strukturierte Daten: FAQ und Herstellungsschritte sind enthalten. Website/Organisation liefert der Shop selbst.
- Der Build verdichtet CSS und Skript (Kommentare und Einrückung entfallen); das HTML bleibt lesbar,
  damit sich Texte auch direkt im Shop ändern lassen.

## Medien

Der Block zeigt zwölf Videos. Eines (Stapelroboter) liegt schon in den Shop-Medien. Die anderen elf
zeigen noch auf die alte, abgeschaltete Adresse `hamburgpapier-shop-produktion.de` und **laden im Shop
erst, wenn sie in Shopware hochgeladen und ihre neuen Adressen eingetragen sind**.

Der Ordner `medien-upload/` enthält diese elf Videos fertig benannt (zusammen 48 MB):

| Datei | Kachel |
| --- | --- |
| `hamburgpapier-produktion-01-aufbereitung.mp4` | Schritt 1 · Aufbereitung |
| `hamburgpapier-produktion-02-papiermuehle.mp4` | Schritt 2 · Papiermühle |
| `hamburgpapier-produktion-03-trocknung.mp4` | Schritt 3 · Trocknung |
| `hamburgpapier-produktion-04-geschwindigkeit.mp4` | Schritt 4 · Geschwindigkeit |
| `hamburgpapier-produktion-05-qualitaetskontrolle.mp4` | Schritt 5 · Qualitätskontrolle |
| `hamburgpapier-produktion-06-mutterrollen.mp4` | Schritt 6 · Mutterrollen |
| `hamburgpapier-produktion-07-wickeln-schneiden.mp4` | Schritt 7 · Wickeln & Schneiden |
| `hamburgpapier-produktion-08-weiterverarbeitung.mp4` | Schritt 8 · Weiterverarbeitung |
| `hamburgpapier-produktion-09-umverpackung.mp4` | Schritt 9 · Umverpackung |
| `hamburgpapier-produktion-10-palettierung.mp4` | Schritt 10 · Palettierung |
| `hamburgpapier-produktion-11-foerderband.mp4` | Einblick · Auf dem Förderband |

So kommen sie in den Shop:

1. In Shopware unter **Inhalte → Medien** einen Ordner anlegen (z. B. „Produktion") und alle elf Dateien
   aus `medien-upload/` hineinziehen.
2. Für jedes Video die Adresse kopieren (Video anklicken → rechts „URL kopieren") und in
   `medien-urls.json` beim passenden Eintrag unter `"neu"` einfügen.
3. `node shopware/medien-einsetzen.mjs` ausführen. Das Skript trägt die Adressen in `src/produktion.html`
   ein, baut den Block neu und meldet, ob noch Videos auf die alte Adresse zeigen.
4. Erst danach `produktion-erlebniswelt.html` in den Shop einfügen (siehe „Einbau in Shopware").

Der Ordner `medien-upload/` enthält nur Kopien (Originale liegen in `Assents/`) und wird nicht ins
Repository aufgenommen.

## Lokale Vorschau

```bash
node shopware/vorschau-server.mjs
```

Dann <http://localhost:8765/shopware/vorschau.html> öffnen.
Die Vorschau lädt das echte Theme-CSS des Shops; dessen Adresse steht in `vorschau.html` und ändert sich,
wenn das Theme im Shop neu kompiliert wird.
