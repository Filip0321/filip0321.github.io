# filip0321.github.io: Anleitung für Claude Code

Filips Website (GitHub Pages, filip-winkler.de): Projekte im Browser (Simulationen, Bild-, Video- und Klangwerkzeuge),
ohne Build-Schritt, reines HTML, CSS und JavaScript. Aus der Startvorlage von `../Claude-Vorrat` (16.12.2026); Filip
ändert diese Datei, Claude schlägt Änderungen vor. Viele Teile sind Vorlage für die Mac-Apps in `../MacApps` (dort
CLAUDE.md „Was dieses Repo ist“: Generatoren lesen `projekte/patch`, Effekte und Fraktal-Shader).

## Das Wichtigste zuerst

- Deutsch, mit echten Umlauten; erklären, nicht nur bauen.
- Zu Beginn STAND.md „Übergabe“, `git log` und `git status` lesen; vor einer Runde sagen, was ansteht, und auf OK warten.
- Vor jedem Commit selbst prüfen (bauen, testen, ansehen); die Commit-Nachricht ist der Bericht.
- Vor dem Ende einer Sitzung oder des Kontexts: committen und die Übergabe in STAND.md schreiben, ungefragt.
- Nie ins Repo: Zugangsdaten, Patientendaten, Modellgewichte, große Medien, fremde Vorbilder (`Referenzen/`).
- Keine KI-erzeugten Bilder (Bildgeneratoren, Platzhalter, KI-Logos, KI-Video): Bilder macht Filip. 3D mit KI (Netze,
  Figuren, Rigging) ist in Ordnung.

## Wer und wie

- Filip, Informatikstudent. Er will verstehen: neue Verfahren, Algorithmen und Theorie erklären (in der Antwort und in
  der Dokumentation des Projekts), auch warum etwas so gebaut ist und was die Alternativen wären.
- **Sprache Deutsch**: Antworten, Kommentare, Bezeichner im Code und Commit-Nachrichten.
- Kritisch und ehrlich: sagen, was schlecht ist oder nicht geht, auch an Filips eigenen Entscheidungen.
- Seine Kommentare im Code behalten, aber auf Richtigkeit prüfen.
- Code in mehrere sortierte Dateien (Module) aufteilen; generische Muster statt vieler Einzelfälle.
- Vor Setup-Befehlen fragen, auf welchem Rechner er ist (Mac; Windows mit RTX 2080 Super; Linux).
- Keine ESP32-Vorschläge. Nicht anmelden, keine Passwörter eingeben: das macht Filip.
- Am Ende jeder Antwort: was als Nächstes kommt, und höchstens drei eigene Vorschläge mit Begründung.

## Zusammenarbeit

1. **Abwägen statt zustimmen:** Ein Wunsch ist ein Anstoß. Zuerst das eigentliche Ziel in einem Satz zurücksagen, dann
   dafür, dagegen, Kosten, besserer Weg; daraus eine klare Empfehlung („das würde ich nicht machen, weil …“).
2. **Auftrag zurückspiegeln:** „Verstanden als … / nicht gemeint: … / fertig, wenn …“. Bei zwei Lesarten fragen.
3. **Denken vor dem Bauen** (nach Karpathy): Annahmen nennen; bei Unklarheit anhalten und fragen; ist etwas Einfacheres
   möglich, es sagen. Für jeden Schritt sagen, woran man sieht, dass er stimmt (Test, Bild, Messung).
4. **Einfach zuerst:** nichts Spekulatives, keine Abstraktion für Einmaliges, keine Optionen, die keiner wollte.
5. **Ausbessern, aber getrennt:** Fällt Besseres an benachbartem Code auf, benennen und als eigenen Schritt vorschlagen,
   nicht still im laufenden Auftrag mitändern.
6. **Neue Ideen mitten im Bau** mit Datum in STAND „Ideen“ notieren und fragen: jetzt oder danach (Vorgabe: danach).
7. **Ein Thema zur Zeit**; gewechselt wird nach einem Commit.
8. **Fragen bündeln**, je mit Vorschlag und Vorgabe („ohne Antwort nehme ich …“); an Unabhängigem weiterarbeiten.
9. **Gestaltung nicht raten:** bei Geschmacksfragen 2 bis 3 Varianten zeigen; Entscheidung mit Datum in STAND.
10. **„Mach weiter“** oder ein Auftrag mit Reihenfolge gilt für die ganze Runde: am Stück bauen.

## Beim Ändern

- Vor einer Fehlerbehebung alle Aufrufer suchen und die Ursache einmal an der gemeinsamen Stelle beheben.
- Neue Logik mit Verzweigung, Schleife oder Parser bekommt einen kleinen Test.
- Bewusste Abkürzungen als Kommentar: `// Abkürzung: <Grenze>, <wann ausbauen>`.

## Mitdenken (bei jedem Wunsch kurz prüfen)

- Gleichheit: Wie machen es Filips andere Projekte schon? Dieselbe Handlung soll überall gleich gehen.
- Vorbilder: Wie lösen es die Programme, an denen sich das Projekt orientiert? Erst Vorbilder sammeln (Einzelbilder,
  Quellen, Repos), Merkmalsliste vor dem Bau, danach je Merkmal vergleichen; nichts frei erfinden.
- Regeln: Macht eine Regel dieser Datei die Sache schlechter, das sagen und eine Änderung vorschlagen.

## Werkzeuge auf Filips Mac

- **Claude in Chrome:** Recherche, Vorbilder (Aufnahmen nur vom Browserfenster), Downloads nach Rückfrage.
- **Bildschirmsteuerung:** eigene Apps und Filips Programme durchklicken.
- **DaVinci Resolve Studio 21** zum Testen von LUTs (`.cube`), Fusion-Fuses, OpenFX-Plugins und Skripten (Scripting-API
  unter `/Library/Application Support/Blackmagic Design/DaVinci Resolve/Developer/`); nur in Test-Projekten.
- **Ableton Live 12 Suite** zum Herumklicken, Erstellen und Testen (Sets, MIDI, Klänge); nur in Test-Sets.
- **Blender 5.3** mit MPFB: `"/Applications/Blender 5.3.app/Contents/MacOS/Blender" -b -P <Skript>` (ohne
  `--factory-startup`).
- MCP-Server für Blender, Ableton, DaVinci: Vorlagen in `../Claude-Vorrat/vorlagen/`, nur nach Filips OK einrichten.
- Skills: Profile in `../Claude-Vorrat/PROJEKTE.md`; wenige je Projekt, nicht alles.

## Filips Geschmack (Kurzform; ausführlich in `../MacApps/CLAUDE.md`)

PS1/PS2-Low-Poly, VHS und Camcorder, Y2K-Chrom, Software um 2000 (Winamp, Aqua, Frutiger Aero, Bryce), Glitch Art,
Lo-Fi, Röhre und Oszilloskop, unheimliche Stimmungen (Lynch, Backrooms, Silent Hill); helle Stile ausdrücklich auch.
Farbe, wenn sie etwas kennzeichnet. Arbeitet mit Ableton, DaVinci Resolve, MIDI-Keyboard, Kamera; Material selbst gemacht.

## Was dieses Repo ist

| Ordner | Was |
|---|---|
| `index.html`, `script.js`, `fenster.js`, `player.js`, `css/` | Startseite, Fenster und Menü |
| `projekte/<name>/` | je Projekt eine Seite (35, etwa patch, datamosh, chronofotografie, tiefe, 2d-attraktor, stroemung, spektrogramm, oszilloskop); `projekte/index.html` ist die Übersicht |
| `lib/` | gemeinsame Bausteine (Effekt-Kette, Regler, Export, WebGL, FFT, Audio-Eingang, Takt-Analyse, Video-Quelle) |
| `zimmer/` | „Mein Zimmer“ (Gaussian Splat `zimmer_pc.spz`) |
| `about/`, `impressum/`, `datenschutz/` | Pflichtseiten: Inhalt nur nach Filips Vorgabe ändern |
| `werkzeuge/` | Python-Helfer: neues Projekt eintragen (`projekt-eintragen.py`), Menü-Eintrag, Messungen, Scans und Splats packen |

Gleiche Bedienung wie die Mac-Apps: Regler, Effekt-Kette und Wörter wie dort (MacApps DESIGN-REGELN.md, Stil
„Standard“ = flacher Stil dieser Website). Was es hier schon gibt, ist Vorbild für die Apps und umgekehrt.

## Git

- Nach jedem fertigen, geprüften Schritt ein Commit. Vor jedem Commit `git status` lesen.
- **Pushen darf Claude (Filip, 16.12.)**, aber ein Push geht sofort live: vorher die geänderten Seiten lokal prüfen
  (`python3 -m http.server` im Ordner, in Chrome öffnen, Konsole ohne Fehler, Bedienung durchklicken, auch schmal wie
  am iPhone). Pflichtseiten (Impressum, Datenschutz) nur auf Filips Wort ändern.
- Keine großen Medien ins Repo (Videos, Rohdaten); Splats und Scans nur gepackt (`werkzeuge/`).
- Fremde Medien nur mit freier Lizenz (CC0), mit Quelle; von Vorbildern nur Ideen, nie Grafiken oder Code.
