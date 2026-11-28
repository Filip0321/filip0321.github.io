// Runde 42: Klanglandschaften wie in Silent Hill. Jede Vorlage steckt die neuen Gruppen aus klaenge.js (Sirene,
// Industrie, Rost, Radio, Nebel) zusammen; die Notiz erklärt, was passiert. Die Gruppen werden beim Laden immer aus
// klaenge.js neu gebaut (auffrischen.js): Wird eine Gruppe dort besser, klingen auch alle Vorlagen und deine
// gespeicherten Patches damit.

import { ausKlaengen } from "./vorlagen-natur.js";

const notiz = (text, x = 40, y = 40) => ({ id: "no", typ: "notiz", x, y, werte: { text } });
const aus = (x, y, laut = 0.6) => ({ id: "aus", typ: "ausgang", x, y, werte: { laut } });

export const SILENTHILL_VORLAGEN = {
  shNebel: ausKlaengen("Silent Hill: Nebelstadt (Dröhnen, fernes Radio, Wind, ganz weit weg eine Maschine)", [
    ["ne", "nebel", 460, 40, "Nebel"], ["ra", "radio", 460, 420, "fern"], ["wi", "wind", 860, 40, "Brise"], ["in", "industrie", 860, 420, "Kesselhaus"],
  ], [
    notiz("Nebelstadt\n\nDas ist die „Oberwelt“: Nebel, nichts zu sehen, die Stille ist nicht leer. Ganz unten das Dröhnen (zwei Töne einen Halbton auseinander, sie schweben gegeneinander), darüber ein Radio, das nur manchmal rauscht, und ein Wind, der kaum weht.\n\nGanz weit weg schlägt eine Maschine, durch einen Tiefpass (300 Hz) wie durch Wände, und sehr leise.\n\nDreh am Radio den Knopf „B“ (Nähe) auf: es kommt etwas näher."),
    { id: "lp", typ: "filter", x: 1260, y: 420, werte: { typ: "lowpass", grenze: 300, resonanz: 0.7, mod: 0 } },
    { id: "mi", typ: "mischer", x: 1660, y: 40, werte: { k1: 0.9, k2: 0.6, k3: 0.35, k4: 0.35 } },
    { id: "li", typ: "limiter", x: 2060, y: 40, werte: { gain: 3, decke: -1 } },
    aus(2060, 420),
  ], [["ne.end", "aus", "mi", "1"], ["ra.end", "aus", "mi", "2"], ["wi.end", "aus", "mi", "3"], ["in.end", "aus", "lp", "ein"], ["lp", "aus", "mi", "4"],
    ["mi", "aus", "li", "ein"], ["li", "aus", "aus", "ein"]]),

  shSirene: ausKlaengen("Silent Hill: Die Sirene (Luftschutzsirene über dem Nebel, steigt, bleibt, fällt)", [
    ["si", "sirene", 460, 40, "Fern"], ["ne", "nebel", 460, 420, "Tiefe"],
  ], [
    notiz("Die Sirene\n\nEine mechanische Sirene: eine Scheibe mit Löchern, durch die Luft gepresst wird. Sie braucht Sekunden, um auf Touren zu kommen, bleibt oben, und fällt langsam wieder. Zwei Scheiben in kleiner Terz (Verhältnis 1,19) geben den typischen Doppelklang.\n\nIn der Gruppe (± klappt auf): ein LFO, alle 22 Sekunden einmal auf und ab. „kleiner als 0,6“ schneidet oben ab: dort bleibt die Sirene stehen. Die Lautstärke folgt der Höhe, unten ist sie still.\n\nPreset „Nah“: weniger Hall, heller. In Silent Hill heißt die Sirene: gleich wird es dunkel."),
    { id: "mi", typ: "mischer", x: 1260, y: 40, werte: { k1: 0.9, k2: 0.7 } },
    { id: "li", typ: "limiter", x: 1660, y: 40, werte: { gain: 3, decke: -1 } },
    aus(1660, 420),
  ], [["si.end", "aus", "mi", "1"], ["ne.end", "aus", "mi", "2"], ["mi", "aus", "li", "ein"], ["li", "aus", "aus", "ein"]]),

  shAndereWelt: ausKlaengen("Silent Hill: Die andere Welt (Industrie, Rost, Radio nah, Dröhnen in Unruhe)", [
    ["in", "industrie", 460, 40, "Schmiede"], ["ro", "rost", 460, 420, "Kette"], ["ra", "radio", 860, 40, "nah"], ["ne", "nebel", 860, 420, "Unruhe"],
  ], [
    notiz("Die andere Welt\n\nRost statt Nebel. Eine Schmiede schlägt in einem Rhythmus, der nicht ganz rund läuft (Euklid 5 aus 16, aber jeder fünfte Schlag fällt aus), jeder Schlag trifft eine andere Stelle der Platte. Eine Kette wird über Metall gezogen, und es quietscht in Stößen. Das Radio rauscht laut: es ist etwas da.\n\nDer Frequenzschieber in „Rost“ verschiebt alles um ein paar Hertz. Dann stehen die Obertöne nicht mehr im ganzzahligen Verhältnis, das Ohr findet keinen Grundton: es klingt falsch, ohne dass man sagen kann, warum.\n\nAm Radio „Monster“ wählen."),
    { id: "mi", typ: "mischer", x: 1260, y: 40, werte: { k1: 0.8, k2: 0.6, k3: 0.3, k4: 0.7 } },
    { id: "li", typ: "limiter", x: 1660, y: 40, werte: { gain: 3, decke: -1 } },
    aus(1660, 420),
  ], [["in.end", "aus", "mi", "1"], ["ro.end", "aus", "mi", "2"], ["ra.end", "aus", "mi", "3"], ["ne.end", "aus", "mi", "4"], ["mi", "aus", "li", "ein"], ["li", "aus", "aus", "ein"]], 66),

  shUebergang: ausKlaengen("Silent Hill: Übergang (ein Tageslauf in 4 Minuten: Nebel, bei Dämmerung die Sirene, nachts die andere Welt)", [
    ["ne", "nebel", 860, 40, "Nebel"], ["rf", "radio", 860, 420, "fern"], ["wi", "wind", 860, 800, "Brise"],
    ["si", "sirene", 860, 1180, "Einmal (von außen)"],
    ["in", "industrie", 1260, 40, "Schmiede"], ["ro", "rost", 1260, 420, "Rost"], ["rn", "radio", 1260, 800, "Monster"], ["nu", "nebel", 1260, 1180, "Unruhe"],
  ], [
    notiz("Übergang in die andere Welt\n\nEin Tageslauf, aber ein Tag dauert nur 4 Minuten. Am Tag: Nebel, fernes Radio, Wind. Um 20 Uhr (Ausgang „Abend“ des Tageslaufs, eine Glocke um die Dämmerung) heult die Sirene einmal auf und ab: „Abend“ geht an ihren Eingang und schiebt die Höhe. Auf ihrem höchsten Ton, um halb neun, kippt die Welt: „andere Welt“ ist 1 von 20:30 bis 6 Uhr (zwei Vergleiche an „Zeit“: Zeit > 0,85 oder Zeit < 0,25), das Glide macht daraus eine Überblendung von 2 Sekunden. Sie öffnet den Verstärker der anderen Welt und schließt (mal −1) den der Nebelwelt. Die Sirene fällt dann schon über der Schmiede. Am Morgen um 6 ist alles wieder Nebel.\n\nWarum nicht einfach „Nacht“: die wird schon um 19 Uhr voll, also vor der Sirene. In Silent Hill kommt erst die Sirene, dann die Dunkelheit.\n\n„Start“ am Tageslauf: 17 Uhr, die Sirene kommt nach etwa 30 Sekunden. Tag-Länge am Tageslauf ändern."),
    { id: "tl", typ: "tageslauf", x: 40, y: 640, werte: { tag: 4, start: 17, laeuft: "ja" } },
    { id: "c1", typ: "mathe", x: 460, y: 640, werte: { art: "6", b: 0.85, faktor: 1, versatz: 0 } },
    { id: "ng", typ: "mathe", x: 460, y: 920, werte: { art: "0", b: 0, faktor: -1, versatz: 0 } },
    { id: "c2", typ: "mathe", x: 460, y: 1200, werte: { art: "6", b: -0.25, faktor: 1, versatz: 0 } },
    { id: "mx", typ: "mathe", x: 460, y: 1480, werte: { art: "4", b: 0, faktor: 1, versatz: 0 } },
    { id: "gd", typ: "glide", x: 40, y: 1200, werte: { zeit: 2 } },
    { id: "mn", typ: "mathe", x: 40, y: 1480, werte: { art: "0", b: 0, faktor: -1, versatz: 0 } },
    { id: "mo", typ: "mischer", x: 1660, y: 40, werte: { k1: 0.9, k2: 0.6, k3: 0.35 } },
    { id: "vo", typ: "verstaerker", x: 2060, y: 40, werte: { pegel: 1 } },
    { id: "mu", typ: "mischer", x: 1660, y: 420, werte: { k1: 0.7, k2: 0.6, k3: 0.4, k4: 0.7 } },
    { id: "vu", typ: "verstaerker", x: 2060, y: 420, werte: { pegel: 0 } },
    { id: "mz", typ: "mischer", x: 2460, y: 40, werte: { k1: 1, k2: 1, k3: 0.9 } },
    { id: "li", typ: "limiter", x: 2460, y: 420, werte: { gain: 3, decke: -1 } },
    aus(2460, 800),
  ], [
    ["tl", "Zeit", "c1", "A"], ["tl", "Zeit", "ng", "A"], ["ng", "aus", "c2", "A"], ["c1", "aus", "mx", "A"], ["c2", "aus", "mx", "B"], ["mx", "aus", "gd", "ein"],
    ["gd", "aus", "vu", "Steuerung"], ["gd", "aus", "mn", "A"], ["mn", "aus", "vo", "Steuerung"], ["tl", "Abend", "si.ad", "B"],
    ["ne.end", "aus", "mo", "1"], ["rf.end", "aus", "mo", "2"], ["wi.end", "aus", "mo", "3"], ["mo", "aus", "vo", "ein"],
    ["in.end", "aus", "mu", "1"], ["ro.end", "aus", "mu", "2"], ["rn.end", "aus", "mu", "3"], ["nu.end", "aus", "mu", "4"], ["mu", "aus", "vu", "ein"],
    ["vo", "aus", "mz", "1"], ["vu", "aus", "mz", "2"], ["si.end", "aus", "mz", "3"], ["mz", "aus", "li", "ein"], ["li", "aus", "aus", "ein"],
  ], 66),
};
