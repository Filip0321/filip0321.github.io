// Runde 37: Ton-Programme für Glitch, Unheimliches und Klänge, die sich nie wiederholen.
// Eigene Datei neben worklets.js, geladen von main.js mit ctx.audioWorklet.addModule.
//
//   stotterer      wiederholt das gerade Gespielte im Takt (Buffer Repeat): vorwärts, rückwärts, fallend
//   bandstopp      Tonband bremst bis zum Stillstand und läuft wieder an
//   cdspringer     eine springende CD: Mini-Schleifen, Aussetzer, hängende Samples
//   codec          zu wenig Bitrate: nur die lautesten Frequenzen bleiben, der Rest fällt in Löcher
//   unterton       Untertonreihe f/2, f/3 … wie das Mixtur-Trautonium (Oskar Sala, „Die Vögel“)
//   freqschieber   verschiebt alle Frequenzen um gleich viele Hertz (Hilbert-Transformation)
//   shepard        ein Ton, der endlos steigt (oder fällt) und nie höher wird
//   risset         ein Rhythmus, der endlos schneller wird
//   endloshall     Feedback-Delay-Netz: Hall, der nie aufhört, einfriert oder wächst
//   metall         gestrichenes Metall, Waterphone: Resonatoren, dauernd angeregt
//   koernerwolke   Granularwolke aus dem Eingang: tausend kleine Stücke, nie zweimal gleich
//
// Takt-Ereignisse kommen als Nachricht { zeit } (Zeit der Audio-Uhr). Jedes Programm prüft je Sample, ob ein
// bestelltes Ereignis fällig ist: jetzt = currentTime + i / sampleRate (wie Tropfen in worklets.js).

const TAU = 2 * Math.PI;

// ---------- Ringpuffer (für alles, was in die Vergangenheit greift) ----------
class Ring {
  constructor(sekunden) {
    this.n = Math.ceil(sekunden * sampleRate);
    this.d = new Float32Array(this.n);
    this.w = 0; // nächste Schreibstelle
  }
  schreibe(x) {
    this.d[this.w] = x;
    this.w = this.w + 1 === this.n ? 0 : this.w + 1;
  }
  // Wert an einer (gebrochenen) Stelle, linear zwischen zwei Samples
  lies(stelle) {
    let s = stelle % this.n;
    if (s < 0) s += this.n;
    const i = Math.floor(s), f = s - i, j = i + 1 === this.n ? 0 : i + 1;
    return this.d[i] + (this.d[j] - this.d[i]) * f;
  }
}

// Ereignisse in Zeitordnung, fällig ab ihrer Zeit
class Bestellungen {
  constructor() {
    this.liste = [];
  }
  dazu(e) {
    this.liste.push(e);
    this.liste.sort((a, b) => a.zeit - b.zeit);
  }
  faellig(jetzt) {
    return this.liste.length && this.liste[0].zeit <= jetzt ? this.liste.shift() : null;
  }
}

// ---------- Stotterer (Buffer Repeat) ----------
// Ein Takt greift das Stück, das GERADE eben lief (die letzte Achtel, Sechzehntel …), und spielt es n-mal hintereinander.
// So arbeiten Geräte wie dfx Buffer Override oder Abletons Beat Repeat. „Fallen“: jede Wiederholung etwas langsamer
// (tiefer), wie ein Band, das ausläuft. An den Kanten jedes Stücks eine 3-ms-Blende, sonst knackt jeder Sprung.
class Stotterer extends AudioWorkletProcessor {
  constructor() {
    super();
    this.ring = [new Ring(8), new Ring(8)];
    this.bestellt = new Bestellungen();
    this.port.onmessage = (e) => this.bestellt.dazu(e.data);
    this.aktiv = null;
    this.nass = 0; // 0 = Eingang, 1 = Wiederholung (gleitet, damit Ein- und Ausstieg nicht knacken)
  }
  process([ein], [aus]) {
    const n = aus[0].length, dt = 1 / sampleRate;
    const blende = Math.max(1, Math.round(0.003 * sampleRate));
    for (let i = 0; i < n; i++) {
      const xl = ein[0]?.[i] ?? 0, xr = ein[1]?.[i] ?? xl;
      this.ring[0].schreibe(xl);
      this.ring[1].schreibe(xr);
      const e = this.bestellt.faellig(currentTime + i * dt);
      if (e) {
        const laenge = Math.max(blende * 4, Math.min(this.ring[0].n - 1, Math.round(e.laenge * sampleRate)));
        // das Stück endet jetzt: es beginnt „laenge“ Samples vor der Schreibstelle
        this.aktiv = { anfang: this.ring[0].w - laenge, laenge, pos: 0, rate: 1, runde: 0, wdh: Math.max(1, e.wdh), rueck: e.rueck, fall: 2 ** (-(e.fall || 0) / 12) };
      }
      let yl = xl, yr = xr;
      const a = this.aktiv;
      if (a) {
        const p = a.rueck ? a.laenge - 1 - a.pos : a.pos;
        const g = Math.min(1, a.pos / blende, (a.laenge - a.pos) / blende);
        yl = this.ring[0].lies(a.anfang + p) * g;
        yr = this.ring[1].lies(a.anfang + p) * g;
        a.pos += a.rate;
        if (a.pos >= a.laenge) {
          a.pos -= a.laenge;
          a.runde += 1;
          a.rate *= a.fall;
          if (a.runde >= a.wdh) this.aktiv = null;
        }
      }
      // weich zwischen Eingang und Wiederholung wechseln
      this.nass += ((this.aktiv ? 1 : 0) - this.nass) * (1 / blende);
      aus[0][i] = xl + (yl - xl) * this.nass;
      if (aus[1]) aus[1][i] = xr + (yr - xr) * this.nass;
    }
    return true;
  }
}
registerProcessor("stotterer", Stotterer);

// ---------- Bandstopp ----------
// Ein Lesekopf liest aus dem Ringpuffer mit veränderlichem Tempo. Normal: Tempo 1, also genau das, was hereinkommt.
// Stopp: das Tempo fällt in „bremsen“ Sekunden auf 0. Der Ton wird tiefer UND langsamer zugleich (wie bei einem echten
// Band oder Plattenspieler: Tonhöhe und Tempo hängen zusammen). Danach Stille, dann Anlauf: das Tempo steigt wieder
// auf 1. Der Lesekopf liegt jetzt hinter dem Eingang zurück; nach dem Anlauf blendet er in 50 ms wieder auf „live“.
class Bandstopp extends AudioWorkletProcessor {
  constructor() {
    super();
    this.ring = [new Ring(30), new Ring(30)];
    this.bestellt = new Bestellungen();
    this.port.onmessage = (e) => this.bestellt.dazu(e.data);
    this.zustand = "live"; // live | bremsen | still | anlauf | zurueck
    this.kopf = 0;
    this.tempo = 1;
    this.w = { bremsen: 1, anlauf: 0.6, halten: 0.5, selbst: true };
    this.warte = 0;
    this.zurueck = 0;
  }
  process([ein], [aus]) {
    const n = aus[0].length, dt = 1 / sampleRate;
    for (let i = 0; i < n; i++) {
      const xl = ein[0]?.[i] ?? 0, xr = ein[1]?.[i] ?? xl;
      this.ring[0].schreibe(xl);
      this.ring[1].schreibe(xr);
      const e = this.bestellt.faellig(currentTime + i * dt);
      if (e) {
        if (e.werte) Object.assign(this.w, e.werte);
        if (e.art === "stopp" && (this.zustand === "live" || this.zustand === "zurueck")) {
          this.zustand = "bremsen";
          this.kopf = this.ring[0].w - 1;
          this.tempo = 1;
        } else if (e.art === "anlauf" && (this.zustand === "still" || this.zustand === "bremsen")) this.zustand = "anlauf";
      }
      const z = this.zustand;
      let yl = xl, yr = xr;
      if (z !== "live") {
        if (z === "bremsen") {
          this.tempo -= 1 / (Math.max(0.01, this.w.bremsen) * sampleRate);
          if (this.tempo <= 0) {
            this.tempo = 0;
            this.zustand = "still";
            this.warte = this.w.halten * sampleRate;
          }
        } else if (z === "still") {
          if (this.w.selbst && --this.warte <= 0) this.zustand = "anlauf";
        } else if (z === "anlauf") {
          this.tempo += 1 / (Math.max(0.01, this.w.anlauf) * sampleRate);
          if (this.tempo >= 1) {
            this.tempo = 1;
            this.zustand = "zurueck";
            this.zurueck = 0;
          }
        }
        // Tempo² als Lautstärke beim Bremsen: ein langsames Band wird auch leiser (weniger Induktion am Kopf)
        const g = Math.min(1, this.tempo * 1.5);
        const vl = this.ring[0].lies(this.kopf) * g, vr = this.ring[1].lies(this.kopf) * g;
        this.kopf += this.tempo;
        if (this.zustand === "zurueck") {
          this.zurueck += 1 / (0.05 * sampleRate);
          const m = Math.min(1, this.zurueck);
          yl = vl + (xl - vl) * m;
          yr = vr + (xr - vr) * m;
          if (m >= 1) this.zustand = "live";
        } else {
          yl = vl;
          yr = vr;
        }
      }
      aus[0][i] = yl;
      if (aus[1]) aus[1][i] = yr;
    }
    return true;
  }
}
registerProcessor("bandstopp", Bandstopp);

// ---------- CD-Springer ----------
// Eine verkratzte CD: der Laser verliert die Spur und springt. Drei Fehler, zufällig verteilt (Poisson):
//   Schleife   ein winziges Stück (20–300 ms) hängt und wiederholt sich ein paarmal
//   Aussetzer  Stille, kurz (die Fehlerkorrektur gibt auf)
//   hängen     ein einzelnes Sample bleibt stehen, das gibt ein Summen in der Höhe der Wiederholung
// Ohne Blenden: das harte Knacken an den Kanten gehört zum Klang.
class CdSpringer extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: "dichte", defaultValue: 0.5, minValue: 0 },
      { name: "groesse", defaultValue: 0.08, minValue: 0.005 },
      { name: "wdh", defaultValue: 6, minValue: 1 },
      { name: "aussetzer", defaultValue: 0.2, minValue: 0, maxValue: 1 },
    ];
  }
  constructor() {
    super();
    this.ring = [new Ring(4), new Ring(4)];
    this.bestellt = new Bestellungen();
    this.port.onmessage = (e) => this.bestellt.dazu(e.data);
    this.fehler = null;
  }
  starte(p, i) {
    const art = Math.random();
    const aus = p.aussetzer[0];
    if (art < aus * 0.6) this.fehler = { art: "still", rest: Math.round((0.02 + Math.random() * 0.15) * sampleRate) };
    else if (art < aus) this.fehler = { art: "haengen", rest: Math.round((0.002 + Math.random() * 0.02) * sampleRate), l: this.ring[0].lies(this.ring[0].w - 1), r: this.ring[1].lies(this.ring[1].w - 1) };
    else {
      const laenge = Math.max(32, Math.round(p.groesse[0] * (0.3 + 0.7 * Math.random()) * sampleRate));
      const wdh = 1 + Math.floor(Math.random() * p.wdh[0]);
      this.fehler = { art: "schleife", anfang: this.ring[0].w - laenge, laenge, pos: 0, rest: laenge * wdh };
    }
  }
  process([ein], [aus], p) {
    const n = aus[0].length, dt = 1 / sampleRate, chance = p.dichte[0] / sampleRate;
    for (let i = 0; i < n; i++) {
      const xl = ein[0]?.[i] ?? 0, xr = ein[1]?.[i] ?? xl;
      this.ring[0].schreibe(xl);
      this.ring[1].schreibe(xr);
      if (this.bestellt.faellig(currentTime + i * dt) || (!this.fehler && Math.random() < chance)) this.starte(p, i);
      let yl = xl, yr = xr;
      const f = this.fehler;
      if (f) {
        if (f.art === "still") yl = yr = 0;
        else if (f.art === "haengen") {
          yl = f.l;
          yr = f.r;
        } else {
          yl = this.ring[0].lies(f.anfang + f.pos);
          yr = this.ring[1].lies(f.anfang + f.pos);
          f.pos = f.pos + 1 === f.laenge ? 0 : f.pos + 1;
        }
        if (--f.rest <= 0) this.fehler = null;
      }
      aus[0][i] = yl;
      if (aus[1]) aus[1][i] = yr;
    }
    return true;
  }
}
registerProcessor("cdspringer", CdSpringer);

// ---------- FFT (für den Codec) ----------
// Radix-2, in place, Länge N als Zweierpotenz. Vorwärts mit e^(−iωt); rückwärts mit +, dann durch N teilen.
class FFT {
  constructor(N) {
    this.N = N;
    this.cos = new Float32Array(N / 2);
    this.sin = new Float32Array(N / 2);
    for (let i = 0; i < N / 2; i++) {
      this.cos[i] = Math.cos((TAU * i) / N);
      this.sin[i] = Math.sin((TAU * i) / N);
    }
    this.um = new Uint32Array(N);
    const bits = Math.log2(N);
    for (let i = 0; i < N; i++) {
      let r = 0;
      for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b);
      this.um[i] = r;
    }
  }
  rechne(re, im, rueck) {
    const N = this.N;
    for (let i = 0; i < N; i++) {
      const j = this.um[i];
      if (j > i) {
        let t = re[i]; re[i] = re[j]; re[j] = t;
        t = im[i]; im[i] = im[j]; im[j] = t;
      }
    }
    const vz = rueck ? 1 : -1;
    for (let groesse = 2; groesse <= N; groesse <<= 1) {
      const halb = groesse >> 1, schritt = N / groesse;
      for (let s = 0; s < N; s += groesse) {
        for (let k = 0; k < halb; k++) {
          const wr = this.cos[k * schritt], wi = vz * this.sin[k * schritt];
          const a = s + k, b = a + halb;
          const tr = re[b] * wr - im[b] * wi, ti = re[b] * wi + im[b] * wr;
          re[b] = re[a] - tr; im[b] = im[a] - ti;
          re[a] += tr; im[a] += ti;
        }
      }
    }
    if (rueck) for (let i = 0; i < N; i++) { re[i] /= N; im[i] /= N; }
  }
}

// ---------- Codec (zu wenig Bitrate) ----------
// So sparen MP3, AAC und Opus: der Ton wird in kurze Fenster zerlegt, jedes Fenster in Frequenzen (hier eine FFT mit
// 1024 Punkten, alle 128 Samples ein neues Fenster), und nur was laut genug ist, bekommt Bits. Bei zu wenig Bitrate
// bleiben nur die lautesten Frequenzen übrig: das Spektrum wird löchrig, Töne zwitschern („Birdies“), und vor jedem
// Schlag hört man ein leises Vorecho (das Fenster ist länger als der Schlag). Genau das passiert hier:
//   Bitrate      wie viele Frequenzen je Fenster überleben (die lautesten)
//   Bandbreite   darüber wird alles weggeschnitten (wie bei 64 kbit/s, wo bei 11 kHz Schluss ist)
//   flackern     ein Teil der überlebenden fällt zufällig doch weg: das Zwitschern
//   Stufen       die Lautstärken der übrigen werden grob gerundet (in dB-Stufen)
// Hann-Fenster beim Zerlegen und beim Zusammensetzen; bei 8-facher Überlappung addieren sich die Quadrate zu 3.
class Codec extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: "bitrate", defaultValue: 0.3, minValue: 0, maxValue: 1 },
      { name: "bandbreite", defaultValue: 11000, minValue: 500 },
      { name: "flackern", defaultValue: 0.2, minValue: 0, maxValue: 1 },
      { name: "stufen", defaultValue: 3, minValue: 0 },
    ];
  }
  constructor() {
    super();
    this.N = 1024;
    this.H = 128;
    this.fft = new FFT(this.N);
    this.fenster = new Float32Array(this.N);
    for (let i = 0; i < this.N; i++) this.fenster[i] = 0.5 - 0.5 * Math.cos((TAU * i) / this.N);
    this.kanal = [0, 1].map(() => ({ ein: new Float32Array(this.N), aus: new Float32Array(this.N + this.H) }));
    this.re = new Float32Array(this.N);
    this.im = new Float32Array(this.N);
    this.betrag = new Float32Array(this.N / 2 + 1);
    this.sortiert = new Float32Array(this.N / 2 + 1);
  }
  rahmen(k, p) {
    const N = this.N, re = this.re, im = this.im, w = this.fenster;
    for (let i = 0; i < N; i++) { re[i] = k.ein[i] * w[i]; im[i] = 0; }
    this.fft.rechne(re, im, false);
    const halb = N / 2, grenze = Math.min(halb, Math.round((p.bandbreite[0] / sampleRate) * N));
    for (let b = 0; b <= halb; b++) this.betrag[b] = b < grenze ? Math.hypot(re[b], im[b]) : 0;
    // die K lautesten behalten: K wächst mit der Bitrate von 4 bis alle
    const K = Math.max(4, Math.round(4 + p.bitrate[0] ** 2 * (halb - 4)));
    this.sortiert.set(this.betrag);
    this.sortiert.sort();
    const schwelle = this.sortiert[halb + 1 - K];
    const flackern = p.flackern[0], stufe = p.stufen[0];
    for (let b = 0; b <= halb; b++) {
      let g = 0;
      const m = this.betrag[b];
      if (m >= schwelle && m > 1e-9 && Math.random() >= flackern * 0.5) {
        g = 1;
        if (stufe > 0) {
          // Lautstärke in dB auf Stufen runden, dann den Faktor zurückrechnen
          const db = 20 * Math.log10(m), gerundet = Math.round(db / stufe) * stufe;
          g = 10 ** ((gerundet - db) / 20);
        }
      }
      re[b] *= g; im[b] *= g;
      if (b > 0 && b < halb) { re[N - b] = re[b]; im[N - b] = -im[b]; } // reelles Signal: Spiegelbild
    }
    this.fft.rechne(re, im, true);
    for (let i = 0; i < N; i++) k.aus[i] += (re[i] * w[i]) / 3;
  }
  process([ein], [aus], p) {
    const H = this.H, N = this.N;
    for (let c = 0; c < aus.length && c < 2; c++) {
      const k = this.kanal[c], x = ein[c] ?? ein[0];
      // neue 128 Samples hinten anhängen
      k.ein.copyWithin(0, H);
      for (let i = 0; i < H; i++) k.ein[N - H + i] = x ? x[i] ?? 0 : 0;
      this.rahmen(k, p);
      // die ersten 128 sind fertig (alle Fenster, die sie überdecken, sind addiert)
      for (let i = 0; i < H; i++) aus[c][i] = k.aus[i];
      k.aus.copyWithin(0, H);
      k.aus.fill(0, N - H);
    }
    return true;
  }
}
registerProcessor("codec", Codec);

// ---------- Unterton (Mixtur-Trautonium) ----------
// Obertöne liegen ÜBER einem Ton: f, 2f, 3f … Untertöne darunter: f/2, f/3, f/4 … Oskar Sala baute ab 1948 ins
// Trautonium Frequenzteiler ein: ein Zähler, der nur jede n-te Schwingung weitergibt, erzeugt genau f/n. Mischt man
// mehrere solche Teiler, entstehen „Mixturen“ mit krummen Akkorden, die es auf keiner Tastatur gibt. Damit entstanden
// die Vogelschreie in Hitchcocks „Die Vögel“ (1963).
// Hier ebenso: ein Haupt-Sägezahn, und jeder Unterton zählt dessen Durchläufe. Teiler n: die Phase des Untertons ist
// (Durchläufe mod n + Hauptphase) / n. Damit bleiben alle Untertöne fest mit dem Grundton verkoppelt, wie bei
// Salas Zählern. Jeder Sägezahn mit PolyBLEP geglättet (gegen Klirren an der Sprungstelle).
function polyBlep(t, dt) {
  if (t < dt) { const x = t / dt; return x + x - x * x - 1; }
  if (t > 1 - dt) { const x = (t - 1) / dt; return x * x + x + x + 1; }
  return 0;
}
class Unterton extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: "frequenz", defaultValue: 440, minValue: 5, automationRate: "a-rate" },
      { name: "tonhoehe", defaultValue: 0, automationRate: "a-rate" },
      { name: "n1", defaultValue: 2, minValue: 1, maxValue: 24, automationRate: "k-rate" },
      { name: "n2", defaultValue: 3, minValue: 1, maxValue: 24, automationRate: "k-rate" },
      { name: "n3", defaultValue: 4, minValue: 1, maxValue: 24, automationRate: "k-rate" },
      { name: "n4", defaultValue: 5, minValue: 1, maxValue: 24, automationRate: "k-rate" },
      { name: "p0", defaultValue: 0.5, minValue: 0, automationRate: "k-rate" },
      { name: "p1", defaultValue: 0.4, minValue: 0, automationRate: "k-rate" },
      { name: "p2", defaultValue: 0.3, minValue: 0, automationRate: "k-rate" },
      { name: "p3", defaultValue: 0, minValue: 0, automationRate: "k-rate" },
      { name: "p4", defaultValue: 0, minValue: 0, automationRate: "k-rate" },
      { name: "puls", defaultValue: 0, minValue: 0, maxValue: 1, automationRate: "k-rate" },
    ];
  }
  constructor() {
    super();
    this.phase = 0;
    this.zaehler = 0; // Durchläufe des Grundtons, modulo 24·23·22… groß genug (alle Teiler bis 24 passen in 720720)
  }
  process(_, [aus], p) {
    const L = aus[0], n = L.length;
    const teiler = [1, p.n1[0], p.n2[0], p.n3[0], p.n4[0]].map((v) => Math.max(1, Math.round(v)));
    const pegel = [p.p0[0], p.p1[0], p.p2[0], p.p3[0], p.p4[0]];
    const summe = pegel.reduce((a, b) => a + b, 0) || 1;
    const puls = p.puls[0];
    for (let i = 0; i < n; i++) {
      const f = (p.frequenz.length > 1 ? p.frequenz[i] : p.frequenz[0]) * 2 ** (p.tonhoehe.length > 1 ? p.tonhoehe[i] : p.tonhoehe[0]);
      const dt = Math.min(0.5, Math.max(0, f / sampleRate));
      this.phase += dt;
      if (this.phase >= 1) {
        this.phase -= 1;
        this.zaehler = (this.zaehler + 1) % 720720;
      }
      let y = 0;
      for (let k = 0; k < 5; k++) {
        if (!pegel[k]) continue;
        const nn = teiler[k], t = ((this.zaehler % nn) + this.phase) / nn, d = dt / nn;
        // Sägezahn (2t − 1) geglättet; mit „puls“ zur Rechteckwelle überblenden (Säge minus verschobene Säge)
        let v = 2 * t - 1 - polyBlep(t, d);
        if (puls > 0) {
          let t2 = t + 0.5;
          if (t2 >= 1) t2 -= 1;
          v = v * (1 - puls) + (v - (2 * t2 - 1 - polyBlep(t2, d))) * 0.5 * puls;
        }
        y += v * pegel[k];
      }
      L[i] = (y / summe) * 0.6;
    }
    for (let c = 1; c < aus.length; c++) aus[c].set(L);
    return true;
  }
}
registerProcessor("unterton", Unterton);

// ---------- Frequenzschieber (Bode) ----------
// Ein Tonhöhen-Verschieber (Transponieren) MULTIPLIZIERT alle Frequenzen: aus 100, 200, 300 Hz wird 200, 400, 600 Hz,
// die Obertöne bleiben harmonisch. Ein Frequenzschieber ADDIERT: +50 Hz macht aus 100, 200, 300 Hz 150, 250, 350 Hz.
// Das sind keine Obertöne mehr: es klingt metallisch, glockig, wie ein falsch eingestelltes Funkgerät (Einseitenband:
// genau so klingt eine verstimmte Kurzwellen-Stimme).
// Rechnung: aus dem Signal x macht ein Hilbert-Filter zwei Fassungen, die überall um 90° gegeneinander verschoben
// sind (I und Q, zwei Ketten aus Allpässen nach Olli Niemitalo). Dann I·cos(ωt) − Q·sin(ωt): alle Frequenzen um ω/2π
// verschoben (das gilt, wenn Q dem I nachläuft; hier läuft es voraus, darum steht unten I·cos + Q·sin). Mit
// Rückkopplung läuft der Ton durch den Schieber immer wieder: eine endlose Spirale nach oben oder unten.
const HILBERT_A = [0.6923878, 0.9360654322959, 0.9882295226860, 0.9987488452737].map((a) => a * a);
const HILBERT_B = [0.4021921162426, 0.8561710882420, 0.9722909545651, 0.9952884791278].map((a) => a * a);
class Allpasskette {
  constructor(k) {
    this.k = k;
    this.z = new Float64Array(k.length * 4); // je Abschnitt x1, x2, y1, y2
  }
  lauf(x) {
    const z = this.z, k = this.k;
    for (let s = 0; s < k.length; s++) {
      const o = s * 4;
      const y = k[s] * (x + z[o + 3]) - z[o + 1];
      z[o + 1] = z[o]; z[o] = x;
      z[o + 3] = z[o + 2]; z[o + 2] = y;
      x = y;
    }
    return x;
  }
}
class Freqschieber extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: "verschiebung", defaultValue: 30, automationRate: "a-rate" },
      { name: "rueck", defaultValue: 0, minValue: 0, maxValue: 0.97, automationRate: "k-rate" },
      { name: "mix", defaultValue: 1, minValue: 0, maxValue: 1, automationRate: "k-rate" },
      { name: "gegen", defaultValue: 0, minValue: 0, maxValue: 1, automationRate: "k-rate" }, // 1: rechts verschiebt nach unten
    ];
  }
  constructor() {
    super();
    this.k = [0, 1].map(() => ({ a: new Allpasskette(HILBERT_A), b: new Allpasskette(HILBERT_B), verz: 0, letztes: 0 }));
    this.phase = 0;
  }
  process([ein], [aus], p) {
    const n = aus[0].length, rueck = p.rueck[0], mix = p.mix[0], gegen = p.gegen[0] > 0.5;
    for (let i = 0; i < n; i++) {
      const f = p.verschiebung.length > 1 ? p.verschiebung[i] : p.verschiebung[0];
      this.phase += f / sampleRate;
      this.phase -= Math.floor(this.phase);
      const c = Math.cos(TAU * this.phase), s = Math.sin(TAU * this.phase);
      for (let ch = 0; ch < aus.length && ch < 2; ch++) {
        const k = this.k[ch], x = ein[ch]?.[i] ?? ein[0]?.[i] ?? 0;
        const rein = x + Math.tanh(k.letztes * rueck);
        const I = k.verz;
        k.verz = k.a.lauf(rein); // ein Sample Verzögerung im ersten Zweig gehört zum Entwurf
        const Q = k.b.lauf(rein);
        // Korrektur (Mac-App, Test stufe5): Mit diesem Allpass-Paar eilt Q dem I um 90° VORAUS. Dann verschiebt
        // I·cos − Q·sin nach UNTEN (+100 Hz machte aus 1000 Hz 900 Hz). Mit + geht „Hz“ in die Richtung, die es anzeigt.
        const y = ch === 1 && gegen ? I * c - Q * s : I * c + Q * s;
        k.letztes = y;
        aus[ch][i] = x * (1 - mix) + y * mix;
      }
    }
    return true;
  }
}
registerProcessor("freqschieber", Freqschieber);

// ---------- Shepard-Ton ----------
// Roger Shepard (1964): zehn Sinustöne im Abstand je einer Oktave, über allen eine Glocke als Lautstärke (laut in der
// Mitte, leise an den Rändern). Steigen alle zusammen, verschwindet oben einer im Leisen, und unten taucht leise ein
// neuer auf. Das Ohr hört nur: es steigt. Nach einer Oktave ist alles genau wie am Anfang, und es steigt weiter.
// Jean-Claude Risset machte daraus ein Gleiten (1968). Hier beides: gleiten mit „Tempo“ oder Stufen je Takt.
class Shepard extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: "tempo", defaultValue: 1, automationRate: "a-rate" }, // Halbtöne je Sekunde, negativ = fallen
      { name: "mitte", defaultValue: 400, minValue: 20, automationRate: "k-rate" },
      { name: "breite", defaultValue: 1.6, minValue: 0.3, automationRate: "k-rate" }, // Glockenbreite in Oktaven
      { name: "pegel", defaultValue: 0.4, minValue: 0, automationRate: "k-rate" },
    ];
  }
  constructor() {
    super();
    this.Z = 10;
    this.lage = 0; // 0 … 1: wo in der Oktave wir sind
    this.phasen = new Float64Array(this.Z);
    this.bestellt = new Bestellungen();
    this.port.onmessage = (e) => this.bestellt.dazu(e.data);
    this.ziel = null; // Stufen: auf diese Lage zugleiten
  }
  process(_, [aus], p) {
    const L = aus[0], n = L.length, Z = this.Z, dt = 1 / sampleRate;
    const mitte = p.mitte[0], breite = p.breite[0], pegel = p.pegel[0];
    const tief = mitte * 2 ** (-Z / 2);
    for (let i = 0; i < n; i++) {
      const e = this.bestellt.faellig(currentTime + i * dt);
      if (e) this.ziel = (this.ziel ?? this.lage) + e.schritt / 12;
      if (this.ziel !== null) {
        // Stufen: in 40 ms zur nächsten Stufe gleiten
        const d = this.ziel - this.lage;
        this.lage += d * Math.min(1, dt / 0.04);
        if (Math.abs(d) < 1e-5) {
          this.lage = this.ziel;
          this.ziel = null; // angekommen: bis zum nächsten Takt steht der Ton (Tempo 0 lässt ihn stehen)
        }
      } else this.lage += ((p.tempo.length > 1 ? p.tempo[i] : p.tempo[0]) / 12) * dt;
      // über die Oktavgrenze: alle Töne rücken eine Stelle weiter, die Phase nimmt jeder mit (kein Knacken)
      while (this.lage >= 1) {
        this.lage -= 1;
        if (this.ziel !== null) this.ziel -= 1;
        for (let k = Z - 1; k > 0; k--) this.phasen[k] = this.phasen[k - 1];
        this.phasen[0] = 0;
      }
      while (this.lage < 0) {
        this.lage += 1;
        if (this.ziel !== null) this.ziel += 1;
        for (let k = 0; k < Z - 1; k++) this.phasen[k] = this.phasen[k + 1];
        this.phasen[Z - 1] = 0;
      }
      let y = 0;
      for (let k = 0; k < Z; k++) {
        const okt = k + this.lage; // Oktaven über dem tiefsten
        const f = tief * 2 ** okt;
        const abstand = (okt - Z / 2) / breite;
        const a = Math.exp(-0.5 * abstand * abstand);
        this.phasen[k] += f * dt;
        this.phasen[k] -= Math.floor(this.phasen[k]);
        if (f < sampleRate / 2) y += a * Math.sin(TAU * this.phasen[k]);
      }
      L[i] = y * pegel * 0.35;
    }
    for (let c = 1; c < aus.length; c++) aus[c].set(L);
    return true;
  }
}
registerProcessor("shepard", Shepard);

// ---------- Risset-Rhythmus ----------
// Dasselbe Prinzip für den Takt: vier Schlagschichten, jede doppelt so schnell wie die vorige. Alle werden langsam
// schneller; die schnellste wird dabei leiser und verschwindet, eine neue, langsame taucht leise auf. Nach einem
// „Zyklus“ ist alles wie am Anfang, und doch hat man die ganze Zeit Beschleunigung gehört.
// Damit die Schichten im Gleichschritt bleiben (Schicht k+1 schlägt genau zwischen die Schläge von k), gibt es nur
// EINE Phase Φ für die langsamste; Schicht k schlägt, wenn Φ · 2^k eine ganze Zahl überschreitet. Beim Umlauf wird
// aus Schicht k die Schicht k+1, also Φ halbieren.
class Risset extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: "tempo", defaultValue: 60, minValue: 10, automationRate: "k-rate" }, // Schläge je Minute der langsamsten
      { name: "zyklus", defaultValue: 20, minValue: 1, automationRate: "k-rate" }, // Sekunden für eine Verdopplung
      { name: "richtung", defaultValue: 1, automationRate: "k-rate" }, // 1 schneller, −1 langsamer
      { name: "tonhoehe", defaultValue: 120, minValue: 20, automationRate: "k-rate" },
      { name: "klang", defaultValue: 1, automationRate: "k-rate" }, // 0 Klick, 1 Trommel, 2 Rauschen
      { name: "pegel", defaultValue: 0.6, minValue: 0, automationRate: "k-rate" },
    ];
  }
  constructor() {
    super();
    this.S = 4;
    this.q = 0; // 0 … 1: wie weit im Zyklus
    this.phi = 0;
    this.vorher = new Float64Array(this.S);
    this.stimmen = [];
  }
  process(_, [aus], p) {
    const L = aus[0], n = L.length, dt = 1 / sampleRate, S = this.S;
    const richtung = p.richtung[0] >= 0 ? 1 : -1, klang = Math.round(p.klang[0]), f0 = p.tonhoehe[0], pegel = p.pegel[0];
    for (let i = 0; i < n; i++) {
      this.q += (richtung * dt) / p.zyklus[0];
      if (this.q >= 1) { this.q -= 1; this.phi /= 2; for (let k = S - 1; k > 0; k--) this.vorher[k] = this.vorher[k - 1]; this.vorher[0] = (this.phi % 1); }
      if (this.q < 0) { this.q += 1; this.phi *= 2; for (let k = 0; k < S - 1; k++) this.vorher[k] = this.vorher[k + 1]; this.vorher[S - 1] = (this.phi * 2 ** (S - 1)) % 1; }
      this.phi += ((p.tempo[0] * 2 ** this.q) / 60) * dt;
      if (this.phi >= 16) this.phi -= 16; // ändert keine Schicht: 16 · 2^k ist ganz
      for (let k = 0; k < S; k++) {
        const ph = (this.phi * 2 ** k) % 1;
        if (ph < this.vorher[k] && this.stimmen.length < 32) {
          // Glocke über die Schichten: Mitte laut, die äußersten leise
          const a = 0.5 - 0.5 * Math.cos((TAU * (k + this.q)) / S);
          if (a > 0.003) this.stimmen.push({ t: 0, a });
        }
        this.vorher[k] = ph;
      }
      let y = 0;
      for (let s = this.stimmen.length - 1; s >= 0; s--) {
        const v = this.stimmen[s];
        let x;
        if (klang === 0) x = (v.t < 0.002 ? (Math.random() * 2 - 1) : 0) * 1.5;
        else if (klang === 2) x = (Math.random() * 2 - 1) * Math.exp(-v.t / 0.03) * 0.6;
        else {
          v.ph = (v.ph ?? 0) + f0 * (1 + 3 * Math.exp(-v.t / 0.012)) * dt;
          x = Math.sin(TAU * v.ph) * Math.exp(-v.t / 0.09);
        }
        y += x * v.a;
        v.t += dt;
        if (v.t > (klang === 1 ? 0.6 : 0.2)) this.stimmen.splice(s, 1);
      }
      L[i] = Math.tanh(y * pegel);
    }
    for (let c = 1; c < aus.length; c++) aus[c].set(L);
    return true;
  }
}
registerProcessor("risset", Risset);

// ---------- Endloshall (Feedback-Delay-Netz) ----------
// Acht Verzögerungen mit teilerfremden Längen (Primzahlen, damit die Echos nie gleichzeitig zurückkommen und kein
// Ton herausklingelt). Ihre Ausgänge werden mit einer Hadamard-Matrix gemischt und wieder hineingegeben: jede Leitung
// bekommt etwas von allen. Die Matrix verliert keine Energie (orthogonal); die Länge des Nachhalls bestimmt allein der
// Faktor je Leitung: g = 10^(−3 · Länge / (T60 · fs)), dann ist der Hall nach T60 Sekunden um 60 dB leiser
// (Jot und Chaigne, 1991). Ein Tiefpass je Leitung: hohe Frequenzen sterben schneller, wie in echter Luft.
//   einfrieren   g = 1, kein neuer Eingang: der Klang steht für immer (ein Ton wird zur Fläche)
//   wachsen      g knapp über 1, mit sanfter Begrenzung (tanh): der Hall schwillt an, bis er sättigt
// Langsame Modulation der Längen verhindert, dass der eingefrorene Klang metallisch erstarrt.
const FDN_LAENGEN = [1031, 1327, 1523, 1871, 2053, 2459, 2803, 3109];
class Endloshall extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: "nachhall", defaultValue: 8, minValue: 0.1, automationRate: "k-rate" },
      { name: "groesse", defaultValue: 1, minValue: 0.2, maxValue: 4, automationRate: "k-rate" },
      { name: "daempfung", defaultValue: 0.3, minValue: 0, maxValue: 0.99, automationRate: "k-rate" },
      { name: "modulation", defaultValue: 0.3, minValue: 0, maxValue: 1, automationRate: "k-rate" },
      { name: "mix", defaultValue: 0.5, minValue: 0, maxValue: 1, automationRate: "k-rate" },
      { name: "modus", defaultValue: 0, automationRate: "k-rate" }, // 0 normal, 1 einfrieren, 2 wachsen
    ];
  }
  constructor() {
    super();
    this.M = 8;
    this.lang = 16384;
    this.puffer = Array.from({ length: this.M }, () => new Float32Array(this.lang));
    this.w = 0;
    this.lp = new Float64Array(this.M);
    this.lfo = Array.from({ length: this.M }, (_, i) => ({ ph: Math.random(), f: 0.07 + i * 0.023 }));
    this.y = new Float64Array(this.M);
  }
  process([ein], [aus], p) {
    const n = aus[0].length, M = this.M, lang = this.lang;
    const modus = Math.round(p.modus[0]), T60 = p.nachhall[0], gr = p.groesse[0], dmp = p.daempfung[0], mod = p.modulation[0] * 8, mix = p.mix[0];
    const laengen = FDN_LAENGEN.map((l) => Math.min(lang - 20, l * gr * (sampleRate / 48000)));
    const g = laengen.map((l) => (modus === 1 ? 1 : modus === 2 ? 1.004 : 10 ** ((-3 * l) / (T60 * sampleRate))));
    const daempfen = modus === 1 ? 0 : dmp;
    const rein = modus === 1 ? 0 : 1;
    for (let i = 0; i < n; i++) {
      const xl = ein[0]?.[i] ?? 0, xr = ein[1]?.[i] ?? xl;
      // lesen (mit langsam wanderndem Abstand, linear zwischen zwei Samples)
      for (let k = 0; k < M; k++) {
        const o = this.lfo[k];
        o.ph += o.f / sampleRate;
        if (o.ph >= 1) o.ph -= 1;
        let s = this.w - laengen[k] - mod * (1 + Math.sin(TAU * o.ph));
        s = ((s % lang) + lang) % lang;
        const a = Math.floor(s), f = s - a, b = a + 1 === lang ? 0 : a + 1, d = this.puffer[k];
        let v = d[a] + (d[b] - d[a]) * f;
        this.lp[k] = v * (1 - daempfen) + this.lp[k] * daempfen;
        this.y[k] = this.lp[k];
      }
      // Hadamard 8×8 in drei Schritten (schnelle Walsh-Hadamard-Transformation), dann durch √8
      const y = this.y;
      for (let h = 1; h < M; h <<= 1) for (let a = 0; a < M; a += h << 1) for (let b = a; b < a + h; b++) {
        const u = y[b], v = y[b + h];
        y[b] = u + v;
        y[b + h] = u - v;
      }
      let ol = 0, or = 0;
      for (let k = 0; k < M; k++) {
        const v = (y[k] / Math.SQRT2 / 2) * g[k];
        // Eingang links in die geraden, rechts in die ungeraden Leitungen, mit wechselndem Vorzeichen
        const x = (k & 1 ? xr : xl) * (k & 2 ? -1 : 1) * 0.5 * rein;
        this.puffer[k][this.w] = modus === 2 ? Math.tanh(v + x) : v + x;
        if (k & 1) or += this.lp[k];
        else ol += this.lp[k];
      }
      this.w = this.w + 1 === lang ? 0 : this.w + 1;
      aus[0][i] = xl * (1 - mix) + ol * 0.5 * mix;
      if (aus[1]) aus[1][i] = xr * (1 - mix) + or * 0.5 * mix;
    }
    return true;
  }
}
registerProcessor("endloshall", Endloshall);

// ---------- Metall (gestrichen, Waterphone) ----------
// Ein Stück Metall schwingt in Moden: jede Mode ein gedämpfter Resonator mit eigener Frequenz. Ihr Verhältnis zum
// Grundton hängt von der Form ab (Fletcher und Rossing, „The Physics of Musical Instruments“):
//   Stab (frei)   1 : 2,76 : 5,40 : 8,93 : 13,34 …     Platte (rund)   1 : 1,59 : 2,14 : 2,30 : 2,65 …
//   Schale        1 : 2,7 : 5,1 : 8,3 … (ungefähre Werte einer Klangschale)
//   Waterphone    Stäbe verschiedener Länge (zufällige Verhältnisse je Instanz), dazu Wasser im Körper
// Angeschlagen (Takt) klingt es wie eine Glocke. Gestrichen (Druck > 0) bekommt es dauernd Energie: Rauschen,
// rau durch kleine Ruckler wie ein Bogen, der haftet und rutscht. „Wasser“ verbiegt die Moden langsam auf und ab: das
// ist das Jaulen des Waterphones (in Horrorfilmen seit den 1970ern).
const MODEN = {
  stab: [1, 2.756, 5.404, 8.933, 13.344, 18.638, 24.81, 31.86, 39.8, 48.6],
  platte: [1, 1.594, 2.136, 2.296, 2.653, 2.918, 3.156, 3.501, 3.6, 4.06],
  schale: [1, 2.71, 5.15, 8.27, 12.0, 16.3, 21.2, 26.7, 32.8, 39.5],
};
class Metall extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: "frequenz", defaultValue: 220, minValue: 10, automationRate: "k-rate" },
      { name: "tonhoehe", defaultValue: 0, automationRate: "k-rate" },
      { name: "druck", defaultValue: 0.3, minValue: 0, automationRate: "a-rate" },
      { name: "rauheit", defaultValue: 0.3, minValue: 0, maxValue: 1, automationRate: "k-rate" },
      { name: "abklingen", defaultValue: 3, minValue: 0.02, automationRate: "k-rate" },
      { name: "wasser", defaultValue: 0, minValue: 0, maxValue: 1, automationRate: "k-rate" },
      { name: "pegel", defaultValue: 0.5, minValue: 0, automationRate: "k-rate" },
    ];
  }
  constructor() {
    super();
    this.M = 10;
    this.material = "stab";
    this.zufall = Array.from({ length: this.M }, (_, k) => 1 + k * 0.33 + Math.random() * 0.3);
    this.z = new Float64Array(this.M * 2); // y1, y2 je Mode
    this.lfo = Array.from({ length: this.M }, () => ({ ph: Math.random(), f: 0.1 + Math.random() * 0.6 }));
    this.bestellt = new Bestellungen();
    this.port.onmessage = (e) => (e.data.material ? (this.material = e.data.material) : this.bestellt.dazu(e.data));
    this.schlag = 0;
    this.bogen = 0;
    this.ruck = 0;
  }
  process(_, [aus], p) {
    const n = aus[0].length, M = this.M, dt = 1 / sampleRate;
    const f0 = p.frequenz[0] * 2 ** p.tonhoehe[0], rau = p.rauheit[0], T = p.abklingen[0], wasser = p.wasser[0];
    const verh = this.material === "waterphone" ? this.zufall : MODEN[this.material] ?? MODEN.stab;
    // Koeffizienten einmal je Block (128 Samples), das Wasser bewegt sich langsam genug
    const b1 = new Float64Array(M), b2 = new Float64Array(M), amp = new Float64Array(M);
    for (let k = 0; k < M; k++) {
      const o = this.lfo[k];
      o.ph += (o.f * n) / sampleRate;
      o.ph -= Math.floor(o.ph);
      const f = f0 * verh[k] * (1 + wasser * 0.05 * Math.sin(TAU * o.ph));
      if (f >= sampleRate * 0.45) { amp[k] = 0; continue; }
      const tau = T / (1 + k * 0.4); // hohe Moden sterben schneller
      const r = Math.exp(-dt / tau), w = (TAU * f) / sampleRate;
      b1[k] = 2 * r * Math.cos(w);
      b2[k] = -r * r;
      // Verstärkung so, dass Rauschen am Eingang gleich laut herauskommt, egal wie lang die Mode klingt und wie hoch
      // sie liegt: die Leistung eines Resonators wächst mit 1 / ((1 − r) · sin²ω), also mal √(1 − r) · sin ω
      amp[k] = (2.5 * Math.sqrt(1 - r) * Math.sin(w)) / Math.sqrt(k + 1);
    }
    const L = aus[0];
    for (let i = 0; i < n; i++) {
      if (this.bestellt.faellig(currentTime + i * dt)) this.schlag = 1;
      // Anregung: Schlag (kurzer Rauschstoß) + Bogen (gefiltertes Rauschen mit Rucklern)
      let x = 0;
      if (this.schlag > 0.001) {
        x += (Math.random() * 2 - 1) * this.schlag * 12;
        this.schlag *= 0.97;
      }
      const druck = p.druck.length > 1 ? p.druck[i] : p.druck[0];
      if (druck > 0) {
        if (Math.random() < rau * 0.01) this.ruck = 1; // haften und rutschen
        this.ruck *= 0.995;
        this.bogen = this.bogen * 0.7 + (Math.random() * 2 - 1) * 0.3;
        x += druck * (this.bogen * (1 - rau * 0.5) + this.ruck * (Math.random() - 0.5) * rau * 4);
      }
      let y = 0;
      for (let k = 0; k < M; k++) {
        if (!amp[k]) continue;
        const o = k * 2;
        const v = b1[k] * this.z[o] + b2[k] * this.z[o + 1] + x * amp[k];
        this.z[o + 1] = this.z[o];
        this.z[o] = v;
        y += v;
      }
      L[i] = Math.tanh(y * p.pegel[0] * 1.5);
    }
    for (let c = 1; c < aus.length; c++) aus[c].set(L);
    return true;
  }
}
registerProcessor("metall", Metall);

// ---------- Körnerwolke ----------
// Granularsynthese (Iannis Xenakis, Curtis Roads): der Eingang läuft ständig in einen Puffer der letzten Sekunden.
// Daraus werden Körner geschnitten, 10 bis 500 ms lang, jedes mit einer weichen Hülle (Hann), aus zufälliger
// Vergangenheit, mit eigener Tonhöhe und eigenem Platz im Stereobild. Hundert solche je Sekunde verschmelzen zu einer
// Wolke. Weil jedes Korn neu gewürfelt wird, wiederholt sich nichts. „Einfrieren“ hält den Puffer an: die Wolke
// lebt dann für immer von denselben Sekunden.
class Koernerwolke extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: "dichte", defaultValue: 30, minValue: 0, automationRate: "k-rate" },
      { name: "groesse", defaultValue: 0.12, minValue: 0.005, automationRate: "k-rate" },
      { name: "streuung", defaultValue: 2, minValue: 0, automationRate: "k-rate" },
      { name: "tonhoehe", defaultValue: 0, automationRate: "k-rate" },
      { name: "tonstreuung", defaultValue: 0, minValue: 0, automationRate: "k-rate" },
      { name: "rueckwaerts", defaultValue: 0, minValue: 0, maxValue: 1, automationRate: "k-rate" },
      { name: "breite", defaultValue: 0.7, minValue: 0, maxValue: 1, automationRate: "k-rate" },
      { name: "frieren", defaultValue: 0, automationRate: "k-rate" },
      { name: "pegel", defaultValue: 0.7, minValue: 0, automationRate: "k-rate" },
    ];
  }
  constructor() {
    super();
    this.ring = new Ring(10);
    this.koerner = [];
  }
  process([ein], [aus], p) {
    const n = aus[0].length, frieren = p.frieren[0] > 0.5;
    const chance = p.dichte[0] / sampleRate, gr = p.groesse[0], streu = Math.min(9, p.streuung[0]);
    const L = aus[0], R = aus[1] ?? aus[0];
    for (let i = 0; i < n; i++) {
      if (!frieren) this.ring.schreibe(((ein[0]?.[i] ?? 0) + (ein[1]?.[i] ?? ein[0]?.[i] ?? 0)) * 0.5);
      if (Math.random() < chance && this.koerner.length < 64) {
        const laenge = Math.max(64, Math.round(gr * (0.6 + 0.8 * Math.random()) * sampleRate));
        const halbton = p.tonhoehe[0] + ((Math.random() * 2 - 1) * p.tonstreuung[0]) / 100;
        const rate = 2 ** (halbton / 12) * (Math.random() < p.rueckwaerts[0] ? -1 : 1);
        // Start in der Vergangenheit: so weit zurück, dass das Korn (auch schneller abgespielt) nicht ins Jetzt läuft
        const zurueck = laenge * Math.abs(rate) + 16 + Math.random() * streu * sampleRate;
        const pan = 0.5 + (Math.random() - 0.5) * p.breite[0];
        this.koerner.push({ pos: this.ring.w - zurueck + (rate < 0 ? laenge * -rate : 0), rate, t: 0, laenge, l: Math.cos(pan * Math.PI / 2), r: Math.sin(pan * Math.PI / 2) });
      }
      let yl = 0, yr = 0;
      for (let k = this.koerner.length - 1; k >= 0; k--) {
        const c = this.koerner[k];
        const h = 0.5 - 0.5 * Math.cos((TAU * c.t) / c.laenge);
        const v = this.ring.lies(c.pos) * h;
        yl += v * c.l;
        yr += v * c.r;
        c.pos += c.rate;
        if (++c.t >= c.laenge) this.koerner.splice(k, 1);
      }
      // bei vielen Körnern nicht lauter werden: grob durch √(Körner gleichzeitig)
      const g = (1.6 * p.pegel[0]) / Math.sqrt(1 + p.dichte[0] * gr * 0.5);
      L[i] = yl * g;
      if (R !== L) R[i] = yr * g;
    }
    return true;
  }
}
registerProcessor("koernerwolke", Koernerwolke);

// ---------- Paulstretch ----------
// Paul Nascas Verfahren (2006): ein Klang auf das 1- bis 100-fache gedehnt, ohne nach Zeitlupe zu klingen. Je Fenster
// (Hann, N Samples, nächste Zweierpotenz zu „Fenster“ Sekunden): FFT, Beträge behalten, Phasen zufällig, zurück, noch
// einmal Hann, mit Abstand N/4 überlappend addieren. Der Lesekopf rückt je Fenster nur N/4 / Dehnung vor.
// Lautstärke: Mit Zufallsphasen sind die Fenster unkorreliert, es addieren sich Leistungen, nicht Amplituden:
// Var(y) = Σ w² · σ² / c² mit Σ w² = 1,5 (Hann, 75 % Überlappung) und σ² = Eingangsleistung · mittel(w²) = · 0,375,
// also c = √(1,5 · 0,375) = 0,75 (die 1,5 kohärenter Fenster wären 6 dB zu leise).
// Live: Der Eingang läuft in einen Ring von 30 s; der Lesekopf bleibt mindestens ein Fenster hinter dem Schreibkopf und
// höchstens 30 s. „Halten“ hält den Lesekopf an, und der Ring nimmt nichts mehr auf (Freeze). Mono (linker Kanal),
// auf beide Ausgänge. Genau wie PaulstretchM im Klangkern (module7.cpp).
class Paulstretch extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: "dehnung", defaultValue: 8, minValue: 1, maxValue: 100, automationRate: "k-rate" },
      { name: "fenster", defaultValue: 0.25, minValue: 0.01, maxValue: 2, automationRate: "k-rate" },
      { name: "halten", defaultValue: 0, minValue: 0, maxValue: 1, automationRate: "k-rate" },
    ];
  }
  constructor() {
    super();
    this.ring = new Float32Array(Math.ceil(30 * sampleRate));
    this.geschrieben = 0;
    this.lese = 0;
    this.n = 0;
    this.stelle(0.25);
  }
  stelle(sek) {
    let k = 6;
    while (2 ** (k + 1) <= sek * sampleRate && k < 17) k++;
    if (Math.abs(2 ** (k + 1) - sek * sampleRate) < Math.abs(2 ** k - sek * sampleRate) && k < 17) k++;
    const n = 2 ** k;
    if (n === this.n) return;
    this.n = n;
    this.fft = new FFT(n);
    this.ola = new Float32Array(n);
    this.re = new Float32Array(n);
    this.im = new Float32Array(n);
    this.hann = new Float32Array(n);
    for (let i = 0; i < n; i++) this.hann[i] = 0.5 - 0.5 * Math.cos((TAU * i) / n);
    this.olaPos = 0;
    this.bisFenster = 0;
  }
  fenster(dehnung, halten) {
    const n = this.n, cap = this.ring.length, re = this.re, im = this.im;
    if (this.lese > this.geschrieben - n) this.lese = Math.max(0, this.geschrieben - n);
    if (this.lese < this.geschrieben - cap + n) this.lese = this.geschrieben - cap + n;
    const a = Math.floor(this.lese);
    for (let i = 0; i < n; i++) {
      let m = (a + i) % cap;
      if (m < 0) m += cap;
      re[i] = this.ring[m] * this.hann[i];
      im[i] = 0;
    }
    this.fft.rechne(re, im, false);
    for (let k = 1; k < n / 2; k++) {
      const b = Math.hypot(re[k], im[k]), ph = Math.random() * TAU;
      re[k] = b * Math.cos(ph); im[k] = b * Math.sin(ph);
      re[n - k] = re[k]; im[n - k] = -im[k];
    }
    re[0] = Math.abs(re[0]); im[0] = 0; re[n / 2] = Math.abs(re[n / 2]); im[n / 2] = 0;
    this.fft.rechne(re, im, true);
    for (let i = 0; i < n; i++) this.ola[(this.olaPos + i) % n] += (re[i] * this.hann[i]) / 0.75;
    if (!halten) this.lese += n / 4 / dehnung;
  }
  process(inputs, outputs, p) {
    this.stelle(p.fenster[0]);
    const x = inputs[0][0], out = outputs[0], cap = this.ring.length;
    const dehnung = Math.max(1, p.dehnung[0]), halten = p.halten[0] > 0.5;
    for (let i = 0; i < out[0].length; i++) {
      if (!halten) { this.ring[this.geschrieben % cap] = x ? x[i] : 0; this.geschrieben++; }
      if (this.bisFenster <= 0) { this.fenster(dehnung, halten); this.bisFenster = this.n / 4; }
      this.bisFenster--;
      const y = this.ola[this.olaPos];
      this.ola[this.olaPos] = 0;
      this.olaPos = (this.olaPos + 1) % this.n;
      for (const c of out) c[i] = y;
    }
    return true;
  }
}
registerProcessor("paulstretch", Paulstretch);
