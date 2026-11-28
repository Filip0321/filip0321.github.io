// EQ 8 (wie Abletons EQ Eight): acht Bänder, jedes mit einer Art, einer Frequenz, einer Verstärkung und einer Güte.
// Bedient wird in der Kurve: waagrecht die Frequenz (logarithmisch, 20 Hz … 20 kHz), senkrecht die Verstärkung
// (±18 dB). ⌥-Ziehen oder das Mausrad über einem Punkt ändern die Güte, ein Doppelklick schaltet das Band an und aus.
// Dahinter läuft das Spektrum des Ausgangs. Unter der Kurve stehen nur die Knöpfe des gewählten Bands.
//
// Arten (je Band eine Kette aus Biquad-Filtern, wie Web Audio sie rechnet: Audio EQ Cookbook von R. Bristow-Johnson):
//   Tiefschnitt 12   Hochpass 2. Ordnung: unter der Frequenz fällt es mit 12 dB je Oktave
//   Tiefschnitt 48   vier Hochpässe hintereinander, 8. Ordnung, 48 dB je Oktave. Die Güten der vier Stufen sind die eines
//                    Butterworth-Filters (so flach wie möglich im Durchlass): Q_k = 1 / (2 cos((2k − 1)π / 16)), also
//                    0,510, 0,601, 0,900, 2,563. Ihr Produkt ist 1/√2: an der Frequenz genau −3 dB.
//   Kuhschwanz       Tiefen-Shelf: hebt oder senkt alles darunter; an der Frequenz die halbe Verstärkung
//   Glocke           hebt oder senkt ein Band um die Frequenz; die Güte sagt, wie schmal (Q = Mitte / Bandbreite)
//   Kerbe            schneidet ein schmales Band ganz heraus (Brummen bei 50 Hz, ein Pfeifen)
//   Höhen-Kuhschwanz Höhen-Shelf
//   Hochschnitt 12/48 wie Tiefschnitt, nach oben
// Die Güte ist hier das gewöhnliche (lineare) Q, 0,1 … 18 wie bei Ableton. Web Audio misst die Güte von Tief- und
// Hochpass in dB (Q_dB = 20 · log10 Q): umgerechnet. Beim 48er-Schnitt wirkt sie als Faktor auf die steilste Stufe
// (0,71 = reiner Butterworth, mehr = eine Resonanzspitze an der Kante). Kuhschwanz-Bänder ignorieren die Güte, wie
// Web Audio (Steilheit S = 1).
//
// Die Kurve: getFrequencyResponse rechnet für eine Liste von Frequenzen aus, wie stark ein Biquad sie durchlässt, mit
// genau der Formel, mit der er filtert. Hintereinander geschaltete Filter multiplizieren sich, in dB addieren sie sich.

import { log, verstaerker } from "./bausteine.js";
import { setzeWert } from "./fenster.js";

export const EQ8_ARTEN = [["tief48", "Tiefschnitt 48"], ["tief12", "Tiefschnitt 12"], ["kuh", "Kuhschwanz"], ["glocke", "Glocke"],
  ["kerbe", "Kerbe"], ["hochkuh", "Höhen-Kuhschwanz"], ["hoch12", "Hochschnitt 12"], ["hoch48", "Hochschnitt 48"]];
const BUTTERWORTH8 = [1, 3, 5, 7].map((k) => 1 / (2 * Math.cos((k * Math.PI) / 16)));
// Anfang: alle Bänder flach (0 dB), die beiden Schnitte aus
const ANFANG = [["tief12", 40, 0], ["kuh", 100, 1], ["glocke", 250, 1], ["glocke", 700, 1], ["glocke", 2000, 1], ["glocke", 5000, 1], ["hochkuh", 10000, 1], ["hoch12", 18000, 0]];
const mitVerstaerkung = (art) => art === "kuh" || art === "glocke" || art === "hochkuh";
const F_MIN = 20, F_MAX = 20000, DB = 18;

const eq8 = {
  titel: "EQ 8",
  gruppe: "Bearbeiten",
  baue(ctx, { bild, modul }) {
    const ein = verstaerker(ctx, 1), aus = verstaerker(ctx, 1), analyse = ctx.createAnalyser();
    analyse.fftSize = 4096;
    analyse.smoothingTimeConstant = 0.8;
    aus.connect(analyse);
    // je Band: Eingang, bis zu vier Biquads, Ausgang; die Bänder hintereinander
    const baender = ANFANG.map(([art, f, an]) => ({ art, f, g: 0, q: 0.71, an: !!an, ein: verstaerker(ctx, 1), aus: verstaerker(ctx, 1), filter: [] }));
    ein.connect(baender[0].ein);
    baender.forEach((b, i) => b.aus.connect(i < 7 ? baender[i + 1].ein : aus));
    const jetzt = () => ctx.currentTime;

    // Filterwerte eines Bands setzen (ohne neu zu verkabeln)
    const stelle = (b) => {
      const n = b.filter.length;
      b.filter.forEach((x, k) => {
        x.frequency.setTargetAtTime(b.f, jetzt(), 0.01);
        x.gain.setTargetAtTime(b.g, jetzt(), 0.01);
        if (b.art === "tief48" || b.art === "hoch48") {
          const q = BUTTERWORTH8[k] * (k === n - 1 ? b.q / Math.SQRT1_2 : 1);
          x.Q.setTargetAtTime(20 * Math.log10(q), jetzt(), 0.01);
        } else if (b.art === "tief12" || b.art === "hoch12") {
          x.Q.setTargetAtTime(20 * Math.log10(b.q), jetzt(), 0.01);
        } else {
          x.Q.setTargetAtTime(b.q, jetzt(), 0.01);
        }
      });
    };
    // ein Band neu verkabeln (Art geändert, an/aus)
    const baue1 = (b) => {
      b.ein.disconnect();
      b.filter.forEach((x) => x.disconnect());
      b.filter = [];
      if (!b.an) { b.ein.connect(b.aus); return; }
      const typ = { tief48: "highpass", tief12: "highpass", kuh: "lowshelf", glocke: "peaking", kerbe: "notch", hochkuh: "highshelf", hoch12: "lowpass", hoch48: "lowpass" }[b.art];
      const stufen = b.art === "tief48" || b.art === "hoch48" ? 4 : 1;
      for (let k = 0; k < stufen; k++) {
        const x = ctx.createBiquadFilter();
        x.type = typ;
        b.filter.push(x);
      }
      stelle(b);
      for (const x of b.filter) x.frequency.value = b.f;   // gleich am Ziel, nicht hingleiten (beim Bau hörbar)
      b.filter.reduce((a, x) => (a.connect(x), x), b.ein).connect(b.aus);
    };
    baender.forEach(baue1);

    let gewaehlt = 2;           // Band 3: eine Glocke, gleich etwas zum Ziehen
    const regler = [], wahl = [];
    baender.forEach((b, i) => {
      const n = i + 1;
      regler.push(
        { name: `f${n}`, text: `${n}: Frequenz`, ...log(F_MIN, F_MAX), wert: b.f, einheit: "Hz", setze: (v) => { b.f = v; stelle(b); } },
        { name: `g${n}`, text: `${n}: Verstärkung`, min: -DB, max: DB, wert: 0, einheit: "dB", setze: (v) => { b.g = v; stelle(b); } },
        { name: `q${n}`, text: `${n}: Güte`, ...log(0.1, 18), wert: 0.71, setze: (v) => { b.q = v; stelle(b); } },
      );
      wahl.push(
        { name: `typ${n}`, text: `${n}: Art`, optionen: EQ8_ARTEN, wert: b.art, setze: (v) => { b.art = v; baue1(b); } },
        { name: `an${n}`, text: `${n}: an`, optionen: [["1", "an"], ["0", "aus"]], wert: b.an ? "1" : "0", setze: (v) => { b.an = v === "1"; baue1(b); } },
      );
    });
    regler.push({ name: "gain", text: "Ausgang", min: -DB, max: DB, wert: 0, einheit: "dB", setze: (v) => aus.gain.setTargetAtTime(10 ** (v / 20), jetzt(), 0.02) });

    // ---------- die Kurve ----------
    const N = 240, frq = new Float32Array(N), betrag = new Float32Array(N), phase = new Float32Array(N), summe = new Float32Array(N);
    for (let i = 0; i < N; i++) frq[i] = F_MIN * (F_MAX / F_MIN) ** (i / (N - 1));
    const spektrum = new Float32Array(analyse.frequencyBinCount);
    let c = null, g = null;
    const xVonF = (f) => (Math.log(f / F_MIN) / Math.log(F_MAX / F_MIN)) * c.width;
    const fVonX = (x) => F_MIN * (F_MAX / F_MIN) ** Math.max(0, Math.min(1, x / c.width));
    const yVonDb = (db) => 6 + ((DB - Math.max(-DB, Math.min(DB, db))) / (2 * DB)) * (c.height - 12);
    const dbVonY = (y) => DB - ((y - 6) / (c.height - 12)) * 2 * DB;
    const punkt = (b) => [xVonF(b.f), yVonDb(mitVerstaerkung(b.art) ? b.g : 0)];
    const zeichne = () => {
      if (!g || c.offsetParent === null) return;
      const B = c.width, H = c.height, farbe = getComputedStyle(c).color;
      g.clearRect(0, 0, B, H);
      // Spektrum (Analyser in dBFS, −100 … 0) als schwache Fläche
      analyse.getFloatFrequencyData(spektrum);
      g.fillStyle = farbe;
      g.globalAlpha = 0.12;
      g.beginPath();
      g.moveTo(0, H);
      const ny = ctx.sampleRate / 2;
      for (let x = 0; x < B; x += 2) {
        const f = fVonX(x), k = Math.min(spektrum.length - 1, Math.round((f / ny) * spektrum.length));
        const db = Number.isFinite(spektrum[k]) ? spektrum[k] : -100;
        g.lineTo(x, H - Math.max(0, Math.min(1, (db + 100) / 100)) * H);
      }
      g.lineTo(B, H);
      g.fill();
      // Raster: 100 Hz, 1 kHz, 10 kHz; 0 dB und ±6, ±12
      g.globalAlpha = 0.3;
      for (const hz of [100, 1000, 10000]) g.fillRect(Math.round(xVonF(hz)), 0, 1, H);
      for (const db of [-12, -6, 0, 6, 12]) g.fillRect(0, Math.round(yVonDb(db)), B, db === 0 ? 1 : 0.5);
      // je Band seine Kurve (schwach), dazu die Summe
      summe.fill(1);
      g.lineWidth = 1;
      for (const b of baender) {
        if (!b.an || !b.filter.length) continue;
        const eigen = new Float32Array(N).fill(1);
        for (const x of b.filter) {
          x.getFrequencyResponse(frq, betrag, phase);
          for (let i = 0; i < N; i++) eigen[i] *= betrag[i];
        }
        for (let i = 0; i < N; i++) summe[i] *= eigen[i];
        g.globalAlpha = baender.indexOf(b) === gewaehlt ? 0.45 : 0.18;
        g.beginPath();
        for (let i = 0; i < N; i++) {
          const x = (i / (N - 1)) * B, y = yVonDb(20 * Math.log10(Math.max(1e-6, eigen[i])));
          i ? g.lineTo(x, y) : g.moveTo(x, y);
        }
        g.stroke();
      }
      g.globalAlpha = 1;
      g.strokeStyle = farbe;
      g.lineWidth = 2;
      g.beginPath();
      for (let i = 0; i < N; i++) {
        const x = (i / (N - 1)) * B, y = yVonDb(20 * Math.log10(Math.max(1e-6, summe[i])));
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
      // Punkte mit Nummer; aus: hohl
      g.font = "10px 'Courier Prime', monospace";
      g.textAlign = "center";
      g.textBaseline = "middle";
      baender.forEach((b, i) => {
        const [x, y] = punkt(b);
        g.beginPath();
        g.arc(x, y, i === gewaehlt ? 8 : 6.5, 0, 2 * Math.PI);
        g.fillStyle = b.an ? farbe : "transparent";
        g.globalAlpha = b.an ? 1 : 0.6;
        g.fill();
        g.lineWidth = 1.5;
        g.stroke();
        g.fillStyle = b.an ? getComputedStyle(document.body).backgroundColor || "#111" : farbe;
        g.fillText(String(i + 1), x, y + 0.5);
      });
      g.globalAlpha = 1;
    };
    const jedesBild = () => zeichne();   // auch ohne Änderung: das Spektrum läuft

    // nur die Knöpfe des gewählten Bands zeigen
    let fenster = null;
    const zeigeBand = () => {
      if (!fenster) return;
      for (const e of fenster.querySelectorAll("input[data-regler], select[data-wahl]")) {
        const name = e.dataset.regler ?? e.dataset.wahl, m = /^(?:f|g|q|typ|an)(\d)$/.exec(name);
        const label = e.closest("label");
        if (m && label) label.hidden = Number(m[1]) - 1 !== gewaehlt;
      }
      for (const k of fenster.querySelectorAll(".eq8-band")) k.classList.toggle("an", Number(k.dataset.band) === gewaehlt);
    };

    return {
      ein: { ein: { art: "ton", ziel: ein } },
      aus: { aus: { art: "ton", knoten: aus } },
      regler,
      wahl,
      extra: (el, m) => {
        const ich = m ?? modul;
        fenster = el.closest(".fenster") ?? el.parentElement ?? el;
        c = document.createElement("canvas");
        c.width = 480;
        c.height = 200;
        c.className = "schirm malbar";
        c.title = "Punkt ziehen: Frequenz und Verstärkung · ⌥-Ziehen oder Rad: Güte · Doppelklick: Band an/aus";
        el.append(c);
        g = c.getContext("2d");
        // Bandwahl 1 … 8
        const leiste = document.createElement("div");
        leiste.className = "eq8-baender";
        baender.forEach((_, i) => {
          const k = document.createElement("button");
          k.type = "button";
          k.className = "eq8-band";
          k.dataset.band = String(i);
          k.textContent = String(i + 1);
          k.addEventListener("click", (ev) => { ev.stopPropagation(); gewaehlt = i; zeigeBand(); });
          leiste.append(k);
        });
        el.append(leiste);
        bild.add(jedesBild);
        requestAnimationFrame(zeigeBand);
        zeigeBand();

        // Maus: nächster Punkt (innerhalb 14 Bildpunkte) wird gewählt und gezogen
        const ort = (ev) => {
          const r = c.getBoundingClientRect();
          return [((ev.clientX - r.left) / r.width) * c.width, ((ev.clientY - r.top) / r.height) * c.height];
        };
        const naechster = (x, y) => {
          let best = -1, d = 14 * 14;
          baender.forEach((b, i) => {
            const [px, py] = punkt(b), dd = (px - x) ** 2 + (py - y) ** 2;
            if (dd < d) { d = dd; best = i; }
          });
          return best;
        };
        let zug = null;
        c.addEventListener("pointerdown", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          const [x, y] = ort(ev), i = naechster(x, y);
          if (i < 0) return;
          gewaehlt = i;
          zeigeBand();
          try { c.setPointerCapture(ev.pointerId); } catch {}
          zug = { i, y0: y, q0: baender[i].q };
        });
        c.addEventListener("pointermove", (ev) => {
          if (!zug) return;
          const b = baender[zug.i], n = zug.i + 1, [x, y] = ort(ev);
          if (ev.altKey) {
            // Güte: nach oben schmaler (mehr Q), exponentiell, damit 0,1 … 18 in einen Zug passt
            setzeWert(ich, `q${n}`, Math.max(0.1, Math.min(18, zug.q0 * Math.exp((zug.y0 - y) * 0.02))));
          } else {
            zug.y0 = y; zug.q0 = b.q;
            setzeWert(ich, `f${n}`, Math.round(fVonX(x) * 10) / 10);
            if (mitVerstaerkung(b.art)) setzeWert(ich, `g${n}`, Math.round(dbVonY(y) * 10) / 10);
          }
        });
        const los = () => (zug = null);
        c.addEventListener("pointerup", los);
        c.addEventListener("pointercancel", los);
        c.addEventListener("dblclick", (ev) => {
          ev.stopPropagation();
          const [x, y] = ort(ev), i = naechster(x, y);
          if (i < 0) return;
          setzeWert(ich, `an${i + 1}`, baender[i].an ? "0" : "1");
        });
        c.addEventListener("wheel", (ev) => {
          const [x, y] = ort(ev), i = naechster(x, y), j = i >= 0 ? i : gewaehlt;
          ev.preventDefault();
          ev.stopPropagation();
          setzeWert(ich, `q${j + 1}`, Math.max(0.1, Math.min(18, baender[j].q * Math.exp(-ev.deltaY * 0.002))));
        }, { passive: false });
      },
      weg: () => bild.delete(jedesBild),
    };
  },
};

export const EQ8_MODULE = { eq8 };
