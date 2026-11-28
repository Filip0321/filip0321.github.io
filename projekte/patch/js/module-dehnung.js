// Federhall und Paulstretch: ein Hall aus einer Stahlfeder und ein Dehner, der Sekunden zu Minuten macht.
// Federhall aus Web-Audio-Knoten (Allpässe, Verzögerung, Rückkopplung); Paulstretch als Ton-Programm in
// worklets-unheimlich.js. Im Klangkern der Mac-App: module7.cpp (dort auch die Tests mit der Theorie).

import { log, verstaerker, filter } from "./bausteine.js";

// trocken/nass mit gleicher Lautheit (cos/sin), wie in module-effekte.js
function mischer(ctx, start) {
  const ein = verstaerker(ctx, 1), trocken = verstaerker(ctx, Math.cos((start * Math.PI) / 2));
  const nass = verstaerker(ctx, Math.sin((start * Math.PI) / 2)), aus = verstaerker(ctx, 1);
  ein.connect(trocken).connect(aus);
  nass.connect(aus);
  const setze = (m) => {
    trocken.gain.setTargetAtTime(Math.cos((m * Math.PI) / 2), ctx.currentTime, 0.02);
    nass.gain.setTargetAtTime(Math.sin((m * Math.PI) / 2), ctx.currentTime, 0.02);
  };
  return { ein, nass, aus, setze };
}

// ---------- Federhall ----------
// Ein Federhall (Hammond 1939, Fender 1963) schickt den Ton als Torsionswelle durch eine Stahlfeder. Die Feder ist
// dispersiv: Wellen verschiedener Frequenz laufen verschieden schnell. Jeder Klick kommt als Zwitschern (Chirp) am Ende
// an, wird zurückgeworfen und kommt wieder, jedes Mal dumpfer: das „Boing“ und Plätschern der Gitarrenverstärker.
// Nachbau (vereinfacht nach Välimäki, Parker, Abel 2010): 24 Allpässe bei derselben Frequenz verzögern Töne um diese
// Frequenz deutlich länger als den Rest (Dispersion), eine Verzögerung ist die Laufzeit durch die Feder, und was
// zurückläuft, geht über einen Tiefpass (Dämpfung) und mal „Abklingen“ wieder vorn hinein.
const STUFEN = 24;
const federhall = {
  titel: "Federhall",
  gruppe: "Bearbeiten",
  baue(ctx) {
    const m = mischer(ctx, 0.4);
    const summe = verstaerker(ctx, 1);
    const kette = [];
    let vor = summe;
    for (let i = 0; i < STUFEN; i++) {
      const a = filter(ctx, "allpass", 1200, 0.6); // Q linear (beim Allpass rechnet Web Audio nicht in dB)
      vor.connect(a);
      vor = a;
      kette.push(a);
    }
    const feder = ctx.createDelay(0.5);
    feder.delayTime.value = 0.045;
    const tief = filter(ctx, "lowpass", 3500, 0.7);
    const rueck = verstaerker(ctx, 0.75);
    vor.connect(feder);
    feder.connect(tief).connect(rueck).connect(summe);
    feder.connect(m.nass);
    m.ein.connect(summe);
    const glatt = (p, v) => p.setTargetAtTime(v, ctx.currentTime, 0.02);
    return {
      ein: { ein: { art: "ton", ziel: m.ein } },
      aus: { aus: { art: "ton", knoten: m.aus } },
      regler: [
        { name: "laenge", text: "Länge", ...log(0.02, 0.2), wert: 0.045, einheit: "s", setze: (v) => glatt(feder.delayTime, v) },
        { name: "dispersion", text: "Dispersion", ...log(200, 5000), wert: 1200, einheit: "Hz", setze: (v) => kette.forEach((a) => glatt(a.frequency, v)) },
        { name: "spannung", text: "Spannung", ...log(0.2, 3), wert: 0.6, setze: (v) => kette.forEach((a) => glatt(a.Q, v)) },
        { name: "abklingen", text: "Abklingen", min: 0, max: 0.95, wert: 0.75, setze: (v) => glatt(rueck.gain, v) },
        { name: "daempfung", text: "Dämpfung", ...log(500, 12000), wert: 3500, einheit: "Hz", setze: (v) => glatt(tief.frequency, v) },
        { name: "mix", text: "Mix", min: 0, max: 1, wert: 0.4, setze: m.setze },
      ],
    };
  },
};

// ---------- Paulstretch ----------
// Dehnt den Eingang auf das 1- bis 100-fache, ohne Zeitlupe: Je Fenster bleiben die Beträge der Frequenzen, die Phasen
// werden zufällig, so verschmieren Anschläge zu einer Fläche. Der Eingang läuft in einen Ring von 30 s, der Lesekopf
// rückt Dehnung-mal langsamer vor. „Halten“ friert den Augenblick ein. Rechnung in worklets-unheimlich.js.
const paulstretch = {
  titel: "Paulstretch",
  gruppe: "Unheimlich",
  baue(ctx) {
    const m = mischer(ctx, 1);
    const k = new AudioWorkletNode(ctx, "paulstretch", { outputChannelCount: [2] });
    m.ein.connect(k).connect(m.nass);
    const sofort = (name) => (v) => (k.parameters.get(name).value = v);
    return {
      ein: { ein: { art: "ton", ziel: m.ein } },
      aus: { aus: { art: "ton", knoten: m.aus } },
      regler: [
        { name: "dehnung", text: "Dehnung", ...log(1, 100), wert: 8, einheit: "×", setze: sofort("dehnung") },
        { name: "fenster", text: "Fenster", ...log(0.05, 1), wert: 0.25, einheit: "s", setze: sofort("fenster") },
        { name: "halten", text: "Halten", min: 0, max: 1, schritt: 1, wert: 0, setze: sofort("halten") },
        { name: "mix", text: "Mix", min: 0, max: 1, wert: 1, setze: m.setze },
      ],
      weg: () => k.disconnect(),
    };
  },
};

export const DEHNUNG_MODULE = { federhall, paulstretch };
