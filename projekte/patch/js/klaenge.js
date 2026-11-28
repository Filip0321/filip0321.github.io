// Klänge als Gruppen (Runde 22b, Runde 23 mit Presets): jedes Geräusch und jedes Instrument aus einfachen Modulen
// gesteckt, als Gruppe eingefügt (zugeklappt; ± klappt auf, und man sieht jedes Modul und jedes Kabel).
// Ähnliches steckt in EINER Gruppe mit Presets: „Vogel“ kann Amsel, Kohlmeise, Spatz, Kuckuck, Waldkauz und Specht.
// Ein Preset dreht an den Knöpfen und schaltet Teile aus (⏻): die Amsel braucht das Gezwitscher am Ende, die Meise den
// Zähler für „zi-zi-bä“, der Specht statt des Oszillators zwei Pling. Nach dem Wechsel sieht man, was sich geändert hat.
//
// Die Bausteine (Runde 22b): Zufallsgeber (wann), Salve (wie viele Silben oder Pulse), Kurve (Form jeder Silbe:
// Tonhöhen-Bogen und Hülle), Oszillator, Shaper, Filter, Pling (viele angeschlagene Töne zugleich), Zufall.
// Die Gruppen stehen auf denselben Rechnungen wie die alten kompakten Natur-Module (module-natur.js) und nehmen deren
// Zahlen: gleiche Zufallsverteilungen, gleiche Längen, gleiche Frequenzen. Bit für Bit gleich sind sie nicht (die
// Module rechnen einige Kurven etwas anders), aber gleich gebaut.
//
// Format: module, kabel, gruppe { titel, aussen, makros, presets, preset }. Lage x, y wird automatisch verteilt.

const SPALTE = 400, ZEILE = 480;
const m = (id, typ, werte = {}) => ({ id, typ, werte });

// presets: { Name: { werte: { id: { knopf: wert } }, aus: [ids] } }. Das erste ist der Anfang: seine Werte stehen gleich
// in den Modulen. Gespeichert wird je Preset jedes Mitglied mit seinen Werten und ⏻ (aus: ja oder nein).
function k(titel, text, module, kabel, aussen, makros = [], presets = null) {
  module.forEach((mm, i) => {
    mm.x ??= (i % 4) * SPALTE;
    mm.y ??= Math.floor(i / 4) * ZEILE;
    mm.werte ??= {};
  });
  let p = null, erstes = null;
  if (presets) {
    p = {};
    for (const [name, pr] of Object.entries(presets)) {
      p[name] = {};
      for (const mm of module) p[name][mm.id] = { werte: pr.werte?.[mm.id] ?? {}, stumm: (pr.aus ?? []).includes(mm.id) };
    }
    erstes = Object.keys(presets)[0];
    for (const mm of module) {
      Object.assign(mm.werte, p[erstes][mm.id].werte);
      if (p[erstes][mm.id].stumm) mm.werte.__stumm = true;
    }
  }
  return {
    titel, text, module, kabel,
    gruppe: { titel, aussen: aussen.map((a) => (typeof a === "string" ? [a, "aus", "aus", "ton"] : a)), makros, ...(p && { presets: p, preset: erstes }) },
  };
}

// ---------- Vogel ----------
const VOGEL = k("Vogel", "Vogel: Amsel, Kohlmeise, Spatz, Kuckuck, Waldkauz, Specht als Presets einer Gruppe", [
  m("zg", "zufallsgeber"), m("sv", "salve"), m("kt", "kurve"), m("kh", "kurve"),
  m("zl", "zaehler", { bis: 2 }), m("ma", "mathe", { art: "0", b: 0, versatz: 0 }), m("zw", "zufallstakt"), m("tw", "salve"),
  m("kt2", "kurve"), m("kh2", "kurve"), m("vib", "lfo", { form: "sine" }), m("os", "oszillator", { form: "sine" }),
  m("sh", "shaper"), m("lp", "filter"), m("vc", "verstaerker", { pegel: 0 }), m("pl", "pling"),
  m("p2", "pling"), m("end", "panorama"),
], [
  ["zg", "Takt", "sv", "Takt"], ["sv", "Takt", "kt", "Takt"], ["sv", "Takt", "kh", "Takt"], ["sv", "Takt", "zl", "Takt"],
  ["zl", "Zahl", "ma", "A"], ["ma", "aus", "os", "Tonhöhe"], ["kt", "aus", "os", "Tonhöhe"],
  ["sv", "Ende", "zw", "Takt"], ["zw", "A", "tw", "Takt"], ["tw", "Takt", "kt2", "Takt"], ["tw", "Takt", "kh2", "Takt"], ["kt2", "aus", "os", "Tonhöhe"],
  ["vib", "aus", "os", "FM"], ["os", "aus", "sh", "ein"], ["sh", "aus", "lp", "ein"], ["lp", "aus", "vc", "ein"],
  ["kh", "aus", "vc", "Steuerung"], ["kh2", "aus", "vc", "Steuerung"], ["vc", "aus", "end", "ein"],
  ["sv", "Takt", "pl", "Takt"], ["sv", "Takt", "p2", "Takt"], ["pl", "aus", "end", "ein"], ["p2", "aus", "end", "ein"],
], ["end", ["zg", "Dichte", "ein", "ton"]], [["zg", "rate"], ["os", "frequenz"], ["sv", "anzahl"], ["kt", "streuung"]], {
  Amsel: {
    werte: {
      zg: { rate: 7, regel: 0.1, dauer: 0.1 }, sv: { anzahl: 4, streuung: 4, abstand: 0.23, zufall: 0.35, beschleunigen: 1, dauer: 0.75 },
      kt: { art: "bogen", start: 0, mitte: 0.15, ende: 0, streuung: 0.4, dauer: 0.17 }, kh: { art: "huelle", mitte: 0.5, streuung: 0.12, dauer: 0.17, form: 2 },
      ma: { faktor: 0 }, zw: { p: 0.6 }, tw: { anzahl: 3, streuung: 4, abstand: 0.05, zufall: 0, beschleunigen: 1, dauer: 0.7 },
      kt2: { art: "bogen", start: 1.4, mitte: 1.3, ende: 1.1, streuung: 0.15, dauer: 0.035 }, kh2: { art: "huelle", mitte: 0.18, streuung: 0, dauer: 0.035, form: 2 },
      vib: { tempo: 28, tiefe: 0.6 }, os: { frequenz: 1900, fmTiefe: 40 }, sh: { art: "obertoene", antrieb: 1, nass: 0.1, trocken: 1 },
      lp: { typ: "lowpass", grenze: 12000, resonanz: 0.7, mod: 0 }, end: { lage: -0.3 },
    },
    aus: ["ma", "pl", "p2"],
  },
  Kohlmeise: {
    werte: {
      zg: { rate: 5, regel: 0.1, dauer: 0.1 }, sv: { anzahl: 8, streuung: 0, abstand: 0.135, zufall: 0.08, beschleunigen: 1, dauer: 0.6 },
      kt: { art: "bogen", start: 0.04, mitte: 0.02, ende: 0, streuung: 0, dauer: 0.085 }, kh: { art: "huelle", mitte: 0.45, streuung: 0, dauer: 0.085, form: 1.5 },
      ma: { faktor: -10 }, zw: { p: 0 }, vib: { tempo: 28, tiefe: 0 }, os: { frequenz: 6500, fmTiefe: 1 },
      sh: { art: "obertoene", antrieb: 1, nass: 0.1, trocken: 1 }, lp: { typ: "lowpass", grenze: 12000, resonanz: 0.7, mod: 0 }, end: { lage: 0.5 },
    },
    aus: ["zw", "pl", "p2"],
  },
  Spatz: {
    werte: {
      zg: { rate: 12, regel: 0.1, dauer: 0.1 }, sv: { anzahl: 2, streuung: 4, abstand: 0.22, zufall: 0.6, beschleunigen: 1, dauer: 0.4 },
      kt: { art: "bogen", start: 0.14, mitte: 0.25, ende: -0.55, streuung: 0.1, dauer: 0.07 }, kh: { art: "huelle", mitte: 0.45, streuung: 0, dauer: 0.07, form: 1.5 },
      ma: { faktor: 0 }, zw: { p: 0 }, vib: { tempo: 28, tiefe: 0 }, os: { frequenz: 4600, fmTiefe: 1 },
      sh: { art: "obertoene", antrieb: 1, nass: 0.1, trocken: 1 }, lp: { typ: "lowpass", grenze: 12000, resonanz: 0.7, mod: 0 }, end: { lage: 0.15 },
    },
    aus: ["ma", "zw", "pl", "p2"],
  },
  Kuckuck: {
    werte: {
      zg: { rate: 5, regel: 0.5, dauer: 0.1 }, sv: { anzahl: 4, streuung: 6, abstand: 0.55, zufall: 0, beschleunigen: 1, dauer: 0.7 },
      kt: { art: "bogen", start: 0, mitte: 0, ende: -0.03, streuung: 0, dauer: 0.3 }, kh: { art: "huelle", mitte: 0.55, streuung: 0, dauer: 0.3, form: 1.3 },
      ma: { faktor: -4 }, zw: { p: 0 }, vib: { tempo: 28, tiefe: 0 }, os: { frequenz: 760, fmTiefe: 1 },
      sh: { art: "weich", antrieb: 1.6, nass: 0.8, trocken: 0 }, lp: { typ: "lowpass", grenze: 1600, resonanz: 0.7, mod: 0 }, end: { lage: -0.2 },
    },
    aus: ["zw", "pl", "p2"],
  },
  Waldkauz: {
    werte: {
      zg: { rate: 2, regel: 0.4, dauer: 0.1 }, sv: { anzahl: 1, streuung: 0, abstand: 2.2, zufall: 0, beschleunigen: 1, dauer: 0.5 },
      kt: { art: "bogen", start: -0.05, mitte: 0.03, ende: -0.08, streuung: 0, dauer: 0.9 }, kh: { art: "huelle", mitte: 0.6, streuung: 0, dauer: 0.9, form: 1 },
      ma: { faktor: 0 }, zw: { p: 1 }, tw: { anzahl: 3, streuung: 0, abstand: 0.33, zufall: 0.1, beschleunigen: 1, dauer: 0.6 },
      kt2: { art: "bogen", start: 0, mitte: 0, ende: -0.05, streuung: 0, dauer: 0.24 }, kh2: { art: "huelle", mitte: 0.45, streuung: 0, dauer: 0.24, form: 1.2 },
      vib: { tempo: 6, tiefe: 0.4 }, os: { frequenz: 420, fmTiefe: 6 }, sh: { art: "obertoene", antrieb: 1, nass: 0.1, trocken: 1 },
      lp: { typ: "lowpass", grenze: 12000, resonanz: 0.7, mod: 0 }, end: { lage: -0.6 },
    },
    aus: ["ma", "pl", "p2"],
  },
  Specht: {
    werte: {
      zg: { rate: 4, regel: 0.2, dauer: 0.05 }, sv: { anzahl: 14, streuung: 8, abstand: 0.055, zufall: 0, beschleunigen: 1.012, dauer: 0.3 },
      pl: { frequenz: 900, abklingen: 0.02, steigen: -0.3, breite: 0, laut: 0.5, wasser: "0" }, p2: { frequenz: 2300, abklingen: 0.006, steigen: 0, breite: 0, laut: 0.3, wasser: "0" },
      zw: { p: 0 }, end: { lage: 0.4 },
    },
    aus: ["vc", "zw", "ma"],
  },
});

// ---------- Frosch ----------
// Impuls → Resonanz: ein Sägezahn mit der Pulsrate, der Shaper „Spitzen“ macht daraus schmale Impulse (die Luftstöße
// der Stimmbänder), die zwei Bandpässe anstoßen (die Schallblasen). Runde 23: das Schnarren. Ein Teichfrosch-Ruf ist
// nicht ein Ton, sondern Gruppen von Pulsen, etwa 25 je Sekunde (das „rrr“ im „quarr“). Mathe rechnet
// Hülle · (1 + LFO): ein Rechteck-LFO (±0,9) macht den Ruf 25-mal je Sekunde fast zu und wieder doppelt so weit auf;
// im Mittel bleibt er gleich laut. Ist der LFO aus (⏻), steht am Eingang B nur der Knopf b = 1: Hülle · 1.
// Die Unke ist anders: ein weicher, fast reiner Ton, „uuh“, ohne Pulse.
const FROSCH = k("Frosch", "Frosch: Teichfrosch, Laubfrosch, Unke (Impuls → Resonanz)", [
  m("zg", "zufallsgeber"), m("sv", "salve"), m("kh", "kurve"), m("kt", "kurve"),
  m("os", "oszillator"), m("sh", "shaper"), m("rr", "lfo", { form: "square" }), m("mr", "mathe", { art: "2", b: 1, faktor: 1, versatz: 0 }),
  m("f1", "filter"), m("f2", "filter"), m("mi", "mischer"), m("vc", "verstaerker", { pegel: 0 }), m("end", "panorama"),
], [
  ["zg", "Takt", "sv", "Takt"], ["sv", "Takt", "kh", "Takt"], ["sv", "Takt", "kt", "Takt"], ["kt", "aus", "os", "Tonhöhe"],
  ["os", "aus", "sh", "ein"], ["sh", "aus", "f1", "ein"], ["sh", "aus", "f2", "ein"], ["f1", "aus", "mi", "1"], ["f2", "aus", "mi", "2"],
  ["mi", "aus", "vc", "ein"], ["kh", "aus", "mr", "A"], ["rr", "aus", "mr", "B"], ["mr", "aus", "vc", "Steuerung"], ["vc", "aus", "end", "ein"],
], ["end", ["vc", "aus", "aus", "ton"], ["zg", "Dichte", "ein", "ton"]], [["zg", "rate"], ["os", "frequenz"], ["f1", "grenze"]], {
  Teichfrosch: {
    werte: {
      zg: { rate: 12, regel: 0.2, dauer: 0.1 }, sv: { anzahl: 2, streuung: 3, abstand: 0.55, zufall: 0.3, beschleunigen: 1, dauer: 0.7 },
      kh: { art: "huelle", mitte: 3, streuung: 0.5, dauer: 0.38, form: 0.7 }, kt: { art: "bogen", start: 0.08, mitte: 0, ende: -0.12, streuung: 0, dauer: 0.38 },
      os: { frequenz: 58, form: "sawtooth" }, sh: { art: "spitzen", antrieb: 1, nass: 1.5, trocken: 0 }, rr: { tempo: 25, tiefe: 0.9 },
      f1: { typ: "bandpass", grenze: 850, resonanz: 6, mod: 0 }, f2: { typ: "bandpass", grenze: 2000, resonanz: 5, mod: 0 }, mi: { k1: 1.5, k2: 0.9 }, end: { lage: 0.2 },
    },
  },
  Laubfrosch: {
    werte: {
      zg: { rate: 8, regel: 0.2, dauer: 0.1 }, sv: { anzahl: 6, streuung: 12, abstand: 0.14, zufall: 0.05, beschleunigen: 1, dauer: 0.3 },
      kh: { art: "huelle", mitte: 3, streuung: 0, dauer: 0.045, form: 1 }, kt: { art: "bogen", start: 0, mitte: 0, ende: 0.05, streuung: 0, dauer: 0.045 },
      os: { frequenz: 250, form: "sawtooth" }, sh: { art: "spitzen", antrieb: 1, nass: 1.5, trocken: 0 },
      f1: { typ: "bandpass", grenze: 2400, resonanz: 2.5, mod: 0 }, mi: { k1: 1.5, k2: 0 }, end: { lage: -0.4 },
    },
    aus: ["rr"],
  },
  Unke: {
    werte: {
      zg: { rate: 40, regel: 0.75, dauer: 0.1 }, sv: { anzahl: 1, streuung: 0, abstand: 0.3, zufall: 0, beschleunigen: 1, dauer: 0.8 },
      kh: { art: "huelle", mitte: 0.55, streuung: 0, dauer: 0.25, form: 2 }, kt: { art: "bogen", start: 0, mitte: 0, ende: -0.07, streuung: 0, dauer: 0.25 },
      os: { frequenz: 440, form: "triangle" }, sh: { art: "weich", antrieb: 0.5, nass: 0, trocken: 1 },
      f1: { typ: "lowpass", grenze: 900, resonanz: 0.7, mod: 0 }, mi: { k1: 1, k2: 0 }, end: { lage: 0 },
    },
    aus: ["rr"],
  },
});

// ---------- Insekt ----------
const INSEKT = k("Insekt", "Insekt: Grille (Pulse aus Salve und Kurve), Mücke und Hummel (Sägezahn, der zufällig wandert)", [
  m("zg", "zufallsgeber"), m("zt", "zufallstakt"), m("sv", "salve"), m("kh", "kurve"),
  m("zh", "zufall"), m("os", "oszillator"), m("sh", "shaper"), m("f", "filter"),
  m("za", "zufall"), m("vc", "verstaerker", { pegel: 0 }), m("zl", "zufall"), m("end", "panorama"),
], [
  ["zg", "Takt", "zt", "Takt"], ["zt", "A", "sv", "Takt"], ["sv", "Takt", "kh", "Takt"], ["zh", "aus", "os", "Tonhöhe"],
  ["os", "aus", "sh", "ein"], ["sh", "aus", "f", "ein"], ["f", "aus", "vc", "ein"], ["kh", "aus", "vc", "Steuerung"], ["za", "aus", "vc", "Steuerung"],
  ["vc", "aus", "end", "ein"], ["zl", "aus", "end", "Lage"],
], ["end", ["zg", "Dichte", "ein", "ton"]], [["zg", "rate"], ["os", "frequenz"]], {
  Grille: {
    werte: {
      zg: { rate: 138, regel: 0.9, dauer: 0.05 }, zt: { p: 0.92 }, sv: { anzahl: 3, streuung: 0, abstand: 0.0333, zufall: 0, beschleunigen: 1, dauer: 0.65 },
      kh: { art: "huelle", mitte: 0.35, dauer: 0.0217, form: 2 }, os: { frequenz: 4600, form: "sine" }, sh: { nass: 0, trocken: 1 },
      f: { typ: "lowpass", grenze: 12000, resonanz: 0.7, mod: 0 }, end: { lage: 0 },
    },
    aus: ["zh", "za", "zl"],
  },
  "Mücke": {
    werte: {
      os: { frequenz: 580, form: "sawtooth" }, zh: { art: "spaziergang", zeit: 0.6, staerke: 0.08, mitte: 0 }, sh: { nass: 0, trocken: 1 },
      f: { typ: "bandpass", grenze: 1200, resonanz: 1, mod: 0 }, za: { art: "spaziergang", zeit: 3, staerke: 0.4, mitte: 0.45 }, zl: { art: "spaziergang", zeit: 2, staerke: 1.2, mitte: 0 },
    },
    aus: ["zg", "kh"],
  },
  Hummel: {
    werte: {
      os: { frequenz: 170, form: "sawtooth" }, zh: { art: "spaziergang", zeit: 1.5, staerke: 0.05, mitte: 0 }, sh: { art: "weich", antrieb: 2, nass: 0.8, trocken: 0 },
      f: { typ: "lowpass", grenze: 1400, resonanz: 1, mod: 0 }, za: { art: "glatt", zeit: 4, staerke: 0.35, mitte: 0.45 }, zl: { art: "glatt", zeit: 5, staerke: 1, mitte: 0 },
    },
    aus: ["zg", "kh"],
  },
});

// ---------- Wasser ----------
// Runde 24: leiser und weniger „Bloop“ (zu wenig Steigen klingt nach Wasser, zu viel nach Spielzeug)
const WASSER = k("Wasser", "Wasser: Regen, Bach, Tropfstein (Blasen aus Pling, Größe zufällig; kleine viel häufiger)", [
  m("zg", "zufallsgeber", { regel: 0, dauer: 0.01 }), m("tz", "zufall", { art: "stufen", zeit: 300 }), m("ma", "mathe", { art: "2", b: 0 }), m("pl", "pling"),
  m("zd", "zufallsgeber", { regel: 0, dauer: 0.02 }), m("td", "zufall", { art: "stufen", zeit: 300 }), m("pd", "pling"), m("ra", "rauschen"),
  m("f", "filter"), m("mi", "mischer"),
], [
  ["zg", "Takt", "tz", "Takt"], ["zg", "Takt", "pl", "Takt"], ["tz", "aus", "ma", "A"], ["tz", "aus", "ma", "B"], ["ma", "aus", "pl", "Tonhöhe"],
  ["zd", "Takt", "td", "Takt"], ["zd", "Takt", "pd", "Takt"], ["td", "aus", "pd", "Tonhöhe"],
  ["ra", "aus", "f", "ein"], ["pl", "aus", "mi", "1"], ["pd", "aus", "mi", "2"], ["f", "aus", "mi", "3"],
], ["mi", ["zg", "Dichte", "ein", "ton"]], [["zg", "rate"], ["pl", "steigen"], ["pl", "frequenz"]], {
  Regen: {
    werte: {
      zg: { rate: 108000 }, tz: { staerke: 0.5, mitte: 0.5 }, ma: { faktor: -2.8, versatz: 2.8 }, pl: { frequenz: 1300, wasser: "1", steigen: 0.1, breite: 1, laut: 0.07 },
      zd: { rate: 140 }, td: { staerke: 0.5, mitte: 0 }, pd: { frequenz: 520, wasser: "1", steigen: 0.12, breite: 0.8, laut: 0.2 },
      ra: { farbe: "rosa", pegel: 0.12 }, f: { typ: "lowpass", grenze: 1600, resonanz: 0.5, mod: 0 }, mi: { k1: 1, k2: 1, k3: 1 },
    },
  },
  Bach: {
    werte: {
      zg: { rate: 4200 }, tz: { staerke: 0.5, mitte: 0.5 }, ma: { faktor: -2.8, versatz: 2.8 }, pl: { frequenz: 470, wasser: "1", steigen: 0.18, breite: 0.9, laut: 0.15 },
      zd: { rate: 24000 }, td: { staerke: 1, mitte: 1.3 }, pd: { frequenz: 1600, wasser: "1", steigen: 0.15, breite: 1, laut: 0.12 },
      ra: { farbe: "braun", pegel: 0.5 }, f: { typ: "bandpass", grenze: 500, resonanz: 0.6, mod: 0 }, mi: { k1: 1, k2: 0.8, k3: 0.7 },
    },
  },
  Tropfstein: {
    werte: {
      zg: { rate: 40 }, tz: { staerke: 0.5, mitte: 0.5 }, ma: { faktor: -1.5, versatz: 1.5 }, pl: { frequenz: 700, wasser: "0", abklingen: 0.18, steigen: 0.12, breite: 0.6, laut: 0.22 },
      mi: { k1: 1, k2: 0, k3: 0 },
    },
    aus: ["zd", "ra"],
  },
});

// ---------- Wind ----------
const WIND = k("Wind", "Wind: Brise, Wind, Sturm (Rauschen durch ein Band, Böen als Zufallsspaziergang, Pfeifen bei Böe² über 0,35)", [
  m("ra", "rauschen", { farbe: "weiss", pegel: 1 }), m("lp", "filter", { typ: "lowpass", grenze: 3000, resonanz: 0.5, mod: 0 }),
  m("bp", "filter", { typ: "bandpass", resonanz: 0.8, mod: 1.5 }), m("zu", "zufall", { art: "spaziergang" }),
  m("mq", "mathe", { art: "2", b: 0, faktor: 1.6, versatz: 0.15 }), m("vc", "verstaerker", { pegel: 0 }),
  m("p1", "filter", { typ: "bandpass", grenze: 700, resonanz: 30, mod: 1 }), m("p2", "filter", { typ: "bandpass", grenze: 1100, resonanz: 40, mod: 1 }),
  m("m1", "mathe", { art: "4", b: 0.35, faktor: 1, versatz: -0.35 }), m("m2", "mathe", { art: "2", b: 0, versatz: 0 }), m("vp", "verstaerker", { pegel: 0 }),
  m("zl", "zufall", { art: "spaziergang", zeit: 10, staerke: 0.5, mitte: 0 }), m("mi", "mischer", { k1: 1, k2: 1 }), m("end", "panorama"),
], [
  ["ra", "aus", "lp", "ein"], ["lp", "aus", "bp", "ein"], ["zu", "aus", "bp", "Grenze"], ["zu", "aus", "mq", "A"], ["zu", "aus", "mq", "B"], ["mq", "aus", "vc", "Steuerung"], ["bp", "aus", "vc", "ein"],
  ["ra", "aus", "p1", "ein"], ["ra", "aus", "p2", "ein"], ["zu", "aus", "p1", "Grenze"], ["zu", "aus", "p2", "Grenze"],
  ["zu", "aus", "m1", "A"], ["m1", "aus", "m2", "A"], ["m1", "aus", "m2", "B"], ["m2", "aus", "vp", "Steuerung"], ["p1", "aus", "vp", "ein"], ["p2", "aus", "vp", "ein"],
  ["vc", "aus", "mi", "1"], ["vp", "aus", "mi", "2"], ["mi", "aus", "end", "ein"], ["zl", "aus", "end", "Lage"],
], ["end", ["zu", "aus", "aus", "ton"], ["zu", "dazu", "ein", "ton"]], [["zu", "mitte"], ["zu", "zeit"], ["zu", "staerke"], ["m2", "faktor"]], {
  Wind: { werte: { zu: { zeit: 3.3, staerke: 0.6, mitte: 0.5 }, bp: { grenze: 300 }, m2: { faktor: 1.8 }, mi: { k1: 1, k2: 1 } } },
  Brise: { werte: { zu: { zeit: 6, staerke: 0.3, mitte: 0.25 }, bp: { grenze: 250 }, m2: { faktor: 0.5 }, mi: { k1: 1.5, k2: 1 } } },
  // Sturm: die Böen gehen viermal so hoch (Böe² · 1,6), darum leiser gemischt (sonst Spitzen über 1)
  Sturm: { werte: { zu: { zeit: 1.5, staerke: 0.7, mitte: 0.85 }, bp: { grenze: 400 }, m2: { faktor: 1.5 }, mi: { k1: 0.6, k2: 0.6 } } },
});

// ---------- Feuer ----------
const FEUER = k("Feuer", "Feuer: Knacken mit Potenzgesetz (Zufall hoch 4), Zischen, Glut aus braunem Rauschen", [
  m("zg", "zufallsgeber", { regel: 0, dauer: 0.004 }), m("tz", "zufall", { art: "stufen", zeit: 300, staerke: 0.5, mitte: 0.5 }),
  m("m2", "mathe", { art: "2", b: 0, faktor: 1, versatz: 0 }), m("kh", "kurve", { art: "huelle", mitte: 1, dauer: 0.004, form: 0.5 }),
  m("m4", "mathe", { art: "2", b: 0, faktor: 1, versatz: 0 }), m("mh", "mathe", { art: "2", b: 0, faktor: 1, versatz: 0 }),
  m("ra", "rauschen", { farbe: "weiss", pegel: 0.9 }), m("lk", "filter", { typ: "lowpass", grenze: 7000, resonanz: 0.5, mod: 0 }),
  m("vc", "verstaerker", { pegel: 0 }), m("tp", "zufall", { art: "stufen", zeit: 300, staerke: 0.7, mitte: 0 }), m("pk", "panorama", { lage: 0 }),
  m("zz", "zufallsgeber", { regel: 0, dauer: 0.001 }), m("kz", "kurve", { art: "huelle", mitte: 0.25, dauer: 0.0004, form: 0.5 }),
  m("hp", "filter", { typ: "highpass", grenze: 3500, resonanz: 0.7, mod: 0 }), m("vz", "verstaerker", { pegel: 0 }),
  m("rb", "rauschen", { farbe: "braun" }), m("zl", "zufall", { art: "spaziergang", zeit: 1.2, staerke: 0.8, mitte: 0 }),
  m("lo", "filter", { typ: "lowpass", resonanz: 1, mod: 1.5 }), m("mi", "mischer", { k1: 1, k2: 0.5, k3: 0.9 }),
], [
  ["zg", "Takt", "tz", "Takt"], ["zg", "Takt", "kh", "Takt"], ["zg", "Takt", "tp", "Takt"], ["tz", "aus", "m2", "A"], ["tz", "aus", "m2", "B"],
  ["m2", "aus", "m4", "A"], ["m2", "aus", "m4", "B"], ["m4", "aus", "mh", "A"], ["kh", "aus", "mh", "B"],
  ["ra", "aus", "lk", "ein"], ["lk", "aus", "vc", "ein"], ["mh", "aus", "vc", "Steuerung"], ["vc", "aus", "pk", "ein"], ["tp", "aus", "pk", "Lage"],
  ["zz", "Takt", "kz", "Takt"], ["ra", "aus", "hp", "ein"], ["hp", "aus", "vz", "ein"], ["kz", "aus", "vz", "Steuerung"],
  ["rb", "aus", "lo", "ein"], ["zl", "aus", "lo", "Grenze"], ["pk", "aus", "mi", "1"], ["vz", "aus", "mi", "2"], ["lo", "aus", "mi", "3"],
], ["mi"], [["zg", "rate"], ["zz", "rate"], ["lo", "grenze"]], {
  Lagerfeuer: { werte: { zg: { rate: 720 }, zz: { rate: 21000 }, rb: { pegel: 0.45 }, lo: { grenze: 180 } } },
  Kamin: { werte: { zg: { rate: 240 }, zz: { rate: 6000 }, rb: { pegel: 0.6 }, lo: { grenze: 130 } } },
});

// ---------- Donner ----------
const DONNER = k("Donner", "Donner: braunes Rauschen durch einen tiefen Tiefpass, eine lange Hüllkurve öffnet Lautstärke und Filter", [
  m("zg", "zufallsgeber", { regel: 0, dauer: 1 }), m("hk", "huellkurve"), m("ra", "rauschen", { farbe: "braun", pegel: 0.5 }),
  m("lp", "filter", { typ: "lowpass", resonanz: 0.8, mod: 2 }), m("vc", "verstaerker", { pegel: 0 }),
], [["zg", "Takt", "hk", "Auslöser"], ["ra", "aus", "lp", "ein"], ["hk", "aus", "lp", "Grenze"], ["lp", "aus", "vc", "ein"], ["hk", "aus", "vc", "Steuerung"]],
["vc", ["zg", "Takt", "aus", "takt"], ["zg", "Dichte", "ein", "ton"]], [["zg", "rate"], ["hk", "d"]], {
  nah: { werte: { zg: { rate: 1.5 }, hk: { a: 0.15, d: 4, s: 0, r: 2 }, lp: { grenze: 160 } } },
  fern: { werte: { zg: { rate: 1.5 }, hk: { a: 0.6, d: 7, s: 0, r: 3 }, lp: { grenze: 80 } } },
});

// ---------- Glocke ----------
// Modalsynthese: ein angeschlagener Körper schwingt in seinen Eigenschwingungen (Moden), jede ein Sinus, der ausklingt.
const glockeWerte = (basis, verh, zeiten, laut) => Object.fromEntries(verh.map((v, i) => [`p${i + 1}`, { frequenz: basis * v, abklingen: zeiten[i], breite: 0, laut: laut[i], steigen: 0, wasser: "0" }]));
const GLOCKE = k("Glocke", "Glocke: sechs Teiltöne (Pling) zu krummen Verhältnissen; Kirchenglocke, Glöckchen, Gong", [
  m("zg", "zufallsgeber", { regel: 1, dauer: 0.1 }), m("p1", "pling"), m("p2", "pling"), m("p3", "pling"), m("p4", "pling"), m("p5", "pling"), m("p6", "pling"),
  m("end", "verstaerker", { pegel: 0.8 }),
], [["zg", "Takt", "p1", "Takt"], ["zg", "Takt", "p2", "Takt"], ["zg", "Takt", "p3", "Takt"], ["zg", "Takt", "p4", "Takt"], ["zg", "Takt", "p5", "Takt"], ["zg", "Takt", "p6", "Takt"],
  ["p1", "aus", "end", "ein"], ["p2", "aus", "end", "ein"], ["p3", "aus", "end", "ein"], ["p4", "aus", "end", "ein"], ["p5", "aus", "end", "ein"], ["p6", "aus", "end", "ein"]],
["end", ["zg", "Takt", "aus", "takt"]], [["zg", "rate"], ["p2", "frequenz"]], {
  // Kirchenglocke: Unterton 0,5, Prime 1, Terz 1,2 (moll), Quinte 1,5, Oktave 2, 2,5
  Kirchenglocke: { werte: { zg: { rate: 6 }, ...glockeWerte(440, [0.5, 1, 1.2, 1.5, 2, 2.5], [4, 3, 2.4, 1.8, 1.5, 1], [0.25, 0.3, 0.22, 0.15, 0.18, 0.1]) } },
  "Glöckchen": { werte: { zg: { rate: 20 }, ...glockeWerte(1760, [0.5, 1, 1.2, 1.5, 2, 2.5], [1, 0.8, 0.6, 0.5, 0.4, 0.3], [0.1, 0.25, 0.15, 0.1, 0.12, 0.06]) } },
  // Gong: Platte statt Schale, die Moden liegen noch krummer (Kreisplatte nach Chladni: 1 : 1,59 : 2,14 : 2,30 …)
  Gong: { werte: { zg: { rate: 3 }, ...glockeWerte(110, [1, 1.59, 2.14, 2.3, 2.65, 3.16], [6, 5, 4, 4, 3, 2.5], [0.3, 0.2, 0.15, 0.15, 0.1, 0.08]) } },
});

// ---------- Instrumente ----------
// Bläser und Streicher (Runde 40): subtraktiv, wie die Presets in Abletons „Analog“ (ohne Samples).
// Die physikalischen Modelle (Runde 24 bis 39: Blasrohr und Bogen mit gemessenem Korpus) klangen trotz aller Messung
// nicht. Ein Modell, das 90 % trifft, klingt wie ein kaputtes Instrument; ein Synthesizer, der gar nicht erst so tut,
// klingt wie ein Synthesizer, und das ist musikalisch brauchbar. Darum hier der Weg der Synth-Presets: wenige
// Merkmale, die das Ohr einem Instrument zuordnet, deutlich gemacht. Blasrohr, Bogen und Korpus bleiben als einzelne
// Module (Gruppe Physik), als Geräuschquellen.
//
// Eine Stimme (vier davon über den Verteiler, also Akkorde):
//   o1, o2   zwei Oszillatoren; o2 ein paar Cent verstimmt (Schwebung = „mehrere Spieler“) oder eine Oktave höher
//   x        Pegel von o2
//   r        Atemrauschen: gemeinsames Rauschen (ra → Bandpass rb), geöffnet von der Lautstärke-Hüllkurve dieser Stimme
//   fi       Tiefpass je Stimme. Seine Grenze bewegen drei Dinge (alles in Oktaven, über „Mod“ des Filters):
//              f → a  die Filter-Hüllkurve, mal (Grundpegel von a + Anschlag): fester gespielt, heller. Das ist bei
//                     Blech das Wichtigste: Ein Horn klingt beim Anblasen erst dunkel und öffnet sich („Blat“).
//              t      die Tonhöhe selbst (Keytracking): ohne sie klingen hohe Töne dumpfer als tiefe, weil dieselbe
//                     Grenze bei hohen Tönen weniger Obertöne durchlässt. Pegel von t = Anteil / Mod.
//   p        ein Hauch Filter-Hüllkurve auf die Tonhöhe: der Ton setzt ein paar Cent zu hoch ein und fällt zurück.
//            Bei Blech hört man das als Anblasen, bei Streichern bleibt p auf 0.
//   h, v     Lautstärke-Hüllkurve und Verstärker
// Gemeinsam: Vibrato-LFO auf alle Tonhöhen, Hochpass (nimmt den Synth-Matsch unter 100 bis 200 Hz), Chorus (bei
// Streichern das „Ensemble“ der alten String-Machines wie Solina und Logan: aus einer Stimme werden scheinbar viele).
function synthStimme(i) {
  const o1 = `o1${i}`, o2 = `o2${i}`, x = `x${i}`, r = `r${i}`, f = `f${i}`, a = `a${i}`, t = `t${i}`, fi = `fi${i}`, p = `p${i}`, h = `h${i}`, v = `v${i}`;
  return {
    module: [m(o1, "oszillator"), m(o2, "oszillator"), m(x, "verstaerker"), m(r, "verstaerker", { pegel: 0 }), m(f, "huellkurve"), m(a, "verstaerker"),
      m(t, "verstaerker"), m(fi, "filter"), m(p, "verstaerker", { pegel: 0 }), m(h, "huellkurve"), m(v, "verstaerker", { pegel: 0 })],
    kabel: [
      ["vt", `Ton ${i}`, o1, "Tonhöhe"], ["vt", `Ton ${i}`, o2, "Tonhöhe"], ["vib", "aus", o1, "Tonhöhe"], ["vib", "aus", o2, "Tonhöhe"],
      ["vt", `Takt ${i}`, h, "Auslöser"], ["vt", `Takt ${i}`, f, "Auslöser"],
      [f, "aus", a, "ein"], ["vt", `Anschlag ${i}`, a, "Steuerung"], [a, "aus", fi, "Grenze"], ["vt", `Ton ${i}`, t, "ein"], [t, "aus", fi, "Grenze"],
      [f, "aus", p, "ein"], [p, "aus", o1, "Tonhöhe"], [p, "aus", o2, "Tonhöhe"],
      [o1, "aus", fi, "ein"], [o2, "aus", x, "ein"], [x, "aus", fi, "ein"],
      ["rb", "aus", r, "ein"], [h, "aus", r, "Steuerung"], [r, "aus", fi, "ein"],
      [fi, "aus", v, "ein"], [h, "aus", v, "Steuerung"], [v, "aus", "hp", "ein"],
    ],
  };
}
const sst = [1, 2, 3, 4].map(synthStimme);
const SYNTH_MODULE = (endPegel) => [
  m("vt", "verteiler"), m("vib", "lfo", { form: "sine" }), m("ra", "rauschen", { farbe: "rosa", pegel: 0 }),
  m("rb", "filter", { typ: "bandpass", grenze: 2500, resonanz: 0.8, mod: 0 }), ...sst.flatMap((x) => x.module),
  m("hp", "filter", { typ: "highpass", grenze: 120, resonanz: 0.7, mod: 0 }), m("ch", "chorus"), m("end", "verstaerker", { pegel: endPegel }),
];
const SYNTH_KABEL = [...sst.flatMap((x) => x.kabel), ["ra", "aus", "rb", "ein"], ["hp", "aus", "ch", "ein"], ["ch", "aus", "end", "ein"]];
// Ein Preset in Worten: o1/o2 Form, Verstimmung von o2 (Cent; jede Stimme etwas anders, wie bei analogen Synths, deren
// Oszillatoren nie ganz gleich laufen), Filter, beide Hüllkurven, wie stark Anschlag und Hüllkurve das Filter öffnen.
const VERSATZ = [0, 1.3, -0.9, 0.6]; // Cent je Stimme zusätzlich
function synth({ o1 = "sawtooth", o2 = "sawtooth", okt2 = 0, fein = 7, x = 0.7, typ = "lowpass", grenze = 2000, q = 0.7, mod = 3,
  fh, amt = 0.2, spur = 0.5, tonh = 0, hk, atem = 0, atemBand = 2500, vib = [5, 0], hp = 120, chorus = [0.5, 0.004, 0.4], modus = "poly", end }) {
  const w = {
    vt: { modus }, vib: { tempo: vib[0], tiefe: vib[1] }, ra: { pegel: atem }, rb: { grenze: atemBand },
    hp: { grenze: hp }, ch: { tempo: chorus[0], tiefe: chorus[1], mix: chorus[2] }, end: { pegel: end },
  };
  [1, 2, 3, 4].forEach((i) => Object.assign(w, {
    [`o1${i}`]: { frequenz: 261.63, form: o1, fein: VERSATZ[i - 1] },
    [`o2${i}`]: { frequenz: 261.63 * 2 ** okt2, form: o2, fein: fein + VERSATZ[i - 1] * 2 },
    [`x${i}`]: { pegel: x }, [`f${i}`]: fh, [`a${i}`]: { pegel: amt }, [`t${i}`]: { pegel: Math.min(1, spur / Math.max(0.1, mod)) },
    [`fi${i}`]: { typ, grenze, resonanz: q, mod }, [`p${i}`]: { pegel: tonh }, [`h${i}`]: hk,
  }));
  return { werte: w, ...(atem ? {} : { aus: ["ra", "rb"] }) };
}

// Streicher: Sägezähne (die Bogenbewegung ist fast ein Sägezahn, Helmholtz), langsamer Einsatz, Ensemble-Chorus.
// Solo-Instrumente einstimmig (mono, legato) mit Vibrato; die Fläche ohne Vibrato, das Chorus schwebt genug.
const STREICHER = k("Streicher", "Streicher (Synth, vierstimmig, wie Abletons Analog): Ensemble, Geige, Bratsche, Cello, Pizzicato, Tremolo-Fläche", [
  ...SYNTH_MODULE(0.12),
], SYNTH_KABEL, ["end", ["vt", "Noten", "ein", "noten"]], [["hp", "grenze"], ["ch", "mix"], ["vib", "tiefe"], ["vt", "anzahl"]], {
  Ensemble: synth({ fein: 9, x: 0.8, grenze: 1800, mod: 2, fh: { a: 0.5, d: 1, s: 0.8, r: 1 }, amt: 0.3, spur: 0.6,
    hk: { a: 0.35, d: 0.5, s: 0.9, r: 0.9 }, vib: [5, 0], hp: 180, chorus: [0.6, 0.006, 0.75], end: 0.1 }),
  Geige: synth({ fein: 5, x: 0.5, grenze: 2400, q: 1.1, mod: 2, fh: { a: 0.15, d: 0.4, s: 0.85, r: 0.3 }, amt: 0.35, spur: 0.8,
    hk: { a: 0.12, d: 0.3, s: 0.95, r: 0.3 }, vib: [5.5, 0.008], hp: 220, chorus: [0.4, 0.002, 0.25], modus: "mono", end: 0.2,
    atem: 0.04, atemBand: 3500 }),
  Bratsche: synth({ fein: 5, x: 0.5, grenze: 1800, q: 1, mod: 2, fh: { a: 0.17, d: 0.4, s: 0.85, r: 0.35 }, amt: 0.35, spur: 0.7,
    hk: { a: 0.14, d: 0.3, s: 0.95, r: 0.35 }, vib: [5.3, 0.007], hp: 150, chorus: [0.4, 0.002, 0.25], modus: "mono", end: 0.2,
    atem: 0.035, atemBand: 3000 }),
  // Cello: o2 Rechteck, eine Oktave tiefer, gibt Bauch (ungerade Obertöne unter dem Grundton)
  Cello: synth({ o2: "square", okt2: -1, fein: 3, x: 0.35, grenze: 1300, q: 1, mod: 2, fh: { a: 0.18, d: 0.4, s: 0.85, r: 0.4 }, amt: 0.35,
    spur: 0.7, hk: { a: 0.16, d: 0.3, s: 0.95, r: 0.45 }, vib: [5.3, 0.006], hp: 60, chorus: [0.4, 0.002, 0.2], modus: "mono", end: 0.2,
    atem: 0.03, atemBand: 2200 }),
  // Pizzicato: kein Sustain, die Filter-Hüllkurve fällt schneller als die Lautstärke: hell gezupft, dann dumpf
  Pizzicato: synth({ fein: 4, x: 0.4, grenze: 500, q: 1.2, mod: 4, fh: { a: 0.001, d: 0.12, s: 0, r: 0.1 }, amt: 0.4, spur: 0.8,
    hk: { a: 0.002, d: 0.35, s: 0, r: 0.25 }, vib: [5, 0], hp: 150, chorus: [0.5, 0.003, 0.3], end: 0.18 }),
  // Tremolo-Fläche: Vibrato als schnelles Zittern der Tonhöhe (11 Hz) über einer dunklen Fläche, für Spannung
  "Tremolo-Fläche": synth({ fein: 12, x: 0.9, grenze: 1100, q: 0.9, mod: 2, fh: { a: 1.5, d: 2, s: 0.7, r: 2 }, amt: 0.4, spur: 0.5,
    hk: { a: 0.8, d: 1, s: 0.9, r: 2 }, vib: [11, 0.004], hp: 160, chorus: [0.3, 0.007, 0.8], end: 0.1 }),
});

// Bläser: Blech lebt von der Filter-Hüllkurve (dunkel → hell → etwas zurück) und dem Anschlag auf diese Hüllkurve;
// Holz von der Form: Klarinette Rechteck (fast nur ungerade Obertöne, wie das zylindrische Rohr), Flöte Dreieck
// (fast reiner Grundton) mit viel Atem, Oboe Sägezahn durch einen Bandpass (der „nasale“ Formant um 1,2 kHz),
// Saxophon Sägezahn und Rechteck mit Resonanz (das Näseln) und Atem.
const BLAESER = k("Bläser", "Bläser (Synth, vierstimmig, wie Abletons Analog): Blechsatz, Trompete, Horn, Saxophon, Klarinette, Flöte, Oboe", [
  ...SYNTH_MODULE(0.12),
], SYNTH_KABEL, ["end", ["vt", "Noten", "ein", "noten"]], [["ra", "pegel"], ["ch", "mix"], ["vib", "tiefe"], ["vt", "anzahl"]], {
  Blechsatz: synth({ fein: 6, x: 0.8, grenze: 350, q: 1, mod: 3.5, fh: { a: 0.07, d: 0.5, s: 0.55, r: 0.25 }, amt: 0.3, spur: 0.8, tonh: 0.006,
    hk: { a: 0.04, d: 0.3, s: 0.9, r: 0.25 }, vib: [5, 0], hp: 110, chorus: [0.5, 0.003, 0.3], end: 0.1 }),
  Trompete: synth({ fein: 3, x: 0.5, grenze: 500, q: 1.3, mod: 3.5, fh: { a: 0.04, d: 0.35, s: 0.6, r: 0.15 }, amt: 0.3, spur: 0.9, tonh: 0.008,
    hk: { a: 0.03, d: 0.2, s: 0.95, r: 0.15 }, vib: [5.6, 0.006], hp: 180, chorus: [0.4, 0.001, 0.1], modus: "mono", end: 0.2,
    atem: 0.02, atemBand: 3000 }),
  Horn: synth({ o2: "triangle", fein: 4, x: 0.6, grenze: 220, q: 0.8, mod: 3, fh: { a: 0.12, d: 0.6, s: 0.5, r: 0.4 }, amt: 0.2, spur: 0.7, tonh: 0.003,
    hk: { a: 0.08, d: 0.4, s: 0.9, r: 0.4 }, vib: [5, 0.003], hp: 70, chorus: [0.4, 0.003, 0.3], end: 0.12 }),
  Saxophon: synth({ o2: "square", fein: 2, x: 0.6, grenze: 700, q: 3, mod: 2.5, fh: { a: 0.05, d: 0.4, s: 0.7, r: 0.15 }, amt: 0.25, spur: 0.7, tonh: 0.004,
    hk: { a: 0.04, d: 0.2, s: 0.95, r: 0.15 }, vib: [4.5, 0.005], hp: 140, chorus: [0.4, 0.001, 0.1], modus: "mono", end: 0.18,
    atem: 0.05, atemBand: 2000 }),
  Klarinette: synth({ o1: "square", o2: "square", fein: 2, x: 0.3, grenze: 1600, q: 0.8, mod: 1.5, fh: { a: 0.06, d: 0.3, s: 0.9, r: 0.1 }, amt: 0.3,
    spur: 0.9, hk: { a: 0.06, d: 0.2, s: 0.95, r: 0.1 }, vib: [5, 0], hp: 120, chorus: [0.4, 0.001, 0.1], modus: "mono", end: 0.16,
    atem: 0.03, atemBand: 2500 }),
  "Flöte": synth({ o1: "triangle", o2: "sine", okt2: 1, fein: 0, x: 0.15, grenze: 3500, q: 0.7, mod: 1, fh: { a: 0.08, d: 0.3, s: 0.9, r: 0.15 }, amt: 0.2,
    spur: 1, hk: { a: 0.09, d: 0.2, s: 0.9, r: 0.15 }, vib: [5.3, 0.006], hp: 200, chorus: [0.4, 0.001, 0.1], modus: "mono", end: 0.28,
    atem: 0.15, atemBand: 3000 }),
  Oboe: synth({ fein: 2, x: 0.3, typ: "bandpass", grenze: 1200, q: 1.4, mod: 1, fh: { a: 0.05, d: 0.3, s: 0.9, r: 0.1 }, amt: 0.2, spur: 0.5,
    hk: { a: 0.05, d: 0.2, s: 0.95, r: 0.1 }, vib: [5, 0.005], hp: 250, chorus: [0.4, 0.001, 0.1], modus: "mono", end: 0.7,
    atem: 0.02, atemBand: 3000 }),
});

// Trommel (Runde 24): Schlagzeug aus Teilen, wie die Drum-Synths in Ableton (DS Kick, DS Snare, DS HH …) oder eine
// 808/909: keine Aufnahmen, alles gerechnet. Ein Takt am Eingang geht in eine Salve (für das Händeklatschen: vier
// schnelle Stöße, wie vier Hände, die nicht ganz gleichzeitig klatschen; sonst ein Stoß), von dort an:
//   Ton       zwei Oszillatoren, deren Tonhöhe eine schnelle Hüllkurve von oben herunterzieht (der „Punch“ einer Kick:
//             eine 808-Kick beginnt etwa zwei Oktaven höher und fällt in 50 ms auf ihren Grundton)
//   Rauschen  durch ein Filter, mit eigener kurzer Hüllkurve (Snare-Teppich, Hi-Hat, Klatschen)
//   Pling     ein angeschlagener Sinus (Clave, Rimshot)
// Ein Preset schaltet aus, was es nicht braucht. Cowbell: zwei Rechtecke bei 540 und 800 Hz, wie in der 808.
const TROMMEL_BASIS = {
  sv: { anzahl: 1, streuung: 0, abstand: 0.011, zufall: 0, beschleunigen: 1, dauer: 0.5 },
  hk: { a: 0.001, d: 0.5, s: 0, r: 0.2 }, hp: { a: 0.001, d: 0.05, s: 0, r: 0.05 }, mp: { art: "0", b: 0, faktor: 2, versatz: 0 },
  os: { frequenz: 50, form: "sine", fmTiefe: 1 }, o2: { frequenz: 80, form: "sine", fmTiefe: 1 },
  fk: { typ: "lowpass", grenze: 3000, resonanz: 0.7, mod: 0 },
  ra: { farbe: "weiss", pegel: 1 }, nf: { typ: "highpass", grenze: 3000, resonanz: 0.7, mod: 0 }, kn: { a: 0.001, d: 0.01, s: 0, r: 0.02 },
  pl: { frequenz: 2500, abklingen: 0.03, steigen: 0, breite: 0, laut: 0.6, wasser: "0" },
  mi: { k1: 1, k2: 0, k3: 0 }, sh: { art: "weich", antrieb: 1, nass: 0, trocken: 1 }, end: { pegel: 0.8 },
};
const tr = (ueber, aus) => ({ werte: Object.fromEntries(Object.entries(TROMMEL_BASIS).map(([id, w]) => [id, { ...w, ...(ueber[id] ?? {}) }])), aus });
const TROMMEL = k("Trommel", "Trommel: Kick 808, Kick 909, Snare, Klatschen, Hi-Hat zu/offen, Tom, Cowbell, Clave, Rimshot (alles gerechnet, Takt am Eingang)", [
  m("sv", "salve"), m("hk", "huellkurve"), m("hp", "huellkurve"), m("mp", "mathe"),
  m("os", "oszillator"), m("o2", "oszillator"), m("vb", "verstaerker", { pegel: 0 }), m("v2", "verstaerker", { pegel: 0 }),
  m("fk", "filter"), m("ra", "rauschen"), m("nf", "filter"), m("kn", "huellkurve"),
  m("vn", "verstaerker", { pegel: 0 }), m("pl", "pling"), m("mi", "mischer"), m("sh", "shaper"),
  m("end", "verstaerker"),
], [
  ["sv", "Erster", "hk", "Auslöser"], ["sv", "Erster", "hp", "Auslöser"], ["sv", "Takt", "kn", "Auslöser"], ["sv", "Erster", "pl", "Takt"],
  ["hp", "aus", "mp", "A"], ["mp", "aus", "os", "Tonhöhe"], ["mp", "aus", "o2", "Tonhöhe"],
  ["os", "aus", "vb", "ein"], ["o2", "aus", "v2", "ein"], ["hk", "aus", "vb", "Steuerung"], ["hk", "aus", "v2", "Steuerung"],
  ["vb", "aus", "fk", "ein"], ["v2", "aus", "fk", "ein"], ["fk", "aus", "mi", "1"],
  ["ra", "aus", "nf", "ein"], ["nf", "aus", "vn", "ein"], ["kn", "aus", "vn", "Steuerung"], ["vn", "aus", "mi", "2"], ["pl", "aus", "mi", "3"],
  ["mi", "aus", "sh", "ein"], ["sh", "aus", "end", "ein"],
], ["end", ["sv", "Takt", "ein", "takt"]], [["os", "frequenz"], ["hk", "d"], ["kn", "d"], ["sh", "antrieb"]], {
  "Kick 808": tr({ hk: { d: 0.9, r: 0.4 }, hp: { d: 0.05 }, mp: { faktor: 2 }, os: { frequenz: 48 }, sh: { antrieb: 1.5, nass: 0.3, trocken: 0.8 } }, ["v2", "vn", "pl"]),
  "Kick 909": tr({ hk: { d: 0.4 }, hp: { d: 0.03 }, mp: { faktor: 2.5 }, os: { frequenz: 55 }, nf: { grenze: 4000 }, kn: { d: 0.006 }, mi: { k1: 1, k2: 0.4 }, sh: { antrieb: 2.5, nass: 0.6, trocken: 0.5 } }, ["v2", "pl"]),
  Snare: tr({ hk: { d: 0.12 }, hp: { d: 0.02 }, mp: { faktor: 0.4 }, os: { frequenz: 185, form: "triangle" }, o2: { frequenz: 330, form: "triangle" }, fk: { grenze: 5000 },
    nf: { typ: "highpass", grenze: 1500 }, kn: { d: 0.18, r: 0.1 }, mi: { k1: 0.4, k2: 0.6 } }, ["pl"]),
  Klatschen: tr({ sv: { anzahl: 4, abstand: 0.011, zufall: 0.3 }, nf: { typ: "bandpass", grenze: 1100, resonanz: 1.5 }, kn: { d: 0.05, r: 0.15 }, mi: { k1: 0, k2: 1.5 }, end: { pegel: 1 } }, ["vb", "v2", "pl"]),
  "Hi-Hat zu": tr({ nf: { typ: "highpass", grenze: 7000 }, kn: { d: 0.04, r: 0.03 }, mi: { k1: 0, k2: 0.8 } }, ["vb", "v2", "pl"]),
  "Hi-Hat offen": tr({ nf: { typ: "highpass", grenze: 6500 }, kn: { d: 0.4, r: 0.2 }, mi: { k1: 0, k2: 0.7 } }, ["vb", "v2", "pl"]),
  Tom: tr({ hk: { d: 0.45 }, hp: { d: 0.12 }, mp: { faktor: 0.6 }, os: { frequenz: 110 }, nf: { grenze: 2500 }, kn: { d: 0.02 }, mi: { k1: 1, k2: 0.15 } }, ["v2", "pl"]),
  Cowbell: tr({ hk: { d: 0.3 }, mp: { faktor: 0 }, os: { frequenz: 540, form: "square" }, o2: { frequenz: 800, form: "square" }, fk: { typ: "bandpass", grenze: 2600, resonanz: 1.2 }, mi: { k1: 0.6 } }, ["vn", "pl"]),
  Clave: tr({ pl: { frequenz: 2500, abklingen: 0.025, laut: 1 }, mi: { k1: 0, k2: 0, k3: 1 } }, ["vb", "v2", "vn"]),
  Rimshot: tr({ pl: { frequenz: 1700, abklingen: 0.012 }, nf: { grenze: 2500 }, kn: { d: 0.01 }, mi: { k1: 0, k2: 0.5, k3: 1 } }, ["vb", "v2"]),
});

// Tasten (vierstimmig): der Verteiler gibt jede Note an eine von vier gleichen Stimmen. Jede Stimme: zwei Oszillatoren
// (o1 klingt; o2 kann o1 in der Frequenz modulieren, FM, über m: E-Piano; oder selbst mitklingen, über x: Orgel,
// Harmonium, Akkordeon mit verstimmtem zweitem Ton), eine Hüllkurve, ein Verstärker.
function stimme(i) {
  return {
    module: [m(`o1${i}`, "oszillator"), m(`o2${i}`, "oszillator"), m(`m${i}`, "verstaerker", { pegel: 0 }), m(`x${i}`, "verstaerker"), m(`h${i}`, "huellkurve"), m(`v${i}`, "verstaerker", { pegel: 0 })],
    kabel: [
      ["vt", `Ton ${i}`, `o1${i}`, "Tonhöhe"], ["vt", `Ton ${i}`, `o2${i}`, "Tonhöhe"], ["vt", `Takt ${i}`, `h${i}`, "Auslöser"],
      [`o2${i}`, "aus", `m${i}`, "ein"], [`h${i}`, "aus", `m${i}`, "Steuerung"], [`m${i}`, "aus", `o1${i}`, "FM"],
      [`o2${i}`, "aus", `x${i}`, "ein"], [`o1${i}`, "aus", `v${i}`, "ein"], [`x${i}`, "aus", `v${i}`, "ein"], [`h${i}`, "aus", `v${i}`, "Steuerung"], [`v${i}`, "aus", "lp", "ein"],
    ],
  };
}
const st = [1, 2, 3, 4].map(stimme);
const jede = (f) => Object.assign({}, ...[1, 2, 3, 4].map((i) => f(i)));
const tasten = (o1, o2, x, fm, h) => jede((i) => ({ [`o1${i}`]: { ...o1, fmTiefe: fm }, [`o2${i}`]: o2, [`x${i}`]: { pegel: x }, [`h${i}`]: h }));
const TASTEN = k("Tasten", "Tasten (vierstimmig über den Verteiler): E-Piano (FM), Orgel, Harmonium, Akkordeon, Cembalo", [
  m("vt", "verteiler"), ...st.flatMap((s) => s.module), m("lp", "filter"), m("ch", "chorus"), m("end", "verstaerker", { pegel: 0.18 }),
], [...st.flatMap((s) => s.kabel), ["lp", "aus", "ch", "ein"], ["ch", "aus", "end", "ein"]],
["end", ["vt", "Noten", "ein", "noten"]], [["lp", "grenze"], ["ch", "mix"], ["vt", "anzahl"]], {
  "E-Piano": { werte: { ...tasten({ frequenz: 261.63, form: "sine" }, { frequenz: 261.63, form: "sine" }, 0, 600, { a: 0.002, d: 1.5, s: 0.2, r: 0.4 }), lp: { typ: "lowpass", grenze: 5000, resonanz: 0.7, mod: 0 }, ch: { mix: 0.4 } } },
  Orgel: { werte: { ...tasten({ frequenz: 261.63, form: "sine" }, { frequenz: 523.25, form: "sine" }, 0.6, 1, { a: 0.005, d: 0.01, s: 1, r: 0.05 }), lp: { typ: "lowpass", grenze: 6000, resonanz: 0.7, mod: 0 }, ch: { mix: 0.6 } } },
  Harmonium: { werte: { ...tasten({ frequenz: 261.63, form: "sawtooth" }, { frequenz: 262.54, form: "sawtooth" }, 0.8, 1, { a: 0.08, d: 0.1, s: 1, r: 0.2 }), lp: { typ: "lowpass", grenze: 1800, resonanz: 1, mod: 0 }, ch: { mix: 0.2 } } },
  Akkordeon: { werte: { ...tasten({ frequenz: 261.63, form: "square" }, { frequenz: 263.5, form: "square" }, 1, 1, { a: 0.03, d: 0.1, s: 0.95, r: 0.1 }), lp: { typ: "lowpass", grenze: 2500, resonanz: 0.8, mod: 0 }, ch: { mix: 0.2 } } },
  Cembalo: { werte: { ...tasten({ frequenz: 261.63, form: "sawtooth" }, { frequenz: 523.25, form: "square" }, 0.5, 1, { a: 0.001, d: 0.8, s: 0, r: 0.3 }), lp: { typ: "lowpass", grenze: 6000, resonanz: 0.7, mod: 0 }, ch: { mix: 0.1 } } },
});

// Wavetable-Synth (Runde 24), wie Abletons „Wavetable“: vier Stimmen über den Verteiler, je ein Wavetable-Oszillator
// (acht Frames von Sinus bis Glas, Position überblendet), eine Hüllkurve, ein Verstärker. Gemeinsam: ein LFO, der
// die Position aller vier Stimmen langsam durch die Tabelle schiebt (das „Wandern“ im Klang, das Wavetable-Synths
// ausmacht), ein Filter, dessen Grenze ein zweiter LFO bewegt, Chorus und Hall.
function wtStimme(i) {
  return {
    module: [m(`w${i}`, "wavetable"), m(`h${i}`, "huellkurve"), m(`v${i}`, "verstaerker", { pegel: 0 })],
    kabel: [["vt", `Ton ${i}`, `w${i}`, "Tonhöhe"], ["vt", `Takt ${i}`, `h${i}`, "Auslöser"], ["lp", "aus", `w${i}`, "Position"],
      [`w${i}`, "aus", `v${i}`, "ein"], [`h${i}`, "aus", `v${i}`, "Steuerung"], [`v${i}`, "aus", "fi", "ein"]],
  };
}
const wst = [1, 2, 3, 4].map(wtStimme);
const wtJede = (wt, h) => Object.assign({}, ...[1, 2, 3, 4].map((i) => ({ [`w${i}`]: wt, [`h${i}`]: h })));
const WAVETABLE = k("Wavetable-Synth", "Wavetable-Synth (vierstimmig): Fläche, Lead, Bass, Pluck, Supersaw, Glas, Stimme", [
  m("vt", "verteiler"), m("lp", "lfo", { form: "triangle" }), m("lf", "lfo", { form: "sine" }), ...wst.flatMap((x) => x.module),
  m("fi", "filter"), m("ch", "chorus"), m("end", "verstaerker", { pegel: 0.5 }),
], [...wst.flatMap((x) => x.kabel), ["lf", "aus", "fi", "Grenze"], ["fi", "aus", "ch", "ein"], ["ch", "aus", "end", "ein"]],
["end", ["vt", "Noten", "ein", "noten"]], [["w1", "position"], ["fi", "grenze"], ["lp", "tiefe"], ["h1", "r"], ["vt", "anzahl"]], {
  "Fläche": { werte: { end: { pegel: 0.5 }, ...wtJede({ frequenz: 261.63, position: 0.3, verstimmen: 18, stimmen: 2 }, { a: 1.2, d: 1, s: 0.8, r: 2.5 }), lp: { tempo: 0.07, tiefe: 0.25 }, lf: { tempo: 0.11, tiefe: 0.3 },
    fi: { typ: "lowpass", grenze: 1800, resonanz: 1, mod: 1 }, ch: { mix: 0.5 } } },
  Lead: { werte: { end: { pegel: 0.6 }, ...wtJede({ frequenz: 261.63, position: 0.28, verstimmen: 8, stimmen: 2 }, { a: 0.005, d: 0.3, s: 0.7, r: 0.2 }), lp: { tempo: 5, tiefe: 0.02 }, lf: { tempo: 0.5, tiefe: 0 },
    fi: { typ: "lowpass", grenze: 4000, resonanz: 3, mod: 1 }, ch: { mix: 0.2 } } },
  Bass: { werte: { end: { pegel: 0.5 }, ...wtJede({ frequenz: 261.63, position: 0.43, verstimmen: 4, stimmen: 2 }, { a: 0.003, d: 0.4, s: 0.5, r: 0.1 }), lp: { tempo: 0.2, tiefe: 0 }, lf: { tempo: 0.2, tiefe: 0 },
    fi: { typ: "lowpass", grenze: 700, resonanz: 4, mod: 1 }, ch: { mix: 0 } } },
  Pluck: { werte: { end: { pegel: 1 }, ...wtJede({ frequenz: 261.63, position: 0.6, verstimmen: 5, stimmen: 2 }, { a: 0.002, d: 0.35, s: 0, r: 0.3 }), lp: { tempo: 0.3, tiefe: 0.1 }, lf: { tempo: 0.2, tiefe: 0 },
    fi: { typ: "lowpass", grenze: 3000, resonanz: 2, mod: 1 }, ch: { mix: 0.3 } } },
  // Wobble: ein schneller LFO (4 Hz) an der Filtergrenze und ein zweiter an der Position: der Bass „spricht“ (Dubstep).
  // Ausgänge an Knöpfen: hier hängen beide LFOs an Eingängen, die Knöpfe bewegen (Grenze, Position)
  Wobble: { werte: { end: { pegel: 0.6 }, ...wtJede({ frequenz: 261.63, position: 0.35, verstimmen: 12, stimmen: 3 }, { a: 0.005, d: 0.3, s: 0.9, r: 0.15 }), lp: { tempo: 2, tiefe: 0.3 }, lf: { tempo: 4, tiefe: 1 },
    fi: { typ: "lowpass", grenze: 500, resonanz: 6, mod: 2.5 }, ch: { mix: 0 } } },
  // Supersaw: sieben Sägezähne, ±30 Cent (die Trance-Fläche der späten 90er)
  Supersaw: { werte: { end: { pegel: 0.45 }, ...wtJede({ frequenz: 261.63, position: 0.2857, verstimmen: 30, stimmen: 7 }, { a: 0.02, d: 0.5, s: 0.85, r: 0.6 }), lp: { tempo: 0.1, tiefe: 0 }, lf: { tempo: 0.15, tiefe: 0.15 },
    fi: { typ: "lowpass", grenze: 6000, resonanz: 0.8, mod: 1 }, ch: { mix: 0.4 } } },
  Glas: { werte: { end: { pegel: 0.5 }, ...wtJede({ frequenz: 261.63, position: 1, verstimmen: 6, stimmen: 2 }, { a: 0.01, d: 1.5, s: 0.2, r: 2 }), lp: { tempo: 0.1, tiefe: 0.05 }, lf: { tempo: 0.2, tiefe: 0 },
    fi: { typ: "lowpass", grenze: 8000, resonanz: 0.7, mod: 1 }, ch: { mix: 0.4 } } },
  Stimme: { werte: { end: { pegel: 1 }, ...wtJede({ frequenz: 261.63, position: 0.78, verstimmen: 10, stimmen: 2 }, { a: 0.3, d: 0.5, s: 0.8, r: 1 }), lp: { tempo: 0.15, tiefe: 0.08 }, lf: { tempo: 0.2, tiefe: 0 },
    fi: { typ: "lowpass", grenze: 3500, resonanz: 0.7, mod: 1 }, ch: { mix: 0.4 } } },
});

// Glitzer (Runde 27): Funken, Sternenstaub, Kristall. Viele kurze, hohe Sinustöne (Pling) zu zufälligen Zeiten, jeder
// auf zufälliger Höhe (Zufall „Stufen“ springt bei jedem Takt) und an zufälligem Ort im Stereobild (Breite 1). Ein
// Echo verteilt sie weiter. Warum das glitzert: das Ohr hört viele kurze, unregelmäßige, hohe Ereignisse wie Licht,
// das an Kanten aufblitzt; ein „Steigen“ lässt jeden Funken kurz nach oben zischen.
const GLITZER = k("Glitzer", "Glitzer: Funken, Sternenstaub, Kristall (viele kurze hohe Töne, zufällig in Zeit, Höhe und Raum)", [
  m("zg", "zufallsgeber", { regel: 0, dauer: 0.01 }), m("tz", "zufall", { art: "stufen", zeit: 300 }), m("pl", "pling", { wasser: "0", breite: 1 }),
  m("ec", "echo"), m("end", "verstaerker", { pegel: 0.8 }),
], [["zg", "Takt", "tz", "Takt"], ["zg", "Takt", "pl", "Takt"], ["tz", "aus", "pl", "Tonhöhe"], ["pl", "aus", "ec", "ein"], ["ec", "aus", "end", "ein"]],
["end", ["zg", "Dichte", "ein", "ton"]], [["zg", "rate"], ["pl", "frequenz"], ["pl", "abklingen"], ["ec", "nass"]], {
  Funken: { werte: { zg: { rate: 900 }, tz: { staerke: 1.2, mitte: 0.4 }, pl: { frequenz: 3500, abklingen: 0.03, steigen: 0.6, laut: 0.25 }, ec: { zeit: 0.19, rueck: 0.35, nass: 0.35 } } },
  Sternenstaub: { werte: { zg: { rate: 260 }, tz: { staerke: 1, mitte: 0.5 }, pl: { frequenz: 2600, abklingen: 0.35, steigen: 0, laut: 0.18 }, ec: { zeit: 0.42, rueck: 0.6, nass: 0.5 } } },
  Kristall: { werte: { zg: { rate: 80 }, tz: { staerke: 0.8, mitte: 0.6 }, pl: { frequenz: 1800, abklingen: 1.2, steigen: 0, laut: 0.2 }, ec: { zeit: 0.6, rueck: 0.5, nass: 0.45 } } },
});

// Schlegel (Runde 28, wie Abletons „Collision“): angeschlagene Körper, gespielt mit Noten. Modalsynthese wie die Glocke:
// jeder Körper schwingt in ein paar Eigenschwingungen (Moden), jede ein abklingender Sinus (Pling). Was den Klang
// macht, sind ihre Verhältnisse. Ein frei schwingender Stab hat Moden bei 1 : 2,76 : 5,40 (krumm, metallisch). Beim
// Marimba-Stab wird die Unterseite ausgehöhlt, bis daraus 1 : 4 : 10 wird (zwei Oktaven, dann noch gut drei weiter):
// darum klingt sie rund und „gestimmt“. Xylophon: 1 : 3 : 6 (die Duodezime, hell und hart). Vibraphon: wie Marimba,
// aus Metall, länger, dazu ein Tremolo (ein LFO an der Lautstärke, wie die drehenden Scheiben in den Röhren).
// Kalimba: Metallzungen, fast nur Grundton, ein leiser krummer Oberton.
const schlegel = (verh, zeiten, laut) => Object.fromEntries(verh.map((v, i) => [`p${i + 1}`, { frequenz: 261.63 * v, abklingen: zeiten[i], laut: laut[i], breite: 0.3, steigen: 0, wasser: "0" }]));
// Runde 29: mehrstimmig. Die Noten gehen direkt in die Pling (jede Note ein Anschlag auf ihrer Höhe), nicht mehr über
// „Noten → Ton“ (das kennt nur EINE Tonhöhe, ein Akkord wurde zu einer Note). Vorn reicht „Transponieren“ (0 Halbtöne)
// die Noten an alle drei Pling weiter: eine Gruppe hat nur einen Eingang „Noten“ nach außen.
const SCHLEGEL = k("Schlegel", "Schlegel (wie Collision): Marimba, Vibraphon, Xylophon, Kalimba, freier Stab (Modalsynthese, mehrstimmig, Noten am Eingang)", [
  m("nd", "transponieren"), m("p1", "pling"), m("p2", "pling"), m("p3", "pling"), m("tr", "lfo", { form: "sine" }), m("vc", "verstaerker"), m("end", "verstaerker", { pegel: 0.65 }),
], [
  ["nd", "Noten", "p1", "Noten"], ["nd", "Noten", "p2", "Noten"], ["nd", "Noten", "p3", "Noten"],
  ["p1", "aus", "vc", "ein"], ["p2", "aus", "vc", "ein"], ["p3", "aus", "vc", "ein"], ["tr", "aus", "vc", "Steuerung"], ["vc", "aus", "end", "ein"]],
["end", ["nd", "Noten", "ein", "noten"]], [["p1", "abklingen"], ["p2", "laut"], ["nd", "halbtoene"]], {
  Marimba: { werte: { ...schlegel([1, 4, 10], [0.6, 0.12, 0.04], [0.5, 0.15, 0.06]), vc: { pegel: 1 }, tr: { tempo: 5, tiefe: 0 } } },
  Vibraphon: { werte: { ...schlegel([1, 4, 10], [2.5, 0.6, 0.2], [0.45, 0.12, 0.05]), vc: { pegel: 0.7 }, tr: { tempo: 5.5, tiefe: 0.3 } } },
  Xylophon: { werte: { ...schlegel([1, 3, 6], [0.25, 0.08, 0.03], [0.45, 0.2, 0.08]), vc: { pegel: 1 }, tr: { tempo: 5, tiefe: 0 } } },
  Kalimba: { werte: { ...schlegel([1, 5.9, 12.1], [0.9, 0.08, 0.02], [0.55, 0.06, 0.03]), vc: { pegel: 1 }, tr: { tempo: 5, tiefe: 0 } } },
  "freier Stab": { werte: { ...schlegel([1, 2.76, 5.4], [1.5, 0.8, 0.4], [0.4, 0.25, 0.15]), vc: { pegel: 1 }, tr: { tempo: 5, tiefe: 0 } } },
});

// Drift (Runde 29, wie Abletons „Drift“): ein einfacher analoger Synth, vierstimmig. Was ihn „analog“ macht: keine
// zwei Stimmen sind gleich. Bei echten Analog-Synths wandern die Oszillatoren mit der Temperatur ein paar Cent hin
// und her; hier bekommt jede Stimme einen eigenen Zufall (Spaziergang, sehr klein) an die Tonhöhe. Ein Akkord
// schwebt dadurch leicht, wie bei einem Juno oder Prophet. Dazu Filter mit Hüllkurve-artigem LFO, Chorus.
function driftStimme(i) {
  return {
    module: [m(`o${i}`, "oszillator"), m(`d${i}`, "zufall", { art: "spaziergang", mitte: 0 }), m(`h${i}`, "huellkurve"), m(`v${i}`, "verstaerker", { pegel: 0 })],
    kabel: [["vt", `Ton ${i}`, `o${i}`, "Tonhöhe"], [`d${i}`, "aus", `o${i}`, "Tonhöhe"], ["vt", `Takt ${i}`, `h${i}`, "Auslöser"],
      [`o${i}`, "aus", `v${i}`, "ein"], [`h${i}`, "aus", `v${i}`, "Steuerung"], [`v${i}`, "aus", "fi", "ein"]],
  };
}
const dst = [1, 2, 3, 4].map(driftStimme);
const driftJede = (o, d, h) => Object.assign({}, ...[1, 2, 3, 4].map((i) => ({ [`o${i}`]: o, [`d${i}`]: { ...d, zeit: d.zeit * (0.8 + 0.1 * i) }, [`h${i}`]: h })));
const DRIFT = k("Drift", "Drift (wie Abletons Drift): analoger Synth, vierstimmig, jede Stimme wandert ein wenig: Fläche, Bass, Keys, Lead", [
  m("vt", "verteiler"), ...dst.flatMap((x) => x.module), m("lf", "lfo", { form: "sine" }), m("fi", "filter"), m("ch", "chorus"), m("end", "verstaerker", { pegel: 0.3 }),
], [...dst.flatMap((x) => x.kabel), ["lf", "aus", "fi", "Grenze"], ["fi", "aus", "ch", "ein"], ["ch", "aus", "end", "ein"]],
["end", ["vt", "Noten", "ein", "noten"]], [["fi", "grenze"], ["fi", "resonanz"], ["d1", "staerke"], ["lf", "tiefe"], ["vt", "anzahl"]], {
  "Fläche": { werte: { end: { pegel: 0.3 }, ...driftJede({ frequenz: 261.63, form: "sawtooth", fmTiefe: 1 }, { zeit: 3, staerke: 0.006 }, { a: 0.8, d: 1, s: 0.8, r: 1.5 }), lf: { tempo: 0.2, tiefe: 0.4 },
    fi: { typ: "lowpass", grenze: 1400, resonanz: 1.5, mod: 1.5 }, ch: { mix: 0.5 } } },
  Bass: { werte: { end: { pegel: 0.2 }, ...driftJede({ frequenz: 261.63, form: "square", fmTiefe: 1 }, { zeit: 2, staerke: 0.003 }, { a: 0.003, d: 0.3, s: 0.6, r: 0.1 }), lf: { tempo: 0.1, tiefe: 0 },
    fi: { typ: "lowpass", grenze: 600, resonanz: 3, mod: 1 }, ch: { mix: 0 } } },
  Keys: { werte: { end: { pegel: 0.3 }, ...driftJede({ frequenz: 261.63, form: "triangle", fmTiefe: 1 }, { zeit: 2, staerke: 0.004 }, { a: 0.005, d: 0.8, s: 0.3, r: 0.4 }), lf: { tempo: 4, tiefe: 0.05 },
    fi: { typ: "lowpass", grenze: 3000, resonanz: 1, mod: 1 }, ch: { mix: 0.35 } } },
  Lead: { werte: { end: { pegel: 0.22 }, ...driftJede({ frequenz: 261.63, form: "sawtooth", fmTiefe: 1 }, { zeit: 1, staerke: 0.004 }, { a: 0.01, d: 0.4, s: 0.7, r: 0.2 }), lf: { tempo: 5.5, tiefe: 0.1 },
    fi: { typ: "lowpass", grenze: 2500, resonanz: 4, mod: 1 }, ch: { mix: 0.2 } } },
});

// Meld (Runde 30, wie Abletons „Meld“): zwei Klangquellen je Stimme, die sich gegenseitig beeinflussen. Quelle A ist
// ein Oszillator, Quelle B ein Wavetable. B moduliert A in der Frequenz (FM, über den Verstärker f, dessen Menge die
// Hüllkurve mitnimmt: beim Anschlag viel FM = hell, metallisch, dann weniger), und B kann außerdem selbst mitklingen
// (Verstärker x). Steht B auf einem krummen Verhältnis zu A (3,5 oder √2), entstehen unharmonische Obertöne: Glocke,
// Metall. Ein LFO schiebt die Position von B durch die Tabelle: der Klang verändert sich, während er klingt.
function meldStimme(i) {
  return {
    module: [m(`a${i}`, "oszillator"), m(`b${i}`, "wavetable"), m(`f${i}`, "verstaerker", { pegel: 0 }), m(`x${i}`, "verstaerker"), m(`h${i}`, "huellkurve"), m(`v${i}`, "verstaerker", { pegel: 0 })],
    kabel: [["vt", `Ton ${i}`, `a${i}`, "Tonhöhe"], ["vt", `Ton ${i}`, `b${i}`, "Tonhöhe"], ["vt", `Takt ${i}`, `h${i}`, "Auslöser"], ["lp", "aus", `b${i}`, "Position"],
      [`b${i}`, "aus", `f${i}`, "ein"], [`h${i}`, "aus", `f${i}`, "Steuerung"], [`f${i}`, "aus", `a${i}`, "FM"],
      [`a${i}`, "aus", `v${i}`, "ein"], [`b${i}`, "aus", `x${i}`, "ein"], [`x${i}`, "aus", `v${i}`, "ein"], [`h${i}`, "aus", `v${i}`, "Steuerung"], [`v${i}`, "aus", "fi", "ein"]],
  };
}
const mst = [1, 2, 3, 4].map(meldStimme);
const meldJede = (a, b, fm, mix, h) => Object.assign({}, ...[1, 2, 3, 4].map((i) => ({ [`a${i}`]: { frequenz: 261.63, ...a, fmTiefe: fm }, [`b${i}`]: { stimmen: 1, verstimmen: 0, pegel: 0.5, ...b }, [`x${i}`]: { pegel: mix }, [`h${i}`]: h })));
const MELD = k("Meld", "Meld (wie Abletons Meld): zwei Quellen je Stimme, B moduliert A (FM) und klingt mit: Glocke, Metall, Wachsen, FM-Pluck", [
  m("vt", "verteiler"), ...mst.flatMap((x) => x.module), m("lp", "lfo", { form: "triangle" }), m("fi", "filter"), m("ch", "chorus"), m("end", "verstaerker", { pegel: 0.25 }),
], [...mst.flatMap((x) => x.kabel), ["fi", "aus", "ch", "ein"], ["ch", "aus", "end", "ein"]],
["end", ["vt", "Noten", "ein", "noten"]], [["a1", "fmTiefe"], ["x1", "pegel"], ["lp", "tiefe"], ["fi", "grenze"], ["vt", "anzahl"]], {
  // Glocke: B eine Sinuswelle auf 3,5-facher Frequenz, starke FM beim Anschlag (John Chowning, 1973: FM-Glocken)
  "FM-Glocke": { werte: { ...meldJede({ form: "sine" }, { frequenz: 261.63 * 3.5, position: 0, pegel: 1 }, 2000, 0, { a: 0.002, d: 2.5, s: 0, r: 1.5 }), lp: { tempo: 0.1, tiefe: 0 },
    fi: { typ: "lowpass", grenze: 9000, resonanz: 0.7, mod: 0 }, ch: { mix: 0.2 } } },
  Metall: { werte: { ...meldJede({ form: "sine" }, { frequenz: 261.63 * 1.414, position: 1, pegel: 1 }, 1500, 0.2, { a: 0.005, d: 1.2, s: 0.2, r: 0.8 }), lp: { tempo: 0.3, tiefe: 0.1 },
    fi: { typ: "lowpass", grenze: 7000, resonanz: 1, mod: 0 }, ch: { mix: 0.3 } } },
  Wachsen: { werte: { ...meldJede({ form: "triangle" }, { frequenz: 261.63 * 2, position: 0.75 }, 150, 0.6, { a: 1.5, d: 1, s: 0.8, r: 2 }), lp: { tempo: 0.08, tiefe: 0.3 },
    fi: { typ: "lowpass", grenze: 3000, resonanz: 1, mod: 0 }, ch: { mix: 0.5 } } },
  "FM-Pluck": { werte: { ...meldJede({ form: "sine" }, { frequenz: 261.63 * 2, position: 0, pegel: 1 }, 2000, 0, { a: 0.001, d: 0.3, s: 0, r: 0.2 }), lp: { tempo: 0.2, tiefe: 0 },
    fi: { typ: "lowpass", grenze: 6000, resonanz: 0.7, mod: 0 }, ch: { mix: 0.1 } } },
});

// Glitzer-Instrument (Runde 35): Glitzer, gespielt mit Noten. Jede Note ist ein heller Anschlag (Pling p1, wie eine
// Spieluhr oder Celesta), dazu derselbe Ton höher (p2 über „Transponieren“), und SOLANGE die Note gehalten wird,
// sprühen Funken um sie herum: ein Zufallsgeber, den das Gate der Note auf- und zudreht (Mathe: Gate · 2 − 1 an die
// Dichte, also −1 = nichts, wenn keine Note klingt), spielt kurze Plings auf der Höhe der Note plus einem zufälligen
// Sprung (Zufall Stufen, auf Oktaven oder Quinten gerundet: Mathe „runden“). So interpretiert es eine Melodie:
// die Töne bleiben erkennbar, das Glitzern liegt darüber.
const GLITZER_INSTRUMENT = k("Glitzer-Instrument", "Glitzer-Instrument: Noten werden zu Anschlag + Funken um den Ton (Sternenstaub, Spieluhr, Eiskristall, Funkenregen)", [
  m("nd", "transponieren"), m("p1", "pling", { wasser: "0", steigen: 0 }), m("t2", "transponieren"), m("p2", "pling", { wasser: "0", steigen: 0 }),
  m("nz", "notenZuTon"), m("mg", "mathe", { art: "0", b: 0, faktor: 2, versatz: -1 }), m("zg", "zufallsgeber", { regel: 0, dauer: 0.01 }), m("tz", "zufall", { art: "stufen", zeit: 300, mitte: 0 }),
  m("qz", "mathe", { art: "9", faktor: 1, versatz: 0 }), m("mx", "mathe", { art: "0", b: 0, faktor: 1, versatz: 0 }), m("p3", "pling", { wasser: "0", breite: 1 }), m("ec", "echo"),
  m("end", "verstaerker", { pegel: 0.8 }),
], [
  ["nd", "Noten", "p1", "Noten"], ["nd", "Noten", "t2", "Noten"], ["t2", "Noten", "p2", "Noten"], ["nd", "Noten", "nz", "Noten"],
  ["nz", "Gate", "mg", "A"], ["mg", "aus", "zg", "Dichte"], ["zg", "Takt", "tz", "Takt"], ["zg", "Takt", "p3", "Takt"],
  ["tz", "aus", "qz", "A"], ["nz", "Tonhöhe", "mx", "A"], ["qz", "aus", "mx", "B"], ["mx", "aus", "p3", "Tonhöhe"],
  ["p1", "aus", "ec", "ein"], ["p2", "aus", "ec", "ein"], ["p3", "aus", "ec", "ein"], ["ec", "aus", "end", "ein"],
], ["end", ["nd", "Noten", "ein", "noten"]], [["zg", "rate"], ["tz", "staerke"], ["p3", "abklingen"], ["ec", "nass"]], {
  Sternenstaub: { werte: {
    p1: { frequenz: 261.63, abklingen: 0.8, laut: 0.35, breite: 0.2 }, t2: { halbtoene: 12 }, p2: { frequenz: 261.63, abklingen: 0.25, laut: 0.15, breite: 0.6 },
    zg: { rate: 420 }, tz: { staerke: 1.5 }, qz: { b: 1 }, p3: { frequenz: 523.25, abklingen: 0.12, laut: 0.1, steigen: 0 }, ec: { zeit: 0.3, rueck: 0.5, nass: 0.4 } } },
  Spieluhr: { werte: {
    p1: { frequenz: 523.25, abklingen: 1.5, laut: 0.4, breite: 0.1 }, t2: { halbtoene: 24 }, p2: { frequenz: 261.63, abklingen: 0.15, laut: 0.08, breite: 0.3 },
    zg: { rate: 40 }, tz: { staerke: 1 }, qz: { b: 1 }, p3: { frequenz: 1046.5, abklingen: 0.3, laut: 0.06, steigen: 0 }, ec: { zeit: 0.25, rueck: 0.25, nass: 0.2 } } },
  Eiskristall: { werte: {
    p1: { frequenz: 261.63, abklingen: 2, laut: 0.3, breite: 0.3 }, t2: { halbtoene: 19 }, p2: { frequenz: 261.63, abklingen: 0.6, laut: 0.12, breite: 0.8 },
    zg: { rate: 200 }, tz: { staerke: 1.2 }, qz: { b: 0.5833 }, p3: { frequenz: 523.25, abklingen: 0.35, laut: 0.1, steigen: 0 }, ec: { zeit: 0.55, rueck: 0.6, nass: 0.5 } } },
  Funkenregen: { werte: {
    p1: { frequenz: 261.63, abklingen: 0.4, laut: 0.3, breite: 0.2 }, t2: { halbtoene: 12 }, p2: { frequenz: 261.63, abklingen: 0.1, laut: 0.1, breite: 0.5 },
    zg: { rate: 1500 }, tz: { staerke: 2 }, qz: { b: 0.01 }, p3: { frequenz: 1046.5, abklingen: 0.03, laut: 0.12, steigen: 0.5 }, ec: { zeit: 0.19, rueck: 0.35, nass: 0.3 } } },
});

// ---------- Runde 37: unheimliche Gruppen ----------
// Unterton-Stimme: Noten → Grundton eines Unterton-Oszillators (Mixtur-Trautonium), ein Bandpass formt eine Stimme
// daraus, eine Hüllkurve gibt Atem, der Endloshall den Raum. Glide: die Töne gleiten wie auf Salas Saitenmanual.
const UNTERTON_STIMME = k("Unterton-Stimme", "Unterton-Stimme: Mixtur-Trautonium (Untertöne f/2, f/3 …): Die Vögel, Orgel der Tiefe, Sirene (Noten am Eingang)", [
  m("nz", "notenZuTon"), m("gl", "glide", { zeit: 0.08 }), m("ut", "unterton", { frequenz: 261.63 }), m("bp", "filter", { typ: "bandpass", grenze: 2500, resonanz: 3, mod: 0 }),
  m("hk", "huellkurve"), m("vc", "verstaerker", { pegel: 0 }), m("eh", "endloshall", { mix: 0.25, nachhall: 3 }), m("end", "verstaerker", { pegel: 1.3 }),
], [
  ["nz", "Tonhöhe", "gl", "ein"], ["gl", "aus", "ut", "Tonhöhe"], ["ut", "aus", "bp", "ein"], ["bp", "aus", "vc", "ein"],
  ["nz", "Takt", "hk", "Auslöser"], ["hk", "aus", "vc", "Steuerung"], ["vc", "aus", "eh", "ein"], ["eh", "aus", "end", "ein"],
], ["end", ["nz", "Noten", "ein", "noten"]], [["ut", "n2"], ["bp", "grenze"], ["eh", "mix"], ["gl", "zeit"]], {
  "Die Vögel": { werte: {
    // Runde 39: Mit dem reparierten Glide stimmen die Töne jetzt; vorher lagen sie bis zu einer Oktave zu hoch und
    // damit näher am Bandpass. Darum steht der Vogel-Formant jetzt tiefer (1,4 kHz statt 2,5 kHz) und breiter.
    gl: { zeit: 0.08 }, ut: { n1: 3, n2: 5, n3: 7, n4: 11, p0: 0.3, p1: 0.5, p2: 0.4, p3: 0.3, p4: 0.2, puls: 0 },
    bp: { typ: "bandpass", grenze: 1400, resonanz: 0.9 }, hk: { a: 0.005, d: 0.15, s: 0.2, r: 0.2 }, eh: { mix: 0.25, nachhall: 3, groesse: 0.8 } } },
  "Orgel der Tiefe": { werte: {
    gl: { zeit: 0.02 }, ut: { n1: 2, n2: 3, n3: 4, n4: 6, p0: 0.5, p1: 0.5, p2: 0.4, p3: 0.3, p4: 0.2, puls: 0.5 },
    bp: { typ: "lowpass", grenze: 1200, resonanz: 1 }, hk: { a: 0.3, d: 1, s: 0.8, r: 2 }, eh: { mix: 0.5, nachhall: 12, groesse: 2 } } },
  Sirene: { werte: {
    gl: { zeit: 0.6 }, ut: { n1: 2, n2: 5, n3: 9, n4: 13, p0: 0.4, p1: 0.4, p2: 0.3, p3: 0.2, p4: 0.1, puls: 0.2 },
    bp: { typ: "bandpass", grenze: 900, resonanz: 2.5 }, hk: { a: 0.5, d: 0.5, s: 1, r: 3 }, eh: { mix: 0.4, nachhall: 8, groesse: 1.5 } } },
});

// Metall gestrichen: Noten geben die Höhe, die Hüllkurve den Bogendruck. Kurze Hüllkurve = angeschlagen.
const METALL_GESTRICHEN = k("Metall gestrichen", "Metall gestrichen: Waterphone, singende Säge, Klangschale, Stab angeschlagen (Resonatoren, dauernd angeregt; Noten am Eingang)", [
  m("nz", "notenZuTon"), m("mt", "metall", { druck: 0, frequenz: 261.63 }), m("hk", "huellkurve"), m("eh", "endloshall", { mix: 0.35, nachhall: 6 }),
  m("end", "verstaerker", { pegel: 0.45 }),
], [
  ["nz", "Tonhöhe", "mt", "Tonhöhe"], ["nz", "Takt", "hk", "Auslöser"], ["hk", "aus", "mt", "Druck"], ["mt", "aus", "eh", "ein"], ["eh", "aus", "end", "ein"],
], ["end", ["nz", "Noten", "ein", "noten"]], [["mt", "wasser"], ["mt", "rauheit"], ["eh", "mix"]], {
  Waterphone: { werte: { mt: { material: "waterphone", wasser: 0.8, rauheit: 0.6, abklingen: 6, druck: 0 }, hk: { a: 0.4, d: 2, s: 0.6, r: 3 }, eh: { mix: 0.45, nachhall: 10 } } },
  "Singende Säge": { werte: { mt: { material: "stab", wasser: 0.35, rauheit: 0.1, abklingen: 2, druck: 0 }, hk: { a: 0.3, d: 0.5, s: 0.8, r: 1.5 }, eh: { mix: 0.3, nachhall: 5 } } },
  Klangschale: { werte: { mt: { material: "schale", wasser: 0.05, rauheit: 0.2, abklingen: 8, druck: 0 }, hk: { a: 1.5, d: 2, s: 0.7, r: 4 }, eh: { mix: 0.4, nachhall: 12 } } },
  "Stab angeschlagen": { werte: { mt: { material: "stab", wasser: 0, rauheit: 0.5, abklingen: 1.5, druck: 0 }, hk: { a: 0.001, d: 0.04, s: 0, r: 0.04 }, eh: { mix: 0.25, nachhall: 3 } } },
});

// Glitch-Kette: ein Effekt als Gruppe. Ton hinein, Takt hinein (eine schnelle Sechzehntel), heraus kommt er kaputt.
const GLITCH_KETTE = k("Glitch-Kette", "Glitch-Kette: Stotterer → CD-Springer → Codec, als ein Effekt (leicht, kaputt, zerstört; Ton und Takt am Eingang)", [
  m("st", "stotterer"), m("cd", "cdspringer"), m("co", "codec"), m("end", "verstaerker", { pegel: 1 }),
], [["st", "aus", "cd", "ein"], ["cd", "aus", "co", "ein"], ["co", "aus", "end", "ein"]],
["end", ["st", "ein", "ein", "ton"], ["st", "Takt", "ein", "takt"]], [["st", "chance"], ["st", "wuerfeln"], ["cd", "dichte"], ["co", "bitrate"]], {
  Leicht: { werte: { st: { teilung: "0.25", wdh: 2, chance: 0.25, wuerfeln: 0.2 }, cd: { dichte: 0.1, aussetzer: 0.1 }, co: { bitrate: 0.8, flackern: 0.05, stufen: 0 } } },
  Kaputt: { werte: { st: { teilung: "0.125", wdh: 4, chance: 0.5, wuerfeln: 0.6 }, cd: { dichte: 1, aussetzer: 0.25 }, co: { bitrate: 0.35, flackern: 0.2, stufen: 3 } } },
  "Zerstört": { werte: { st: { teilung: "0.0625", wdh: 8, chance: 0.9, wuerfeln: 1, fall: -2 }, cd: { dichte: 4, aussetzer: 0.5 }, co: { bitrate: 0.08, flackern: 0.6, stufen: 6, bandbreite: 4000 } } },
});

// ---------- Runde 42: Silent Hill (Akira Yamaoka) ----------
// Fünf Gruppen für die Klanglandschaften: Sirene, Industrie, Rost, Radio, Nebel. Vorlagen dazu in vorlagen-silenthill.js.
// Was Yamaoka macht (2001, Silent Hill 2 und 3): Industrial und Musique concrète statt Musik. Metall, das geschlagen und
// gerieben wird, Maschinen, die nie ganz rund laufen, ein Radio, das rauscht, wenn etwas näher kommt. Dazwischen
// Stille und Nebel. Der Übergang in die „andere Welt“ kündigt sich mit einer Luftschutzsirene an.

// Sirene: eine mechanische Sirene ist eine Scheibe mit Löchern, durch die Luft geblasen wird; jedes Loch ein Stoß, also
// ein Sägezahn-ähnlicher Ton, dessen Höhe mit der Drehzahl steigt. Anlaufen dauert Sekunden, oben bleibt sie, dann fällt
// sie langsam. Zwei Scheiben im Verhältnis 1,19 (kleine Terz) geben den Doppelklang der deutschen Sirenen.
// Höhe: LFO (sehr langsam) → „kleiner als 0,6“ schneidet oben ab (dort bleibt die Sirene stehen) → mal 0,9 minus 0,1.
// Lautstärke folgt der Höhe (0,55 + 0,6 · Höhe): unten ist sie still, wie eine echte, die erst Luft braucht.
// Von außen (Eingang „B“ an „ad“) kann etwas anderes die Höhe schieben: Preset „Einmal (von außen)“ hört nur darauf.
const SIRENE = k("Sirene", "Sirene (Silent Hill): Luftschutzsirene, zwei Scheiben in kleiner Terz, steigt, bleibt, fällt; fern, nah, einmal von außen", [
  m("lf", "lfo", { form: "sine", tempo: 0.045, tiefe: 1 }), m("kp", "mathe", { art: "3", b: 0.6, faktor: 1, versatz: 0 }),
  m("ad", "mathe", { art: "0", b: 0, faktor: 0.9, versatz: -0.1 }), m("zu", "zufall", { art: "spaziergang", zeit: 0.4, staerke: 0.025, mitte: 0 }),
  m("o1", "oszillator", { frequenz: 300, form: "sawtooth" }), m("o2", "oszillator", { frequenz: 357, form: "square" }),
  m("mi", "mischer", { k1: 0.6, k2: 0.3 }), m("sh", "shaper", { art: "weich", antrieb: 3, nass: 0.7, trocken: 0.3 }),
  m("lp", "filter", { typ: "lowpass", grenze: 1600, resonanz: 0.9, mod: 1 }), m("lv", "mathe", { art: "0", b: 0, faktor: 0.6, versatz: 0.55 }),
  m("vc", "verstaerker", { pegel: 0 }), m("ha", "hall", { zeit: 7, daempfung: 0.6, vor: 0.05, mix: 0.45 }), m("end", "verstaerker", { pegel: 0.8 }),
], [
  ["lf", "aus", "kp", "A"], ["kp", "aus", "ad", "A"], ["ad", "aus", "o1", "Tonhöhe"], ["ad", "aus", "o2", "Tonhöhe"], ["zu", "aus", "o1", "Tonhöhe"], ["zu", "aus", "o2", "Tonhöhe"],
  ["o1", "aus", "mi", "1"], ["o2", "aus", "mi", "2"], ["mi", "aus", "sh", "ein"], ["sh", "aus", "lp", "ein"], ["ad", "aus", "lp", "Grenze"],
  ["ad", "aus", "lv", "A"], ["lv", "aus", "vc", "Steuerung"], ["lp", "aus", "vc", "ein"], ["vc", "aus", "ha", "ein"], ["ha", "aus", "end", "ein"],
], ["end", ["ad", "B", "ein", "ton"]], [["lf", "tempo"], ["lp", "grenze"], ["ha", "mix"]], {
  Fern: { werte: { lp: { grenze: 900 }, ha: { zeit: 9, mix: 0.65 }, lf: { tiefe: 1 }, ad: { faktor: 0.9, versatz: -0.1 } } },
  Nah: { werte: { lp: { grenze: 2600 }, ha: { zeit: 5, mix: 0.3 }, lf: { tiefe: 1 }, ad: { faktor: 0.9, versatz: -0.1 } } },
  // nur von außen: B = 0 → ganz unten und still, B = 1 → oben (Höhe 0,44). Der LFO steht (Tiefe 0).
  "Einmal (von außen)": { werte: { lp: { grenze: 1400 }, ha: { zeit: 8, mix: 0.5 }, lf: { tiefe: 0 }, ad: { faktor: 1.44, versatz: -1 } } },
});

// Industrie: geschlagenes Metall (Platte), darunter ein tiefer Schlag und ein Stoß Rauschen, verzerrt, in einem großen
// Raum. Ein Euklid gibt den Rhythmus, „Zufallstakt“ lässt Schläge aus (die Maschine läuft nicht rund), jeder Schlag
// trifft eine etwas andere Stelle (Zufall in Stufen → Tonhöhe des Metalls).
const INDUSTRIE = k("Industrie", "Industrie (Silent Hill): geschlagenes Metall, tiefer Schlag, Rauschstoß, verzerrt im großen Raum; Schmiede, Kesselhaus, Ritual", [
  m("eu", "euklid", { n: 16, k: 5, drehen: 0, tempo: 66, teilung: "8" }), m("zt", "zufallstakt", { p: 0.85 }),
  m("zf", "zufall", { art: "stufen", zeit: 300, staerke: 0.35, mitte: 0 }),
  m("mt", "metall", { material: "platte", frequenz: 220, druck: 0, rauheit: 0.8, abklingen: 2.5, wasser: 0, pegel: 0.9 }),
  m("bd", "bassdrum", { tief: 38, hoch: 120, fall: 0.08, laenge: 0.9 }),
  m("kh", "kurve", { art: "huelle", mitte: 1, dauer: 0.18, form: 3 }), m("ra", "rauschen", { farbe: "weiss", pegel: 0.8 }),
  m("bp", "filter", { typ: "bandpass", grenze: 1500, resonanz: 1.5, mod: 0 }), m("vr", "verstaerker", { pegel: 0 }),
  m("mi", "mischer", { k1: 1, k2: 0.8, k3: 0.8 }), m("vz", "verzerrung", { art: "hart", antrieb: 6, ton: 5000, pegel: 0.5, mix: 0.6 }),
  m("ha", "hall", { zeit: 5, daempfung: 0.5, vor: 0.03, tiefcut: 60, mix: 0.4 }), m("end", "verstaerker", { pegel: 0.7 }),
], [
  ["eu", "Takt", "zt", "Takt"], ["zt", "A", "zf", "Takt"], ["zt", "A", "mt", "Anschlag"], ["zt", "A", "bd", "Auslöser"], ["zt", "A", "kh", "Takt"],
  ["zf", "aus", "mt", "Tonhöhe"], ["ra", "aus", "bp", "ein"], ["bp", "aus", "vr", "ein"], ["kh", "aus", "vr", "Steuerung"],
  ["mt", "aus", "mi", "1"], ["bd", "aus", "mi", "2"], ["vr", "aus", "mi", "3"], ["mi", "aus", "vz", "ein"], ["vz", "aus", "ha", "ein"], ["ha", "aus", "end", "ein"],
], ["end", ["eu", "Takt", "aus", "takt"]], [["eu", "tempo"], ["eu", "k"], ["zt", "p"], ["ha", "mix"]], {
  Schmiede: { werte: { eu: { n: 16, k: 5, tempo: 66 }, zt: { p: 0.85 }, mt: { material: "platte", frequenz: 220, abklingen: 2.5 }, vz: { antrieb: 6 }, ha: { zeit: 5, mix: 0.4 } } },
  Kesselhaus: { werte: { eu: { n: 16, k: 3, tempo: 50 }, zt: { p: 0.5 }, mt: { material: "schale", frequenz: 130, abklingen: 5 }, vz: { antrieb: 4 }, ha: { zeit: 8, mix: 0.6 } } },
  Ritual: { werte: { eu: { n: 8, k: 3, tempo: 40 }, zt: { p: 1 }, mt: { material: "stab", frequenz: 180, abklingen: 6 }, vz: { antrieb: 12 }, ha: { zeit: 6, mix: 0.5 } } },
});

// Rost und Reibung: Metall, das nicht geschlagen, sondern gerieben wird (Bogen-Druck wandert langsam und reißt unter 0 ab, wie eine Kette,
// die über eine Kante gezogen wird), dazu ein Quietschen: Rauschen durch einen sehr schmalen Bandpass, dessen Mitte
// wandert und der nur in Stößen aufgeht (Zufall, glatt, unten bei 0 abgeschnitten). Ein Frequenzschieber um wenige Hz
// macht alles unharmonisch: Obertöne stehen nicht mehr im ganzzahligen Verhältnis, das Ohr findet keinen Grundton.
const ROST = k("Rost und Reibung", "Rost und Reibung (Silent Hill): geriebenes Metall, Quietschen in Stößen, leicht verschoben; Rost, Kette, Tor", [
  m("zr", "zufall", { art: "spaziergang", zeit: 1.5, staerke: 0.6, mitte: 0.3 }), m("md", "mathe", { art: "4", b: 0, faktor: 1, versatz: 0 }),
  m("zp", "zufall", { art: "spaziergang", zeit: 4, staerke: 0.3, mitte: 0 }),
  m("mt", "metall", { material: "platte", frequenz: 140, druck: 0.2, rauheit: 0.9, abklingen: 4, wasser: 0, pegel: 0.8 }),
  m("ra", "rauschen", { farbe: "weiss", pegel: 0.8 }), m("bp", "filter", { typ: "bandpass", grenze: 2500, resonanz: 18, mod: 2 }),
  m("zq", "zufall", { art: "glatt", zeit: 0.25, staerke: 0.5, mitte: -0.1 }), m("mq", "mathe", { art: "4", b: 0, faktor: 1.5, versatz: 0 }),
  m("vq", "verstaerker", { pegel: 0 }), m("mi", "mischer", { k1: 1, k2: 0.5 }),
  m("fs", "freqschieber", { verschiebung: -7, rueck: 0.3, mix: 0.4, stereo: "gegen" }),
  m("ha", "hall", { zeit: 4, daempfung: 0.5, vor: 0.02, mix: 0.35 }), m("end", "verstaerker", { pegel: 0.8 }),
], [
  ["zr", "aus", "md", "A"], ["md", "aus", "mt", "Druck"], ["zp", "aus", "mt", "Tonhöhe"], ["ra", "aus", "bp", "ein"], ["zp", "aus", "bp", "Grenze"],
  ["zq", "aus", "mq", "A"], ["mq", "aus", "vq", "Steuerung"], ["bp", "aus", "vq", "ein"],
  ["mt", "aus", "mi", "1"], ["vq", "aus", "mi", "2"], ["mi", "aus", "fs", "ein"], ["fs", "aus", "ha", "ein"], ["ha", "aus", "end", "ein"],
], ["end"], [["zr", "staerke"], ["mt", "frequenz"], ["fs", "verschiebung"], ["ha", "mix"]], {
  Rost: { werte: { zr: { zeit: 1.5, staerke: 0.7, mitte: 0.15 }, mt: { material: "platte", frequenz: 140, rauheit: 0.9 }, bp: { grenze: 2500 }, fs: { verschiebung: -7 } } },
  Kette: { werte: { zr: { zeit: 0.4, staerke: 0.9, mitte: 0.05 }, mt: { material: "stab", frequenz: 320, rauheit: 1 }, bp: { grenze: 3500 }, fs: { verschiebung: 11 } } },
  Tor: { werte: { zr: { zeit: 3, staerke: 0.6, mitte: 0.1 }, zp: { staerke: 0.5 }, mt: { material: "schale", frequenz: 70, rauheit: 0.7 }, bp: { grenze: 1600 }, fs: { verschiebung: -3 } } },
});

// Radio: Harrys Taschenradio rauscht, wenn ein Monster nahe ist. Rauschen durch ein Band (Mittelwelle klingt schmal),
// durch die Kohle (altes Telefon, knistert), in Stößen (Zufall in schnellen Stufen, unten abgeschnitten, mal „Nähe“).
// Dazu Knacken (Zufallsgeber, dichter, je näher) und ein leiser Pfeifton (ein Sender knapp daneben).
// „Nähe“: der Knopf B an „m2“, und von außen das Kabel an denselben Eingang (beides addiert).
const RADIO = k("Radio", "Radio (Silent Hill): Rauschen in Stößen, Knacken, Pfeifen; je näher, desto lauter (Eingang „Nähe“); fern, nah, Monster", [
  m("ra", "rauschen", { farbe: "weiss", pegel: 1 }), m("bp", "filter", { typ: "bandpass", grenze: 1800, resonanz: 0.7, mod: 0 }),
  m("ko", "kohle", { antrieb: 4, buckel: 6, band: 3000, knistern: 0.7, nass: 1, trocken: 0 }),
  m("z1", "zufall", { art: "stufen", zeit: 0.07, staerke: 1, mitte: 0 }), m("m1", "mathe", { art: "4", b: 0, faktor: 1, versatz: 0 }),
  m("m2", "mathe", { art: "2", b: 0.5, faktor: 1, versatz: 0 }), m("vc", "verstaerker", { pegel: 0.05 }),
  m("zg", "zufallsgeber", { rate: 40, regel: 0, dauer: 0.002 }), m("kc", "kurve", { art: "huelle", mitte: 0.9, dauer: 0.003, form: 0.5 }),
  m("hp", "filter", { typ: "highpass", grenze: 3000, resonanz: 0.7, mod: 0 }), m("vk", "verstaerker", { pegel: 0 }),
  m("os", "oszillator", { frequenz: 2900, form: "sine" }), m("vw", "verstaerker", { pegel: 0.012 }),
  m("mi", "mischer", { k1: 1, k2: 0.7, k3: 1 }), m("bc", "bitcrusher", { bits: 8, teiler: 3, mix: 0.5 }), m("end", "verstaerker", { pegel: 0.6 }),
], [
  ["ra", "aus", "bp", "ein"], ["bp", "aus", "ko", "ein"], ["ko", "aus", "vc", "ein"],
  ["z1", "aus", "m1", "A"], ["m1", "aus", "m2", "A"], ["m2", "aus", "vc", "Steuerung"], ["m2", "aus", "zg", "Dichte"],
  ["zg", "Takt", "kc", "Takt"], ["ra", "aus", "hp", "ein"], ["hp", "aus", "vk", "ein"], ["kc", "aus", "vk", "Steuerung"],
  ["os", "aus", "vw", "ein"], ["vc", "aus", "mi", "1"], ["vk", "aus", "mi", "2"], ["vw", "aus", "mi", "3"], ["mi", "aus", "bc", "ein"], ["bc", "aus", "end", "ein"],
], ["end", ["m2", "B", "ein", "ton"]], [["m2", "b"], ["z1", "zeit"], ["ko", "knistern"]], {
  fern: { werte: { m2: { b: 0.25 }, zg: { rate: 15 }, vc: { pegel: 0.04 }, z1: { zeit: 0.09 }, bp: { grenze: 1800 } } },
  nah: { werte: { m2: { b: 0.9 }, zg: { rate: 90 }, vc: { pegel: 0.08 }, z1: { zeit: 0.06 }, bp: { grenze: 1800 } } },
  Monster: { werte: { m2: { b: 1.4 }, zg: { rate: 300 }, vc: { pegel: 0.15 }, z1: { zeit: 0.03 }, bp: { grenze: 1400 } } },
});

// Nebel: ein Dröhnen ganz unten. Zwei Sägezähne einen Halbton auseinander (E und F, 41,2 und 43,65 Hz: sie schweben
// 2,5-mal je Sekunde gegeneinander), eine Quinte darüber ein Sinus, braunes Rauschen. Ein Tiefpass, der langsam wandert,
// und ein Endloshall, der alles zu einer Wand macht. Man hört es mehr im Bauch als in den Ohren.
const NEBEL = k("Nebel", "Nebel (Silent Hill): Dröhnen ganz unten, zwei Töne einen Halbton auseinander, Rauschen, wandernder Tiefpass, Endloshall", [
  m("o1", "oszillator", { frequenz: 41.2, form: "sawtooth" }), m("o2", "oszillator", { frequenz: 43.65, form: "sawtooth" }),
  m("o3", "oszillator", { frequenz: 61.7, form: "sine" }), m("rb", "rauschen", { farbe: "braun", pegel: 0.5 }),
  m("mi", "mischer", { k1: 0.5, k2: 0.4, k3: 0.4, k4: 0.5 }), m("zl", "zufall", { art: "spaziergang", zeit: 8, staerke: 0.6, mitte: 0 }),
  m("lp", "filter", { typ: "lowpass", grenze: 180, resonanz: 2, mod: 1.5 }),
  m("eh", "endloshall", { nachhall: 25, groesse: 2.5, daempfung: 0.5, modulation: 0.4, mix: 0.6 }), m("end", "verstaerker", { pegel: 0.7 }),
], [
  ["o1", "aus", "mi", "1"], ["o2", "aus", "mi", "2"], ["o3", "aus", "mi", "3"], ["rb", "aus", "mi", "4"], ["mi", "aus", "lp", "ein"],
  ["zl", "aus", "lp", "Grenze"], ["lp", "aus", "eh", "ein"], ["eh", "aus", "end", "ein"],
], ["end"], [["lp", "grenze"], ["zl", "staerke"], ["eh", "mix"]], {
  Nebel: { werte: { o1: { frequenz: 41.2 }, o2: { frequenz: 43.65 }, o3: { frequenz: 61.7 }, lp: { grenze: 180 }, eh: { nachhall: 25, mix: 0.6 } } },
  Tiefe: { werte: { o1: { frequenz: 30.87 }, o2: { frequenz: 32.7 }, o3: { frequenz: 46.25 }, lp: { grenze: 120 }, eh: { nachhall: 40, mix: 0.7 } } },
  Unruhe: { werte: { o1: { frequenz: 55 }, o2: { frequenz: 58.27 }, o3: { frequenz: 77.78 }, lp: { grenze: 300 }, zl: { zeit: 2, staerke: 0.9 }, eh: { nachhall: 15, mix: 0.5 } } },
});

export const KLAENGE = {
  glitzer: GLITZER, glitzerInstrument: GLITZER_INSTRUMENT, schlegel: SCHLEGEL, vogel: VOGEL, frosch: FROSCH, insekt: INSEKT, wasser: WASSER, wind: WIND, feuer: FEUER, donner: DONNER, glocke: GLOCKE,
  blaeser: BLAESER, streicher: STREICHER, tasten: TASTEN, drift: DRIFT, meld: MELD, wavetable: WAVETABLE, trommel: TROMMEL,
  untertonStimme: UNTERTON_STIMME, metallGestrichen: METALL_GESTRICHEN, glitchKette: GLITCH_KETTE, // Runde 37
  sirene: SIRENE, industrie: INDUSTRIE, rost: ROST, radio: RADIO, nebel: NEBEL, // Runde 42: Silent Hill

  herz: k("Herzschlag", "Herzschlag: „lub-dub“ (Salve aus zwei Schlägen), ein tiefer Sinus, dessen Höhe beim Schlag fällt", [
    m("zg", "zufallsgeber", { rate: 62, regel: 0.95, dauer: 0.1 }), m("sv", "salve", { anzahl: 2, abstand: 0.28, dauer: 0.4 }),
    m("kh", "kurve", { art: "huelle", mitte: 0.9, dauer: 0.12, form: 1 }), m("kt", "kurve", { art: "bogen", start: 0.5, mitte: 0, ende: -0.2, dauer: 0.12 }),
    m("os", "oszillator", { frequenz: 45, form: "sine" }), m("sh", "shaper", { art: "weich", antrieb: 2.5, nass: 0.6 }),
    m("lp", "filter", { typ: "lowpass", grenze: 140, resonanz: 0.8, mod: 0 }), m("vc", "verstaerker", { pegel: 0 }),
  ], [["zg", "Takt", "sv", "Takt"], ["sv", "Takt", "kh", "Takt"], ["sv", "Takt", "kt", "Takt"], ["kt", "aus", "os", "Tonhöhe"], ["os", "aus", "sh", "ein"], ["sh", "aus", "lp", "ein"], ["lp", "aus", "vc", "ein"], ["kh", "aus", "vc", "Steuerung"]],
  ["vc"], [["zg", "rate"], ["os", "frequenz"]]),

  uhr: k("Uhr", "Uhr: tick und tack (Zähler wechselt die Höhe), ein kurzer Pling und ein Klick aus Rauschen", [
    m("zg", "zufallsgeber", { rate: 60, regel: 1, dauer: 0.01 }), m("zl", "zaehler", { bis: 2 }), m("ma", "mathe", { art: "0", b: 0, faktor: 3, versatz: 0 }),
    m("pl", "pling", { frequenz: 2200, abklingen: 0.008, breite: 0, laut: 0.4 }), m("kh", "kurve", { art: "huelle", mitte: 0.5, dauer: 0.003, form: 0.5 }),
    m("ra", "rauschen", { farbe: "weiss", pegel: 0.8 }), m("hp", "filter", { typ: "highpass", grenze: 3000, resonanz: 0.7, mod: 0 }),
    m("vc", "verstaerker", { pegel: 0 }), m("mi", "mischer", { k1: 1, k2: 0.6 }),
  ], [["zg", "Takt", "zl", "Takt"], ["zl", "Zahl", "ma", "A"], ["ma", "aus", "pl", "Tonhöhe"], ["zg", "Takt", "pl", "Takt"], ["zg", "Takt", "kh", "Takt"], ["ra", "aus", "hp", "ein"], ["hp", "aus", "vc", "ein"], ["kh", "aus", "vc", "Steuerung"], ["pl", "aus", "mi", "1"], ["vc", "aus", "mi", "2"]],
  ["mi", ["zg", "Takt", "aus", "takt"]], [["zg", "rate"], ["pl", "frequenz"]]),

  geiger: k("Geigerzähler", "Geigerzähler: Klicks zu zufälligen Zeiten (Poisson, wie der radioaktive Zerfall selbst)", [
    m("zg", "zufallsgeber", { rate: 150, regel: 0, dauer: 0.002 }), m("kh", "kurve", { art: "huelle", mitte: 0.6, dauer: 0.0015, form: 0.5 }),
    m("ra", "rauschen", { farbe: "weiss", pegel: 1 }), m("hp", "filter", { typ: "highpass", grenze: 2000, resonanz: 0.7, mod: 0 }), m("vc", "verstaerker", { pegel: 0 }),
  ], [["zg", "Takt", "kh", "Takt"], ["ra", "aus", "hp", "ein"], ["hp", "aus", "vc", "ein"], ["kh", "aus", "vc", "Steuerung"]],
  ["vc", ["zg", "Takt", "aus", "takt"]], [["zg", "rate"]]),

  brummen: k("Netzbrummen", "Netzbrummen: 50 Hz (das Stromnetz), Obertöne aus dem Shaper (T₂, T₃), leises Flackern", [
    m("os", "oszillator", { frequenz: 50, form: "sine" }), m("sh", "shaper", { art: "obertoene", antrieb: 1, nass: 0.5, trocken: 0.7 }),
    m("lp", "filter", { typ: "lowpass", grenze: 2000, resonanz: 0.7, mod: 0 }), m("zu", "zufall", { art: "spaziergang", zeit: 0.3, staerke: 0.08, mitte: 0.3 }),
    m("vc", "verstaerker", { pegel: 0 }),
  ], [["os", "aus", "sh", "ein"], ["sh", "aus", "lp", "ein"], ["lp", "aus", "vc", "ein"], ["zu", "aus", "vc", "Steuerung"]],
  ["vc"], [["os", "frequenz"], ["sh", "nass"]]),
};

// Suche nach einem Preset-Namen („Amsel“) findet die Gruppe mit diesem Preset
export const PRESET_SUCHE = Object.entries(KLAENGE).filter(([, d]) => !d.versteckt).flatMap(([name, d]) => Object.keys(d.gruppe.presets ?? {}).map((p) => ({ name, preset: p, titel: `${d.titel}: ${p}` })));
