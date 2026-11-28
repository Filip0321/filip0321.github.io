// Runde 38: Korpus. Ein Filter, der den Klang eines Modells nach einer echten Aufnahme biegt.
//
// Ein Instrument ist (grob) Quelle × Filter: die Saite oder das Rohr macht eine Schwingung mit vielen Obertönen, der
// Körper (Holz, Luft im Inneren, Trichter, Tonlöcher) verstärkt manche Frequenzen und schwächt andere. Gemessen mit
// werkzeuge/instrument-messen.py: das mittlere Spektrum vieler Aufnahmen, Sechstel-Oktave für Sechstel-Oktave, und
// dasselbe für das Modell bei denselben Tönen. Die Differenz steht in korpus-daten.js. Dieses Modul macht daraus
// einen Filter.
//
// Wie wird aus einer Kurve (dB je Band) ein Filter? Über eine Impulsantwort und Faltung (ConvolverNode):
//   1. die Kurve auf ein feines Frequenzraster legen (4096 Punkte, zwischen den Bändern linear in dB über log f)
//   2. MINIMALPHASIG machen: zu jeder Betragskurve gibt es viele Filter; der minimalphasige gibt seine Energie so
//      früh wie möglich ab, also ohne hörbare Verzögerung und ohne Vorecho (ein linearphasiger Filter hätte bei
//      4096 Punkten 43 ms Verzögerung). Rechnung über das Cepstrum (Oppenheim und Schafer): log|H| → inverse FFT →
//      die negative „Zeit“ auf die positive falten (Werte 1 … N/2 − 1 verdoppeln, den Rest auf 0) → FFT → exp → inverse
//      FFT. Das Ergebnis ist eine kurze Impulsantwort, die vorne beginnt.
//   3. die ersten 2048 Samples nehmen, am Ende weich ausblenden
// „Stärke“ multipliziert die dB-Kurve (0 = flach, 1 = wie gemessen, 1,5 = übertrieben). „Datei laden“ nimmt eine
// Kurve, die du mit dem Werkzeug aus deinen eigenen Aufnahmen gemessen hast.

import { verstaerker } from "./bausteine.js";
import { KORPUS, BAND_START, BAENDER_JE_OKTAVE } from "./korpus-daten.js";

// kleine komplexe FFT (radix 2, in place); rueck: inverse, schon durch N geteilt
function fft(re, im, rueck = false) {
  const N = re.length;
  for (let i = 1, j = 0; i < N; i++) {
    let bit = N >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= N; len <<= 1) {
    const w = ((rueck ? 2 : -2) * Math.PI) / len, wr = Math.cos(w), wi = Math.sin(w);
    for (let i = 0; i < N; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k, b = a + len / 2;
        const tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr; im[b] = im[a] - ti;
        re[a] += tr; im[a] += ti;
        const n = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = n;
      }
    }
  }
  if (rueck) for (let i = 0; i < N; i++) { re[i] /= N; im[i] /= N; }
}

// dB-Kurve (Bänder) → minimalphasige Impulsantwort
export function korpusAntwort(db, sr, staerke = 1, N = 4096, laenge = 2048) {
  const re = new Float64Array(N), im = new Float64Array(N);
  const B = db.length;
  for (let k = 0; k <= N / 2; k++) {
    const f = Math.max(1, (k * sr) / N);
    const pos = Math.max(0, Math.min(B - 1, BAENDER_JE_OKTAVE * Math.log2(f / BAND_START)));
    const i = Math.min(B - 2, Math.floor(pos)), r = pos - i;
    const wert = db[i] + (db[i + 1] - db[i]) * r;
    re[k] = (wert * staerke * Math.LN10) / 20; // ln|H|
    if (k > 0 && k < N / 2) re[N - k] = re[k];
  }
  fft(re, im, true); // Cepstrum (reell, symmetrisch)
  for (let n = 1; n < N / 2; n++) { re[n] *= 2; im[n] = 0; }
  for (let n = N / 2 + 1; n < N; n++) { re[n] = 0; im[n] = 0; }
  im[0] = 0; im[N / 2] = 0;
  fft(re, im); // log H_min
  for (let k = 0; k < N; k++) {
    const m = Math.exp(re[k]), ph = im[k];
    re[k] = m * Math.cos(ph);
    im[k] = m * Math.sin(ph);
  }
  fft(re, im, true);
  const h = new Float32Array(laenge), blende = 256;
  for (let n = 0; n < laenge; n++) h[n] = re[n] * (n > laenge - blende ? 0.5 + 0.5 * Math.cos((Math.PI * (n - laenge + blende)) / blende) : 1);
  return h;
}

const korpus = {
  titel: "Korpus",
  gruppe: "Bearbeiten",
  baue(ctx, { modul, melde }) {
    const ein = verstaerker(ctx, 1), trocken = verstaerker(ctx, 0), nass = verstaerker(ctx, 1), aus = verstaerker(ctx, 1);
    const falte = ctx.createConvolver();
    falte.normalize = false;
    ein.connect(trocken).connect(aus);
    ein.connect(falte).connect(nass).connect(aus);
    const w = { instrument: "geige", staerke: 1 };
    let info = null;
    const neu = () => {
      const k = w.instrument === "eigen" ? modul.werte.eigen : KORPUS[w.instrument];
      if (!k?.db) return;
      const h = korpusAntwort(k.db, ctx.sampleRate, w.staerke);
      const b = ctx.createBuffer(1, h.length, ctx.sampleRate);
      b.getChannelData(0).set(h);
      falte.buffer = b;
      if (info) info.textContent = `${k.name ?? "eigene Messung"}${k.quelle ? ` · ${k.quelle}` : ""}`;
    };
    return {
      ein: { ein: { art: "ton", ziel: ein } },
      aus: { aus: { art: "ton", knoten: aus } },
      regler: [
        { name: "staerke", text: "Stärke", min: 0, max: 1.5, wert: 1, setze: (v) => { w.staerke = v; neu(); } },
        { name: "mix", text: "Mix", min: 0, max: 1, wert: 1, setze: (m) => {
          trocken.gain.setTargetAtTime(Math.cos((m * Math.PI) / 2), ctx.currentTime, 0.02);
          nass.gain.setTargetAtTime(Math.sin((m * Math.PI) / 2), ctx.currentTime, 0.02);
        } },
      ],
      wahl: [{
        name: "instrument", text: "Korpus",
        optionen: [...Object.entries(KORPUS).map(([k, d]) => [k, d.name]), ["eigen", "eigene Messung"]],
        wert: "geige", setze: (v) => { w.instrument = v; neu(); },
      }],
      extra: (el) => {
        info = document.createElement("p");
        info.className = "korpus-info";
        el.append(info);
        const b = document.createElement("label");
        b.textContent = "Messung laden (JSON) ";
        const datei = document.createElement("input");
        datei.type = "file";
        datei.accept = ".json,application/json";
        datei.addEventListener("change", async () => {
          try {
            const d = JSON.parse(await datei.files[0].text());
            if (!Array.isArray(d.korpus_db)) throw new Error("keine korpus_db in der Datei (erst „korpus“ des Werkzeugs laufen lassen)");
            modul.werte.eigen = { name: d.name, db: d.korpus_db.map((v) => Math.max(-15, Math.min(15, v))) };
            // die Auswahl im Fenster auf „eigene Messung“ stellen (fenster.js merkt sich den Wert dann im Patch)
            let s = null;
            for (let p = el, i = 0; p && !s && i < 6; i++, p = p.parentElement) s = p.querySelector('select[data-wahl="instrument"]');
            if (s) {
              s.value = "eigen";
              s.dispatchEvent(new Event("change"));
            } else {
              w.instrument = "eigen";
              neu();
            }
          } catch (f) {
            melde?.(`Korpus: ${f.message}`);
          }
        });
        b.append(datei);
        el.append(b);
        neu();
      },
      weg: () => falte.disconnect(),
    };
  },
};

export const KORPUS_MODULE = { korpus };
