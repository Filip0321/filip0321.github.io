// Runde 37: Vorlagen für Glitch, Unheimliches und Klänge, die sich nie wiederholen. Jede zeigt, wie man die neuen
// Module steckt; die Notiz daneben erklärt, was passiert. Zum Weiterbauen gedacht, nicht als fertige Stücke.

import { ausKlaengen } from "./vorlagen-natur.js";

const notiz = (text, x = 40, y = 40) => ({ id: "no", typ: "notiz", x, y, werte: { text } });
const aus = (x, y, laut = 0.5) => ({ id: "aus", typ: "ausgang", x, y, werte: { laut } });

export const UNHEIMLICH_VORLAGEN = {
  glitchBeat: ausKlaengen("Glitch-Beat: drei Trommeln durch die Glitch-Kette, ein eigener Euklid sagt, wann gestottert wird", [
    ["k", "trommel", 860, 40, "Kick 909"], ["s", "trommel", 1260, 40, "Snare"], ["h", "trommel", 860, 420, "Hi-Hat zu"],
    ["g", "glitchKette", 1700, 420, "Kaputt"],
  ], [
    notiz("Glitch-Beat\n\nDie Trommeln laufen sauber in den Mischer. Danach die Glitch-Kette (± klappt auf): Stotterer, CD-Springer, Codec.\n\nDer Stotterer hört auf einen eigenen Euklid (5 in 16): bei jedem seiner Schläge greift er die letzte Sechzehntel und wiederholt sie, mit „Chance“ nicht jedes Mal. Preset der Kette wechseln: leicht, kaputt, zerstört."),
    { id: "e1", typ: "euklid", x: 460, y: 40, werte: { n: 16, k: 4, tempo: 128, teilung: "16" } },
    { id: "e2", typ: "euklid", x: 460, y: 320, werte: { n: 16, k: 2, tempo: 128, teilung: "16", drehen: 4 } },
    { id: "e3", typ: "euklid", x: 460, y: 600, werte: { n: 16, k: 11, tempo: 128, teilung: "16" } },
    { id: "e5", typ: "euklid", x: 460, y: 880, werte: { n: 16, k: 5, tempo: 128, teilung: "16", drehen: 3 } },
    { id: "mi", typ: "mischer", x: 1700, y: 40, werte: { k1: 1, k2: 0.8, k3: 0.5 } },
    { id: "li", typ: "limiter", x: 2140, y: 40, werte: { gain: 4, decke: -1 } },
    aus(2140, 460),
  ], [["e1", "Takt", "k.sv", "Takt"], ["e2", "Takt", "s.sv", "Takt"], ["e3", "Takt", "h.sv", "Takt"],
    ["k.end", "aus", "mi", "1"], ["s.end", "aus", "mi", "2"], ["h.end", "aus", "mi", "3"],
    ["mi", "aus", "g.st", "ein"], ["e5", "Takt", "g.st", "Takt"], ["g.end", "aus", "li", "ein"], ["li", "aus", "aus", "ein"]], 128),

  kaputteCd: ausKlaengen("Kaputte CD: eine Melodie auf dem Vibraphon, die CD springt, der Codec frisst die Höhen", [["sl", "schlegel", 860, 40, "Vibraphon"]], [
    notiz("Kaputte CD\n\nCD-Springer: von selbst (Knopf „je Sekunde“) hängt ein Stück, setzt aus oder summt. Codec: Bitrate herunter, und das Spektrum wird löchrig.\n\nDreh den CD-Springer auf 0 je Sekunde und steck stattdessen einen Zufallsgeber an „Fehler“: dann springt sie, wann du willst."),
    { id: "ab", typ: "abc", x: 460, y: 40, werte: { abc: "L:1/8\nK:Am\n|: A2 c2 e2 a2 | g2 e2 c2 d2 | e2 d2 c2 B2 | A6 z2 :|" } },
    { id: "cd", typ: "cdspringer", x: 1260, y: 40, werte: { dichte: 0.6, groesse: 0.09, wdh: 8, aussetzer: 0.25 } },
    { id: "co", typ: "codec", x: 1260, y: 460, werte: { bitrate: 0.25, flackern: 0.25, stufen: 3, mix: 1 } },
    { id: "ha", typ: "hall", x: 1660, y: 40, werte: { zeit: 2, mix: 0.25 } },
    aus(1660, 460),
  ], [["ab", "Noten", "sl.nd", "Noten"], ["sl.end", "aus", "cd", "ein"], ["cd", "aus", "co", "ein"], ["co", "aus", "ha", "ein"], ["ha", "aus", "aus", "ein"]], 92),

  kurzwelle: ausKlaengen("Kurzwelle: ein Zahlensender. Eine Stimme liest Ziffern, verstimmt wie Einseitenband, im Rauschen", [], [
    notiz("Kurzwelle (Zahlensender)\n\nIm Kalten Krieg lasen Stimmen auf Kurzwelle endlose Zahlenreihen vor (verschlüsselte Botschaften). Hier: der Zufallsgeber lässt die Stimme etwa alle 12 s sprechen, die Ziffern stehen im Textfeld.\n\nDer Frequenzschieber um 4 Hz macht daraus ein falsch eingestelltes Einseitenband-Signal: so klingt Funk, wenn der Empfänger nicht genau sitzt. Dahinter ein Bandpass (das schmale Radio), Rauschen mit wanderndem Filter (Fading) und ein Band (Gleichlauf, Rauschen)."),
    { id: "zg", typ: "zufallsgeber", x: 460, y: 40, werte: { rate: 5, regel: 0.8, dauer: 0.5 } },
    { id: "st", typ: "stimme", x: 460, y: 320, werte: { art: "formanten", melodie: "fallend", bits: 7, tempo: 0.09, frequenz: 120, laut: 0.9, text: "sieben drei eins. null null vier. sechs zwei acht. sieben drei eins." } },
    { id: "fs", typ: "freqschieber", x: 860, y: 320, werte: { verschiebung: 4, rueck: 0, mix: 1 } },
    { id: "bp", typ: "filter", x: 1260, y: 320, werte: { typ: "bandpass", grenze: 1400, resonanz: 1.5, mod: 0 } },
    { id: "ra", typ: "rauschen", x: 860, y: 720, werte: { farbe: "rosa", pegel: 0.25 } },
    { id: "lf", typ: "lfo", x: 860, y: 1000, werte: { form: "glatt", tempo: 0.15, tiefe: 0.6 } },
    { id: "rf", typ: "filter", x: 1260, y: 720, werte: { typ: "bandpass", grenze: 1800, resonanz: 0.8, mod: 2 } },
    { id: "mi", typ: "mischer", x: 1660, y: 320, werte: { k1: 1.5, k2: 0.35 } },
    { id: "ba", typ: "band", x: 1660, y: 720, werte: { wow: 0.6, flutter: 0.4, rauschen: 0.01, alter: 5000 } },
    aus(2060, 320, 0.8),
  ], [["zg", "Takt", "st", "Takt"], ["st", "aus", "fs", "ein"], ["fs", "aus", "bp", "ein"], ["bp", "aus", "mi", "1"],
    ["ra", "aus", "rf", "ein"], ["lf", "aus", "rf", "Grenze"], ["rf", "aus", "mi", "2"], ["mi", "aus", "ba", "ein"], ["ba", "aus", "aus", "ein"]]),

  spukhaus: ausKlaengen("Spukhaus: Waterphone und Orgel der Tiefe aus Phasenschleifen, darüber ein fallender Shepard-Ton und eine Körnerwolke", [
    ["mt", "metallGestrichen", 860, 40, "Waterphone"], ["ut", "untertonStimme", 860, 500, "Orgel der Tiefe"],
  ], [
    notiz("Spukhaus\n\nZwei Phasenschleifen mit verschiedenen Längen spielen das Waterphone und die Unterton-Orgel: die Töne treffen sich fast nie zweimal gleich.\n\nDer Shepard-Ton fällt sehr langsam und endlos (Tempo −0,3 Halbtöne je Sekunde): man merkt es kaum, aber es zieht nach unten. Die Körnerwolke frisst das Waterphone und wirft Stücke rückwärts und verstimmt zurück. Alles in einen Endloshall mit 30 s Nachhall."),
    { id: "p1", typ: "phasenschleifen", x: 460, y: 40, werte: { basis: 9, streuung: 0.8, stimmen: 5, dauer: 4, anschlag: 0.6, oktave: 0, grundton: "1", akkord: "cluster" } },
    { id: "p2", typ: "phasenschleifen", x: 460, y: 500, werte: { basis: 23, streuung: 0.5, stimmen: 3, dauer: 9, anschlag: 0.5, oktave: -2, grundton: "1", akkord: "quarten" } },
    { id: "sh", typ: "shepard", x: 1300, y: 900, werte: { tempo: -0.3, mitte: 250, breite: 1.4, pegel: 0.12 } },
    { id: "kw", typ: "koernerwolke", x: 1300, y: 40, werte: { dichte: 12, groesse: 0.3, streuung: 6, tonhoehe: -5, tonstreuung: 300, rueckwaerts: 0.5, pegel: 0.6 } },
    { id: "mi", typ: "mischer", x: 1700, y: 40, werte: { k1: 0.8, k2: 0.7, k3: 0.5, k4: 0.6 } },
    { id: "eh", typ: "endloshall", x: 1700, y: 500, werte: { nachhall: 30, groesse: 2.5, daempfung: 0.4, modulation: 0.5, mix: 0.5 } },
    aus(2100, 40),
  ], [["p1", "Noten", "mt.nz", "Noten"], ["p2", "Noten", "ut.nz", "Noten"], ["mt.end", "aus", "mi", "1"], ["ut.end", "aus", "mi", "2"],
    ["sh", "aus", "mi", "3"], ["mt.end", "aus", "kw", "ein"], ["kw", "aus", "mi", "4"], ["mi", "aus", "eh", "ein"], ["eh", "aus", "aus", "ein"]]),

  glaskathedrale: ausKlaengen("Glaskathedrale: Phasenschleifen nach Eno auf dem Vibraphon, ein riesiger Endloshall, ganz leise steigt ein Shepard-Ton", [["sl", "schlegel", 860, 40, "Vibraphon"]], [
    notiz("Glaskathedrale\n\nAcht Schleifen, jede mit einem Ton eines Dur-Sept-Akkords und einer krummen Länge (Brian Eno, „Music for Airports“). Der Ring im Fenster zeigt, wo jede gerade steht.\n\nDer Endloshall ist riesig (Größe 3, 40 s): jeder Ton bleibt lange im Raum und mischt sich mit den nächsten. Darüber, kaum hörbar, steigt endlos ein Shepard-Ton."),
    { id: "ps", typ: "phasenschleifen", x: 460, y: 40, werte: { basis: 7, streuung: 0.7, stimmen: 8, dauer: 2, anschlag: 0.8, oktave: 1, grundton: "3", akkord: "dur7" } },
    { id: "sh", typ: "shepard", x: 860, y: 520, werte: { tempo: 0.15, mitte: 900, breite: 1.2, pegel: 0.05 } },
    { id: "mi", typ: "mischer", x: 1260, y: 40, werte: { k1: 1.5, k2: 1.2 } },
    { id: "eh", typ: "endloshall", x: 1260, y: 460, werte: { nachhall: 40, groesse: 3, daempfung: 0.5, modulation: 0.4, mix: 0.6 } },
    aus(1660, 40, 0.8),
  ], [["ps", "Noten", "sl.nd", "Noten"], ["sl.end", "aus", "mi", "1"], ["sh", "aus", "mi", "2"], ["mi", "aus", "eh", "ein"], ["eh", "aus", "aus", "ein"]]),

  maschinenatem: ausKlaengen("Maschinenatem: atmendes Rauschen, ein tiefer Unterton-Motor, Metall, das ab und zu klirrt, und ein Band, das manchmal stirbt", [], [
    notiz("Maschinenatem\n\nBraunes Rauschen durch einen Tiefpass, ein langsamer LFO öffnet ihn und macht es lauter: Atem. Darunter der Unterton bei 55 Hz mit den Teilern 2, 3, 4, 6 (Motor). Ein seltener Zufallsgeber schlägt einen Metallstab an.\n\nAm Ende ein Bandstopp: ein zweiter Zufallsgeber (etwa zweimal je Minute) bremst die ganze Maschine bis zum Stillstand, dann läuft sie wieder an."),
    { id: "ra", typ: "rauschen", x: 460, y: 40, werte: { farbe: "braun", pegel: 0.8 } },
    { id: "lp", typ: "filter", x: 860, y: 40, werte: { typ: "lowpass", grenze: 300, resonanz: 1, mod: 2 } },
    { id: "lf", typ: "lfo", x: 460, y: 320, werte: { form: "sine", tempo: 0.12, tiefe: 0.8 } },
    { id: "va", typ: "verstaerker", x: 1260, y: 40, werte: { pegel: 0.4 } },
    { id: "ut", typ: "unterton", x: 460, y: 640, werte: { frequenz: 55, n1: 2, n2: 3, n3: 4, n4: 6, p0: 0.4, p1: 0.4, p2: 0.3, p3: 0.25, p4: 0.2, puls: 0.3 } },
    { id: "ul", typ: "filter", x: 860, y: 640, werte: { typ: "lowpass", grenze: 400, resonanz: 2, mod: 0 } },
    { id: "z1", typ: "zufallsgeber", x: 460, y: 1060, werte: { rate: 6, regel: 0, dauer: 0.1 } },
    { id: "mt", typ: "metall", x: 860, y: 1060, werte: { frequenz: 180, druck: 0, abklingen: 4, rauheit: 0.5, pegel: 0.4, material: "platte" } },
    { id: "mi", typ: "mischer", x: 1660, y: 40, werte: { k1: 0.8, k2: 0.6, k3: 0.4 } },
    { id: "z2", typ: "zufallsgeber", x: 1660, y: 640, werte: { rate: 2, regel: 0, dauer: 0.1 } },
    { id: "bs", typ: "bandstopp", x: 2060, y: 40, werte: { bremsen: 2.5, halten: 1.5, anlauf: 1.2 } },
    { id: "eh", typ: "endloshall", x: 2060, y: 500, werte: { nachhall: 5, groesse: 1.2, mix: 0.3 } },
    aus(2460, 40),
  ], [["ra", "aus", "lp", "ein"], ["lf", "aus", "lp", "Grenze"], ["lp", "aus", "va", "ein"], ["lf", "aus", "va", "Steuerung"], ["va", "aus", "mi", "1"],
    ["ut", "aus", "ul", "ein"], ["ul", "aus", "mi", "2"], ["z1", "Takt", "mt", "Anschlag"], ["mt", "aus", "mi", "3"],
    ["mi", "aus", "bs", "ein"], ["z2", "Takt", "bs", "Stopp"], ["bs", "aus", "eh", "ein"], ["eh", "aus", "aus", "ein"]]),

  verlasseneStation: ausKlaengen("Verlassene Station: eine Markow-Kette wechselt zwischen Netzbrummen, Geigerzähler und einem pfeifenden Frequenzschieber", [
    ["br", "brummen", 860, 40], ["gz", "geiger", 860, 520],
  ], [
    notiz("Verlassene Station\n\nDie Zustände (Markow-Kette) wechseln im Schnitt alle 15 s in eine andere Schicht und blenden in 5 s über: 1 Netzbrummen, 2 Geigerzähler, 3 Rauschen durch einen rückgekoppelten Frequenzschieber (eine endlose Spirale, wie ein sterbendes Funkgerät).\n\nJedes Gate geht an die Steuerung eines Verstärkers. „Weiter“ im Fenster der Zustände springt sofort."),
    { id: "zu", typ: "zustaende", x: 460, y: 40, werte: { anzahl: 3, bleiben: 0.2, uebergang: 5, selbst: 15 } },
    { id: "ra", typ: "rauschen", x: 460, y: 1000, werte: { farbe: "rosa", pegel: 0.2 } },
    { id: "fs", typ: "freqschieber", x: 860, y: 1000, werte: { verschiebung: 7, rueck: 0.85, mix: 1 } },
    { id: "v1", typ: "verstaerker", x: 1300, y: 40, werte: { pegel: 0 } },
    { id: "v2", typ: "verstaerker", x: 1300, y: 520, werte: { pegel: 0 } },
    { id: "v3", typ: "verstaerker", x: 1300, y: 1000, werte: { pegel: 0 } },
    { id: "mi", typ: "mischer", x: 1700, y: 40, werte: { k1: 1.2, k2: 1, k3: 0.6 } },
    { id: "eh", typ: "endloshall", x: 1700, y: 520, werte: { nachhall: 6, groesse: 1.5, mix: 0.35 } },
    aus(2100, 40),
  ], [["br.vc", "aus", "v1", "ein"], ["gz.vc", "aus", "v2", "ein"], ["ra", "aus", "fs", "ein"], ["fs", "aus", "v3", "ein"],
    ["zu", "1", "v1", "Steuerung"], ["zu", "2", "v2", "Steuerung"], ["zu", "3", "v3", "Steuerung"],
    ["v1", "aus", "mi", "1"], ["v2", "aus", "mi", "2"], ["v3", "aus", "mi", "3"], ["mi", "aus", "eh", "ein"], ["eh", "aus", "aus", "ein"]]),

  ewigeGlocke: ausKlaengen("Ewige Glocke: eine Kirchenglocke in einem Hall, der fast nie aufhört, langsam verschoben und in Körner zerlegt", [["gl", "glocke", 860, 40, "Kirchenglocke", { werte: { zg: { rate: 8 } } }]], [
    notiz("Ewige Glocke\n\nDie Glocke schlägt selten. Der Endloshall hält sie eine Minute. Ein Zufall (Spaziergang, 30 s) schiebt den Frequenzschieber zwischen −3 und +3 Hz: der Nachklang schwebt und wird nie ganz derselbe.\n\nDie Körnerwolke nimmt den Hall und streut Stücke aus den letzten 8 Sekunden, eine Oktave tiefer und rückwärts. Stell den Endloshall auf „einfrieren“, wenn ein schöner Moment kommt: dann bleibt er."),
    { id: "eh", typ: "endloshall", x: 1260, y: 40, werte: { nachhall: 60, groesse: 2, daempfung: 0.45, modulation: 0.6, mix: 0.7 } },
    { id: "zu", typ: "zufall", x: 1260, y: 500, werte: { art: "spaziergang", zeit: 30, staerke: 3, mitte: 0 } },
    { id: "fs", typ: "freqschieber", x: 1660, y: 40, werte: { verschiebung: 0, rueck: 0.3, mix: 0.6 } },
    { id: "kw", typ: "koernerwolke", x: 1660, y: 500, werte: { dichte: 20, groesse: 0.25, streuung: 8, tonhoehe: -12, tonstreuung: 50, rueckwaerts: 0.6, pegel: 0.5 } },
    { id: "mi", typ: "mischer", x: 2060, y: 40, werte: { k1: 0.8, k2: 0.6 } },
    aus(2060, 500),
  ], [["gl.end", "aus", "eh", "ein"], ["eh", "aus", "fs", "ein"], ["zu", "aus", "fs", "Verschiebung"], ["fs", "aus", "mi", "1"],
    ["eh", "aus", "kw", "ein"], ["kw", "aus", "mi", "2"], ["mi", "aus", "aus", "ein"]]),

  nieGleicheNacht: ausKlaengen("Nie gleiche Nacht: Grillen, Wind und eine Kalimba aus Phasenschleifen, eine Markow-Kette blendet zwischen ihnen", [
    ["gr", "insekt", 860, 40, "Grille"], ["wi", "wind", 860, 520, "Brise"], ["ka", "schlegel", 860, 1000, "Kalimba"],
  ], [
    notiz("Nie gleiche Nacht\n\nDrei Schichten: Grillen, Wind, eine Kalimba. Die Kalimba spielt Phasenschleifen in Pentatonik, ihre Längen sind krumm, das Muster kehrt nie wieder.\n\nDie Zustände blenden im Schnitt alle 40 s langsam (12 s) von einer Schicht zur nächsten. Die Stimmung zwischen Schleifen und Kalimba ist rein (5-Limit) mit etwas Drift: die Töne schweben ganz leicht."),
    { id: "ps", typ: "phasenschleifen", x: 40, y: 1000, werte: { basis: 6, streuung: 0.9, stimmen: 6, dauer: 1, anschlag: 0.5, oktave: 1, grundton: "2", akkord: "pentatonik" } },
    { id: "sm", typ: "stimmung", x: 460, y: 1000, werte: { system: "rein", grundton: "2", drift: 8 } },
    { id: "zu", typ: "zustaende", x: 460, y: 40, werte: { anzahl: 3, bleiben: 0.1, uebergang: 12, selbst: 40 } },
    { id: "v1", typ: "verstaerker", x: 1300, y: 40, werte: { pegel: 0 } },
    { id: "v2", typ: "verstaerker", x: 1300, y: 520, werte: { pegel: 0 } },
    { id: "v3", typ: "verstaerker", x: 1300, y: 1000, werte: { pegel: 0 } },
    { id: "mi", typ: "mischer", x: 1700, y: 40, werte: { k1: 1.5, k2: 1.2, k3: 1.2 } },
    { id: "eh", typ: "endloshall", x: 1700, y: 520, werte: { nachhall: 9, groesse: 2, mix: 0.4 } },
    aus(2100, 40, 0.8),
  ], [["ps", "Noten", "sm", "Noten"], ["sm", "Noten", "ka.nd", "Noten"],
    ["gr.end", "aus", "v1", "ein"], ["wi.end", "aus", "v2", "ein"], ["ka.end", "aus", "v3", "ein"],
    ["zu", "1", "v1", "Steuerung"], ["zu", "2", "v2", "Steuerung"], ["zu", "3", "v3", "Steuerung"],
    ["v1", "aus", "mi", "1"], ["v2", "aus", "mi", "2"], ["v3", "aus", "mi", "3"], ["mi", "aus", "eh", "ein"], ["eh", "aus", "aus", "ein"]]),

  endlos: ausKlaengen("Endlos: Shepard-Ton und Risset-Rhythmus zugleich (steigt und wird schneller, und doch kommt nichts an)", [], [
    notiz("Endlos\n\nShepard-Ton: zehn Oktaven unter einer Glocke; was oben leise verschwindet, taucht unten leise wieder auf. Risset-Rhythmus: vier Schichten, jede doppelt so schnell; die schnellste verschwindet, eine langsame kommt dazu.\n\nBeide als Bausteine für Horror: unter eine Szene gelegt, steigt die Spannung, ohne je anzukommen (Christopher Nolan hat das in „Dunkirk“ benutzt)."),
    { id: "sh", typ: "shepard", x: 460, y: 40, werte: { tempo: 0.8, mitte: 350, breite: 1.6, pegel: 0.35 } },
    { id: "ri", typ: "risset", x: 460, y: 460, werte: { tempo: 50, zyklus: 16, tonhoehe: 90, pegel: 0.6, richtung: "1", klang: "1" } },
    { id: "mi", typ: "mischer", x: 860, y: 40, werte: { k1: 0.8, k2: 0.7 } },
    { id: "ha", typ: "hall", x: 860, y: 460, werte: { zeit: 2.5, mix: 0.25 } },
    aus(1260, 40),
  ], [["sh", "aus", "mi", "1"], ["ri", "aus", "mi", "2"], ["mi", "aus", "ha", "ein"], ["ha", "aus", "aus", "ein"]]),

  dieVoegel: ausKlaengen("Die Vögel (Oskar Sala): Untertöne, die zu zufälligen Zeiten in Bögen kreischen", [], [
    notiz("Die Vögel\n\nOskar Sala machte 1963 für Hitchcock alle Vogelschreie auf dem Mixtur-Trautonium, mit Untertönen. Hier: ein Zufallsgeber (etwa 50 je Minute) startet jedes Mal zwei Kurven. Die eine biegt die Tonhöhe (ein Schrei steigt und fällt), die andere öffnet den Verstärker.\n\nDer Unterton hat die Teiler 3, 5, 7, 11: lauter krumme Abstände. Ein Bandpass bei 2,2 kHz macht daraus etwas Kehliges. Streuung an den Kurven: kein Schrei gleicht dem anderen."),
    { id: "zg", typ: "zufallsgeber", x: 460, y: 40, werte: { rate: 50, regel: 0, dauer: 0.1 } },
    { id: "kt", typ: "kurve", x: 460, y: 320, werte: { art: "bogen", start: 0.6, mitte: 1.2, ende: -0.4, dauer: 0.35, streuung: 0.6 } },
    { id: "kh", typ: "kurve", x: 460, y: 760, werte: { art: "huelle", mitte: 1.6, dauer: 0.35, form: 1, streuung: 0.2 } },
    { id: "ut", typ: "unterton", x: 860, y: 320, werte: { frequenz: 700, n1: 3, n2: 5, n3: 7, n4: 11, p0: 0.3, p1: 0.5, p2: 0.4, p3: 0.35, p4: 0.25 } },
    { id: "bp", typ: "filter", x: 1260, y: 320, werte: { typ: "bandpass", grenze: 2200, resonanz: 1.4, mod: 0 } },
    { id: "vc", typ: "verstaerker", x: 1660, y: 320, werte: { pegel: 0 } },
    { id: "eh", typ: "endloshall", x: 1660, y: 760, werte: { nachhall: 2.5, groesse: 1, mix: 0.3 } },
    aus(2060, 320, 0.8),
  ], [["zg", "Takt", "kt", "Takt"], ["zg", "Takt", "kh", "Takt"], ["kt", "aus", "ut", "Tonhöhe"], ["ut", "aus", "bp", "ein"], ["bp", "aus", "vc", "ein"],
    ["kh", "aus", "vc", "Steuerung"], ["vc", "aus", "eh", "ein"], ["eh", "aus", "aus", "ein"]]),
};
