// Runde 37: Glitch, Unheimliches, nie gleich. Die Rechnungen stehen in worklets-unheimlich.js, hier nur die Fenster
// mit Buchsen und Knöpfen. Drei Gruppen in der Modulliste:
//   Glitch        Stotterer, Bandstopp, CD-Springer, Codec
//   Unheimlich    Unterton, Frequenzschieber, Shepard-Ton, Risset-Rhythmus, Endloshall, Metall, Körnerwolke
//   Nie gleich    Phasenschleifen (Eno), Zustände (Markow-Kette), Stimmung (andere Tonsysteme)

import { log, verstaerker, konstante, GRUNDTOENE } from "./bausteine.js";
import { Takt, Noten } from "./takt.js";

const knoten = (ctx, name) => new AudioWorkletNode(ctx, name, { outputChannelCount: [2] });
const param = (ctx, k, name) => (v) => k.parameters.get(name).setTargetAtTime(v, ctx.currentTime, 0.02);
const sofort = (k, name) => (v) => (k.parameters.get(name).value = v);

// trocken/nass wie in module-effekte.js (gleiche Lautheit: cos/sin)
function mischer(ctx) {
  const ein = verstaerker(ctx, 1), trocken = verstaerker(ctx, 0), nass = verstaerker(ctx, 1), aus = verstaerker(ctx, 1);
  ein.connect(trocken).connect(aus);
  nass.connect(aus);
  const setze = (m) => {
    trocken.gain.setTargetAtTime(Math.cos((m * Math.PI) / 2), ctx.currentTime, 0.02);
    nass.gain.setTargetAtTime(Math.sin((m * Math.PI) / 2), ctx.currentTime, 0.02);
  };
  return { ein, nass, aus, setze };
}

// ein Knopf im Fenster, der sofort einen Takt auslöst (zum Ausprobieren ohne Kabel)
const knopf = (text, tu) => (el) => {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = text;
  b.addEventListener("click", tu);
  el.append(b);
};

// ======================= Glitch =======================

// Stotterer: ein Takt greift das, was GERADE eben lief, und wiederholt es. Länge in Schlägen (folgt dem Tempo).
// Chance: wie oft ein Takt überhaupt stottert. Würfeln: wie stark Länge, Wiederholungen und Richtung jedes Mal neu
// gewürfelt werden (0 = immer gleich, 1 = jedes Mal anders).
const TEILUNGEN = [["1", "1 Schlag"], ["0.5", "1/8"], ["0.25", "1/16"], ["0.125", "1/32"], ["0.0625", "1/64"], ["0.75", "1/8 punktiert"], ["0.3333333333", "1/8 Triole"]];
const stotterer = {
  titel: "Stotterer",
  gruppe: "Glitch",
  baue(ctx, { tempo }) {
    const k = knoten(ctx, "stotterer");
    const w = { teilung: 0.25, wdh: 4, fall: 0, richtung: "vor", chance: 1, wuerfeln: 0 };
    const los = (t) => {
      if (Math.random() > w.chance) return;
      const schlag = 60 / Math.max(1, tempo());
      const zufall = Math.random() < w.wuerfeln;
      const teilung = zufall ? [1, 0.5, 0.25, 0.125, 0.0625][Math.floor(Math.random() * 5)] : w.teilung;
      const wdh = zufall ? 1 + Math.floor(Math.random() * w.wdh * 2) : w.wdh;
      const rueck = w.richtung === "rueck" || (w.richtung === "zufall" && Math.random() < 0.5) || (zufall && Math.random() < 0.3);
      const fall = w.fall + (zufall ? (Math.random() * 2 - 1) * 5 * w.wuerfeln : 0);
      k.port.postMessage({ zeit: Math.max(t, ctx.currentTime), laenge: teilung * schlag, wdh, rueck, fall });
    };
    return {
      ein: { ein: { art: "ton", ziel: k }, Takt: { art: "takt", ziel: los } },
      aus: { aus: { art: "ton", knoten: k } },
      regler: [
        { name: "wdh", text: "Wiederh.", min: 1, max: 32, wert: 4, schritt: 1, setze: (v) => (w.wdh = v) },
        { name: "fall", text: "Fallen", min: -12, max: 12, wert: 0, einheit: "HT", setze: (v) => (w.fall = v) },
        { name: "chance", text: "Chance", min: 0, max: 1, wert: 1, setze: (v) => (w.chance = v) },
        { name: "wuerfeln", text: "Würfeln", min: 0, max: 1, wert: 0, setze: (v) => (w.wuerfeln = v) },
      ],
      wahl: [
        { name: "teilung", text: "Stück", optionen: TEILUNGEN, wert: "0.25", setze: (v) => (w.teilung = Number(v)) },
        { name: "richtung", text: "Richtung", optionen: [["vor", "vorwärts"], ["rueck", "rückwärts"], ["zufall", "zufällig"]], wert: "vor", setze: (v) => (w.richtung = v) },
      ],
      extra: knopf("Stottern", () => los(ctx.currentTime + 0.01)),
      weg: () => k.disconnect(),
    };
  },
};

// Bandstopp: Stopp-Takt bremst das Band bis zum Stillstand (tiefer und langsamer zugleich), dann läuft es wieder an.
const bandstopp = {
  titel: "Bandstopp",
  gruppe: "Glitch",
  baue(ctx) {
    const k = knoten(ctx, "bandstopp");
    const w = { bremsen: 1, anlauf: 0.6, halten: 0.5, selbst: true };
    const schicke = (art) => (t) => k.port.postMessage({ art, zeit: Math.max(t, ctx.currentTime), werte: { ...w } });
    return {
      ein: { ein: { art: "ton", ziel: k }, Stopp: { art: "takt", ziel: schicke("stopp") }, Anlauf: { art: "takt", ziel: schicke("anlauf") } },
      aus: { aus: { art: "ton", knoten: k } },
      regler: [
        { name: "bremsen", text: "Bremsen", ...log(0.05, 8), wert: 1, einheit: "s", setze: (v) => (w.bremsen = v) },
        { name: "halten", text: "Stille", min: 0, max: 10, wert: 0.5, einheit: "s", setze: (v) => (w.halten = v) },
        { name: "anlauf", text: "Anlauf", ...log(0.05, 8), wert: 0.6, einheit: "s", setze: (v) => (w.anlauf = v) },
      ],
      wahl: [{ name: "danach", text: "Danach", optionen: [["selbst", "von selbst anlaufen"], ["warten", "auf Anlauf-Takt warten"]], wert: "selbst", setze: (v) => (w.selbst = v === "selbst") }],
      extra: (el) => {
        knopf("Stopp", () => schicke("stopp")(ctx.currentTime + 0.01))(el);
        knopf("Anlauf", () => schicke("anlauf")(ctx.currentTime + 0.01))(el);
      },
      weg: () => k.disconnect(),
    };
  },
};

const cdspringer = {
  titel: "CD-Springer",
  gruppe: "Glitch",
  baue(ctx) {
    const k = knoten(ctx, "cdspringer");
    return {
      ein: { ein: { art: "ton", ziel: k }, Fehler: { art: "takt", ziel: (t) => k.port.postMessage({ zeit: Math.max(t, ctx.currentTime) }) } },
      aus: { aus: { art: "ton", knoten: k } },
      regler: [
        { name: "dichte", text: "je Sekunde", ...log(0.01, 20), wert: 0.5, setze: param(ctx, k, "dichte") },
        { name: "groesse", text: "Stück", ...log(0.005, 0.5), wert: 0.08, einheit: "s", setze: param(ctx, k, "groesse") },
        { name: "wdh", text: "Wiederh.", min: 1, max: 24, wert: 6, schritt: 1, setze: sofort(k, "wdh") },
        { name: "aussetzer", text: "Aussetzer", min: 0, max: 1, wert: 0.2, setze: sofort(k, "aussetzer") },
      ],
      weg: () => k.disconnect(),
    };
  },
};

const codec = {
  titel: "Codec",
  gruppe: "Glitch",
  baue(ctx) {
    const m = mischer(ctx);
    const k = knoten(ctx, "codec");
    m.ein.connect(k).connect(m.nass);
    return {
      ein: { ein: { art: "ton", ziel: m.ein } },
      aus: { aus: { art: "ton", knoten: m.aus } },
      regler: [
        { name: "bitrate", text: "Bitrate", min: 0, max: 1, wert: 0.3, setze: sofort(k, "bitrate") },
        { name: "bandbreite", text: "Bandbreite", ...log(500, 20000), wert: 11000, einheit: "Hz", setze: sofort(k, "bandbreite") },
        { name: "flackern", text: "Flackern", min: 0, max: 1, wert: 0.2, setze: sofort(k, "flackern") },
        { name: "stufen", text: "Stufen", min: 0, max: 12, wert: 3, einheit: "dB", setze: sofort(k, "stufen") },
        { name: "mix", text: "Mix", min: 0, max: 1, wert: 1, setze: m.setze },
      ],
      weg: () => k.disconnect(),
    };
  },
};

// ======================= Unheimlich =======================

const unterton = {
  titel: "Unterton",
  gruppe: "Unheimlich",
  baue(ctx) {
    const k = knoten(ctx, "unterton");
    return {
      ein: { "Tonhöhe": { art: "ton", ziel: k.parameters.get("tonhoehe") }, FM: { art: "ton", ziel: k.parameters.get("frequenz") } },
      aus: { aus: { art: "ton", knoten: k } },
      regler: [
        { name: "frequenz", text: "Grundton", ...log(20, 4000), wert: 440, einheit: "Hz", setze: param(ctx, k, "frequenz") },
        ...[1, 2, 3, 4].map((i) => ({ name: `n${i}`, text: `÷ ${i}`, min: 1, max: 24, wert: [2, 3, 4, 5][i - 1], schritt: 1, setze: sofort(k, `n${i}`) })),
        { name: "p0", text: "Grundton", min: 0, max: 1, wert: 0.5, setze: sofort(k, "p0") },
        ...[1, 2, 3, 4].map((i) => ({ name: `p${i}`, text: `Pegel ${i}`, min: 0, max: 1, wert: [0.4, 0.3, 0, 0][i - 1], setze: sofort(k, `p${i}`) })),
        { name: "puls", text: "Säge→Puls", min: 0, max: 1, wert: 0, setze: sofort(k, "puls") },
      ],
      weg: () => k.disconnect(),
    };
  },
};

const freqschieber = {
  titel: "Frequenzschieber",
  gruppe: "Unheimlich",
  baue(ctx) {
    const k = knoten(ctx, "freqschieber");
    return {
      ein: { ein: { art: "ton", ziel: k }, Verschiebung: { art: "ton", ziel: k.parameters.get("verschiebung") } },
      aus: { aus: { art: "ton", knoten: k } },
      regler: [
        { name: "verschiebung", text: "Hz", min: -1000, max: 1000, wert: 30, schritt: 0.1, einheit: "Hz", setze: param(ctx, k, "verschiebung") },
        { name: "rueck", text: "Rückkoppl.", min: 0, max: 0.95, wert: 0, setze: sofort(k, "rueck") },
        { name: "mix", text: "Mix", min: 0, max: 1, wert: 1, setze: sofort(k, "mix") },
      ],
      wahl: [{ name: "stereo", text: "Stereo", optionen: [["gleich", "beide gleich"], ["gegen", "rechts gegenläufig"]], wert: "gleich", setze: (v) => sofort(k, "gegen")(v === "gegen" ? 1 : 0) }],
      weg: () => k.disconnect(),
    };
  },
};

const shepard = {
  titel: "Shepard-Ton",
  gruppe: "Unheimlich",
  baue(ctx) {
    const k = knoten(ctx, "shepard");
    const w = { tempo: 1, modus: "gleiten", schritt: 1 };
    const tempoSetzen = () => k.parameters.get("tempo").setTargetAtTime(w.modus === "gleiten" ? w.tempo : 0, ctx.currentTime, 0.05);
    const schritt = (t) => k.port.postMessage({ zeit: Math.max(t, ctx.currentTime), schritt: w.schritt });
    return {
      ein: { Schritt: { art: "takt", ziel: schritt }, Tempo: { art: "ton", ziel: k.parameters.get("tempo") } },
      aus: { aus: { art: "ton", knoten: k } },
      regler: [
        { name: "tempo", text: "Tempo", min: -12, max: 12, wert: 1, einheit: "HT/s", setze: (v) => ((w.tempo = v), tempoSetzen()) },
        { name: "schritt", text: "Schritt", min: -12, max: 12, wert: 1, schritt: 1, einheit: "HT", setze: (v) => (w.schritt = v) },
        { name: "mitte", text: "Mitte", ...log(50, 3000), wert: 400, einheit: "Hz", setze: param(ctx, k, "mitte") },
        { name: "breite", text: "Breite", min: 0.4, max: 4, wert: 1.6, einheit: "Okt", setze: param(ctx, k, "breite") },
        { name: "pegel", text: "Pegel", min: 0, max: 1, wert: 0.4, setze: param(ctx, k, "pegel") },
      ],
      wahl: [{ name: "modus", text: "Art", optionen: [["gleiten", "gleiten (Risset)"], ["stufen", "Stufen je Takt (Shepard)"]], wert: "gleiten", setze: (v) => ((w.modus = v), tempoSetzen()) }],
      weg: () => k.disconnect(),
    };
  },
};

const risset = {
  titel: "Risset-Rhythmus",
  gruppe: "Unheimlich",
  baue(ctx) {
    const k = knoten(ctx, "risset");
    return {
      ein: {},
      aus: { aus: { art: "ton", knoten: k } },
      regler: [
        { name: "tempo", text: "Tempo", ...log(20, 200), wert: 60, einheit: "BPM", setze: sofort(k, "tempo") },
        { name: "zyklus", text: "Verdoppeln", ...log(2, 120), wert: 20, einheit: "s", setze: sofort(k, "zyklus") },
        { name: "tonhoehe", text: "Ton", ...log(30, 2000), wert: 120, einheit: "Hz", setze: sofort(k, "tonhoehe") },
        { name: "pegel", text: "Pegel", min: 0, max: 1.5, wert: 0.6, setze: sofort(k, "pegel") },
      ],
      wahl: [
        { name: "richtung", text: "Richtung", optionen: [["1", "immer schneller"], ["-1", "immer langsamer"]], wert: "1", setze: (v) => sofort(k, "richtung")(Number(v)) },
        { name: "klang", text: "Klang", optionen: [["1", "Trommel"], ["0", "Klick"], ["2", "Rauschen"]], wert: "1", setze: (v) => sofort(k, "klang")(Number(v)) },
      ],
      weg: () => k.disconnect(),
    };
  },
};

const endloshall = {
  titel: "Endloshall",
  gruppe: "Unheimlich",
  baue(ctx) {
    const k = knoten(ctx, "endloshall");
    return {
      // „Einfrieren“: ein Kabel addiert sich zum Modus (0 normal → 1 einfrieren). Ein Gate oder Zustand daran friert
      // den Hall ein, solange es oben ist.
      ein: { ein: { art: "ton", ziel: k }, Einfrieren: { art: "ton", ziel: k.parameters.get("modus") } },
      aus: { aus: { art: "ton", knoten: k } },
      regler: [
        { name: "nachhall", text: "Nachhall", ...log(0.3, 120), wert: 8, einheit: "s", setze: sofort(k, "nachhall") },
        { name: "groesse", text: "Größe", min: 0.2, max: 4, wert: 1, setze: sofort(k, "groesse") },
        { name: "daempfung", text: "Dämpfung", min: 0, max: 0.95, wert: 0.3, setze: sofort(k, "daempfung") },
        { name: "modulation", text: "Bewegung", min: 0, max: 1, wert: 0.3, setze: sofort(k, "modulation") },
        { name: "mix", text: "Mix", min: 0, max: 1, wert: 0.5, setze: sofort(k, "mix") },
      ],
      wahl: [{ name: "modus", text: "Modus", optionen: [["0", "abklingen"], ["1", "einfrieren"], ["2", "wachsen"]], wert: "0", setze: (v) => sofort(k, "modus")(Number(v)) }],
      weg: () => k.disconnect(),
    };
  },
};

const metall = {
  titel: "Metall",
  gruppe: "Unheimlich",
  baue(ctx) {
    const k = knoten(ctx, "metall");
    return {
      ein: {
        "Tonhöhe": { art: "ton", ziel: k.parameters.get("tonhoehe") },
        Druck: { art: "ton", ziel: k.parameters.get("druck") },
        Anschlag: { art: "takt", ziel: (t) => k.port.postMessage({ zeit: Math.max(t, ctx.currentTime) }) },
      },
      aus: { aus: { art: "ton", knoten: k } },
      regler: [
        { name: "frequenz", text: "Grundton", ...log(30, 4000), wert: 220, einheit: "Hz", setze: param(ctx, k, "frequenz") },
        { name: "druck", text: "Bogen", min: 0, max: 1, wert: 0.3, setze: param(ctx, k, "druck") },
        { name: "rauheit", text: "Rauheit", min: 0, max: 1, wert: 0.3, setze: sofort(k, "rauheit") },
        { name: "abklingen", text: "Abklingen", ...log(0.05, 20), wert: 3, einheit: "s", setze: sofort(k, "abklingen") },
        { name: "wasser", text: "Wasser", min: 0, max: 1, wert: 0, setze: sofort(k, "wasser") },
        { name: "pegel", text: "Pegel", min: 0, max: 1.5, wert: 0.5, setze: sofort(k, "pegel") },
      ],
      wahl: [{ name: "material", text: "Form", optionen: [["stab", "Stab"], ["platte", "Platte"], ["schale", "Schale"], ["waterphone", "Waterphone"]], wert: "stab", setze: (v) => k.port.postMessage({ material: v }) }],
      extra: knopf("Anschlagen", () => k.port.postMessage({ zeit: ctx.currentTime + 0.01 })),
      weg: () => k.disconnect(),
    };
  },
};

const koernerwolke = {
  titel: "Körnerwolke",
  gruppe: "Unheimlich",
  baue(ctx) {
    const k = knoten(ctx, "koernerwolke");
    return {
      ein: { ein: { art: "ton", ziel: k }, Einfrieren: { art: "ton", ziel: k.parameters.get("frieren") } },
      aus: { aus: { art: "ton", knoten: k } },
      regler: [
        { name: "dichte", text: "Körner/s", ...log(1, 400), wert: 30, setze: sofort(k, "dichte") },
        { name: "groesse", text: "Größe", ...log(0.005, 1), wert: 0.12, einheit: "s", setze: sofort(k, "groesse") },
        { name: "streuung", text: "zurück", min: 0, max: 9, wert: 2, einheit: "s", setze: sofort(k, "streuung") },
        { name: "tonhoehe", text: "Tonhöhe", min: -24, max: 24, wert: 0, einheit: "HT", setze: sofort(k, "tonhoehe") },
        { name: "tonstreuung", text: "± Ton", min: 0, max: 1200, wert: 0, einheit: "Cent", setze: sofort(k, "tonstreuung") },
        { name: "rueckwaerts", text: "rückwärts", min: 0, max: 1, wert: 0, setze: sofort(k, "rueckwaerts") },
        { name: "breite", text: "Breite", min: 0, max: 1, wert: 0.7, setze: sofort(k, "breite") },
        { name: "pegel", text: "Pegel", min: 0, max: 1.5, wert: 0.7, setze: sofort(k, "pegel") },
      ],
      wahl: [{ name: "puffer", text: "Puffer", optionen: [["laeuft", "nimmt auf"], ["steht", "eingefroren"]], wert: "laeuft", setze: (v) => sofort(k, "frieren")(v === "steht" ? 1 : 0) }],
      weg: () => k.disconnect(),
    };
  },
};

// ======================= Nie gleich =======================

// Phasenschleifen: Brian Eno, „Music for Airports“ (1978): mehrere Tonbandschleifen, jede mit einem einzelnen Ton,
// jede verschieden lang. Weil die Längen in keinem einfachen Verhältnis stehen, treffen die Töne fast nie zweimal
// gleich zusammen: die Musik ist endlos und wiederholt sich (praktisch) nie. Hier: bis zu acht Schleifen, Länge
// Grundlänge · (1 + Streuung · f), die f sind krumme Zahlen ohne gemeinsamen Teiler.
const FAKTOREN = [0, 0.1307, 0.2731, 0.3779, 0.5157, 0.6413, 0.7963, 0.9437];
const ENO_AKKORDE = {
  moll9: [0, 7, 10, 14, 15, 19, 22, 26], dur7: [0, 7, 11, 14, 16, 19, 23, 26], pentatonik: [0, 3, 5, 7, 10, 12, 15, 19],
  quarten: [0, 5, 10, 15, 20, 25, 30, 35], cluster: [0, 1, 3, 5, 6, 8, 10, 13], lydisch: [0, 7, 14, 18, 19, 21, 26, 28],
};
const phasenschleifen = {
  titel: "Phasenschleifen",
  gruppe: "Nie gleich",
  baue(ctx) {
    const noten = new Noten(), takt = new Takt();
    const w = { basis: 12, streuung: 0.6, stimmen: 6, dauer: 3, anschlag: 0.6, oktave: 0, grundton: 5, akkord: "moll9" };
    const naechste = FAKTOREN.map((f) => ctx.currentTime + 0.3 + f * 4); // nicht alle gleich am Anfang
    const zuletzt = FAKTOREN.map(() => -1);
    const laenge = (i) => w.basis * (1 + w.streuung * FAKTOREN[i] * 1.7);
    const uhr = setInterval(() => {
      if (ctx.state !== "running") return;
      const bis = ctx.currentTime + 0.2;
      for (let i = 0; i < 8; i++) {
        if (naechste[i] < ctx.currentTime - 1) naechste[i] = ctx.currentTime + 0.05; // nach einer Pause nicht nachholen
        while (naechste[i] < bis) {
          if (i < w.stimmen) {
            const ton = 48 + w.grundton + 12 * w.oktave + ENO_AKKORDE[w.akkord][i];
            noten.an(naechste[i], ton, w.anschlag * (0.75 + 0.25 * Math.random()), w.dauer);
            takt.sende(naechste[i], w.dauer);
            zuletzt[i] = naechste[i];
          }
          naechste[i] += laenge(i);
        }
      }
    }, 25);
    let zeichne = 0;
    return {
      ein: {},
      aus: { Noten: { art: "noten", knoten: noten }, Takt: { art: "takt", knoten: takt } },
      regler: [
        { name: "basis", text: "Länge", ...log(1, 90), wert: 12, einheit: "s", setze: (v) => (w.basis = v) },
        { name: "streuung", text: "Streuung", min: 0, max: 1, wert: 0.6, setze: (v) => (w.streuung = v) },
        { name: "stimmen", text: "Schleifen", min: 1, max: 8, wert: 6, schritt: 1, setze: (v) => (w.stimmen = v) },
        { name: "dauer", text: "Tondauer", ...log(0.05, 12), wert: 3, einheit: "s", setze: (v) => (w.dauer = v) },
        { name: "anschlag", text: "Anschlag", min: 0, max: 1, wert: 0.6, setze: (v) => (w.anschlag = v) },
        { name: "oktave", text: "Oktave", min: -3, max: 3, wert: 0, schritt: 1, setze: (v) => (w.oktave = v) },
      ],
      wahl: [
        { name: "grundton", text: "Grundton", optionen: GRUNDTOENE, wert: "5", setze: (v) => (w.grundton = Number(v)) },
        { name: "akkord", text: "Töne", optionen: [["moll9", "Moll 9 (mit None)"], ["dur7", "Dur-Sept"], ["pentatonik", "Pentatonik"], ["quarten", "Quarten"], ["cluster", "Cluster"], ["lydisch", "Lydisch"]], wert: "moll9", setze: (v) => (w.akkord = v) },
      ],
      // Bild: jede Schleife ein Ring, der Punkt läuft im Kreis; wenn er oben ankommt, klingt ihr Ton
      extra: (el) => {
        const c = document.createElement("canvas");
        c.width = 240;
        c.height = 240;
        c.style.width = "100%";
        c.style.maxWidth = "240px";
        el.append(c);
        const g = c.getContext("2d");
        const male = () => {
          zeichne = requestAnimationFrame(male);
          const t = ctx.currentTime, farbe = getComputedStyle(c).color || "#ccc";
          g.clearRect(0, 0, 240, 240);
          g.strokeStyle = farbe;
          g.fillStyle = farbe;
          for (let i = 0; i < w.stimmen; i++) {
            const r = 24 + i * 12, L = laenge(i), anteil = 1 - (naechste[i] - t) / L;
            g.globalAlpha = 0.3;
            g.beginPath();
            g.arc(120, 120, r, 0, 2 * Math.PI);
            g.stroke();
            const winkel = -Math.PI / 2 + anteil * 2 * Math.PI, frisch = t - zuletzt[i] < 0.4 && zuletzt[i] > 0;
            g.globalAlpha = frisch ? 1 : 0.8;
            g.beginPath();
            g.arc(120 + r * Math.cos(winkel), 120 + r * Math.sin(winkel), frisch ? 5 : 3, 0, 2 * Math.PI);
            g.fill();
          }
          g.globalAlpha = 1;
        };
        male();
      },
      weg: () => {
        clearInterval(uhr);
        cancelAnimationFrame(zeichne);
      },
    };
  },
};

// Zustände: eine Markow-Kette (Andrei Markow, 1906). Es gibt 2 bis 4 Zustände; bei jedem Schritt geht es mit der
// Wahrscheinlichkeit „bleiben“ nicht weiter, sonst in einen der anderen. Wohin, entscheidet nur der jetzige Zustand,
// nicht die Geschichte. Jeder Zustand hat ein Gate (0 … 1), das in „Übergang“ Sekunden auf- und abblendet: an die
// Steuerung von Verstärkern gesteckt, wechselt die Szene von Klangschicht zu Klangschicht. „Von selbst“: im Schnitt
// alle so viele Sekunden ein Schritt (Poisson); 0 = nur mit Takt.
const zustaende = {
  titel: "Zustände",
  gruppe: "Nie gleich",
  baue(ctx) {
    const gates = [0, 1, 2, 3].map((i) => konstante(ctx, i === 0 ? 1 : 0));
    const zahl = konstante(ctx, 0), wechsel = new Takt();
    const w = { anzahl: 3, bleiben: 0.3, uebergang: 4, selbst: 20 };
    let jetzt = 0;
    const schritt = (t) => {
      if (Math.random() < w.bleiben) return;
      const moeglich = [...Array(w.anzahl).keys()].filter((i) => i !== jetzt);
      jetzt = moeglich[Math.floor(Math.random() * moeglich.length)] ?? 0;
      gates.forEach((g, i) => g.offset.setTargetAtTime(i === jetzt ? 1 : 0, t, Math.max(0.005, w.uebergang / 3)));
      zahl.offset.setValueAtTime(jetzt / 12, t);
      wechsel.sende(t, 0.1);
    };
    const uhr = setInterval(() => {
      if (ctx.state !== "running" || !w.selbst) return;
      if (Math.random() < 0.25 / w.selbst) schritt(ctx.currentTime + 0.05);
    }, 250);
    return {
      ein: { Takt: { art: "takt", ziel: (t) => schritt(Math.max(t, ctx.currentTime)) } },
      aus: {
        ...Object.fromEntries(gates.map((g, i) => [`${i + 1}`, { art: "ton", knoten: g, info: `Gate des Zustands ${i + 1}` }])),
        Zahl: { art: "ton", knoten: zahl, info: "Nummer des Zustands / 12 (an eine Tonhöhe: ein Halbton je Zustand)" },
        Wechsel: { art: "takt", knoten: wechsel },
      },
      regler: [
        { name: "anzahl", text: "Zustände", min: 2, max: 4, wert: 3, schritt: 1, setze: (v) => (w.anzahl = v) },
        { name: "bleiben", text: "bleiben", min: 0, max: 0.95, wert: 0.3, setze: (v) => (w.bleiben = v) },
        { name: "uebergang", text: "Übergang", ...log(0.01, 30), wert: 4, einheit: "s", setze: (v) => (w.uebergang = v) },
        { name: "selbst", text: "von selbst", min: 0, max: 300, wert: 20, einheit: "s", setze: (v) => (w.selbst = v) },
      ],
      extra: knopf("Weiter", () => schritt(ctx.currentTime + 0.01)),
      weg: () => {
        clearInterval(uhr);
        gates.forEach((g) => g.stop());
        zahl.stop();
      },
    };
  },
};

// Stimmung: andere Tonsysteme für Noten. Die zwölf gleichen Halbtöne (gleichstufig) sind ein Kompromiss: rein
// gestimmte Intervalle (Frequenzen in kleinen ganzen Verhältnissen, 3:2, 5:4) passen nur in einer Tonart. Andere
// Systeme klingen fremd, schwebend, „falsch“: genau das braucht Unheimliches. Das Modul ändert nur die Notennummer
// (Kommazahlen sind erlaubt), jedes Instrument dahinter spielt dann die neue Höhe.
//   rein, pythagoreisch, mitteltönig   zwölf Töne, aber andere Abstände (Cent-Tabellen relativ zum Grundton)
//   Vierteltöne, 19, Slendro           jede Taste ein Schritt eines anderen gleichstufigen Systems (24, 19, 5 je
//                                      Oktave); Bohlen-Pierce teilt die Duodezime (3:1) in 13 Schritte
//   Dehnung    die Oktave ein paar Cent weiter (wie Klaviere gestimmt werden, nur übertrieben)
//   Zufall     jede Taste fest um bis zu ± so viele Cent verstimmt; Drift: wandert langsam
const CENT = {
  rein: [0, 111.73, 203.91, 315.64, 386.31, 498.04, 590.22, 701.96, 813.69, 884.36, 1017.6, 1088.27],
  pyth: [0, 90.22, 203.91, 294.13, 407.82, 498.04, 611.73, 701.96, 792.18, 905.87, 996.09, 1109.78],
  mittelton: [0, 76.05, 193.16, 310.26, 386.31, 503.42, 579.47, 696.58, 772.63, 889.74, 1006.84, 1082.89],
};
const SCHRITT = { viertel: 50, n19: 1200 / 19, bp: 1901.955 / 13, slendro: 240 };
const stimmung = {
  titel: "Stimmung",
  gruppe: "Nie gleich",
  baue() {
    const noten = new Noten();
    const w = { system: "rein", grundton: 0, dehnung: 0, zufall: 0, drift: 0 };
    let zufall = new Float32Array(12), drift = new Float32Array(128);
    const wuerfle = () => (zufall = Float32Array.from({ length: 12 }, () => Math.random() * 2 - 1));
    wuerfle();
    const uhr = setInterval(() => {
      for (let i = 0; i < 128; i++) drift[i] += -drift[i] * 0.01 + (Math.random() * 2 - 1) * 0.1; // langsam, um 0 herum
    }, 200);
    const umrechnen = (n) => {
      const anker = 60 + w.grundton, d = n - anker;
      let neu = n;
      if (CENT[w.system]) {
        const o = Math.floor(d / 12), pc = d - 12 * o, ganz = Math.floor(pc), rest = pc - ganz;
        neu = anker + (o * 1200 + CENT[w.system][ganz] + rest * 100) / 100;
      } else if (SCHRITT[w.system]) neu = anker + (d * SCHRITT[w.system]) / 100;
      const pc = ((Math.round(n) % 12) + 12) % 12;
      neu += (w.dehnung * (neu - 60)) / 1200 + (zufall[pc] * w.zufall) / 100 + (drift[Math.max(0, Math.min(127, Math.round(n)))] * w.drift) / 100;
      return neu;
    };
    const offen = new Map(); // Taste → gespielte Höhe, damit „aus“ die richtige Note trifft
    const an = (t, n, vel, d) => {
      const neu = umrechnen(n);
      offen.set(n, neu);
      noten.an(t, neu, vel, d);
    };
    an.aus = (t, n) => {
      noten.aus(t, offen.get(n) ?? umrechnen(n));
      offen.delete(n);
    };
    an.alleAus = (t) => (noten.alleAus(t), offen.clear());
    return {
      ein: { Noten: { art: "noten", ziel: an } },
      aus: { Noten: { art: "noten", knoten: noten } },
      regler: [
        { name: "dehnung", text: "Dehnung", min: -50, max: 50, wert: 0, einheit: "Cent/Okt", setze: (v) => (w.dehnung = v) },
        { name: "zufall", text: "Zufall", min: 0, max: 50, wert: 0, einheit: "Cent", setze: (v) => (w.zufall = v) },
        { name: "drift", text: "Drift", min: 0, max: 30, wert: 0, einheit: "Cent", setze: (v) => (w.drift = v) },
      ],
      wahl: [
        { name: "system", text: "System", optionen: [["gleich", "gleichstufig (12)"], ["rein", "rein (5-Limit)"], ["pyth", "pythagoreisch"], ["mittelton", "mitteltönig (¼-Komma)"], ["viertel", "Vierteltöne (24)"], ["n19", "19 je Oktave"], ["bp", "Bohlen-Pierce (13 je Duodezime)"], ["slendro", "Slendro (5 gleiche)"]], wert: "rein", setze: (v) => (w.system = v) },
        { name: "grundton", text: "Grundton", optionen: GRUNDTOENE, wert: "0", setze: (v) => (w.grundton = Number(v)) },
      ],
      extra: knopf("Zufall neu würfeln", wuerfle),
      weg: () => clearInterval(uhr),
    };
  },
};

export const UNHEIMLICH_MODULE = { stotterer, bandstopp, cdspringer, codec, unterton, freqschieber, shepard, risset, endloshall, metall, koernerwolke, phasenschleifen, zustaende, stimmung };
