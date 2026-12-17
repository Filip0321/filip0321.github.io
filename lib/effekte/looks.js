// Looks aus den MacApps (Auftrag O-7, LOOKS-SAMMLUNG.md): Dreamy, PS1 und verwaschene Farbe.
// Wie jeder Effekt der Sammlung nur eine Beschreibung (sammlung.js); der Kopf mit bild, uv, aufloesung, zeit und den
// Bausteinen (hell, zufall, bayer4 …) steht in hilfen.js.

// ---------- Dreamy (Orton-Effekt) ----------
// Michael Orton (1980er, Dia-Film): zwei Aufnahmen desselben Motivs, eine scharf, eine unscharf, beide überbelichtet,
// übereinander. Hier: die weiche Kopie b (Kreisscheibe aus 48 Proben auf der Goldenen-Winkel-Spirale, wie Bloom) wird
// aufgehellt, dann „Screen“ mit dem scharfen Bild (1 − (1 − a)(1 − b): wird nur heller) und darauf „Multiplizieren“
// mit der weichen Kopie (dunkelt wieder ab und gibt den Kanten den Schleier). Ergebnis: scharfe Linien unter einem
// leuchtenden Dunst, die Schatten satter. Mischung regelt, wie viel davon über dem Original liegt.
const DREAMY = {
  id: "dreamy",
  name: "Dreamy (Orton)",
  gruppe: "Licht, Kanten, Zeit",
  shader: /* glsl */ `
uniform float weich, aufhellen, mischung, warm;
void main() {
  vec4 o = texture(bild, uv);
  vec3 b = vec3(0.0);
  float r = weich * aufloesung.y * 0.01;
  for (int i = 0; i < 48; i++) {
    float w = float(i) * 2.39996;
    float a = sqrt((float(i) + 0.5) / 48.0);
    b += texture(bild, uv + vec2(cos(w), sin(w)) * a * r / aufloesung).rgb;
  }
  b = clamp(b / 48.0 * aufhellen, 0.0, 1.0);
  b *= mix(vec3(1.0), vec3(1.08, 1.0, 0.9), warm);
  vec3 s = 1.0 - (1.0 - o.rgb) * (1.0 - b);       // Screen: heller
  vec3 m = clamp(s * mix(vec3(1.0), b, 0.6), 0.0, 1.0);   // Multiplizieren mit der weichen Kopie, nicht ganz (sonst zu dunkel)
  farbe = vec4(mix(o.rgb, m, mischung), o.a);
}`,
  regler: [
    {
      gruppe: "Einstellungen",
      regler: [
        { name: "weich", text: "Weichheit", min: 0.2, max: 6, schritt: 0.05, wert: 2 },
        { name: "aufhellen", text: "Aufhellen", min: 0.5, max: 2.5, schritt: 0.01, wert: 1.2 },
        { name: "mischung", text: "Mischung", min: 0, max: 1, schritt: 0.01, wert: 0.6 },
        { name: "warm", text: "Wärme", min: 0, max: 1, schritt: 0.01, wert: 0.3 },
      ],
    },
  ],
};

// ---------- PS1 ----------
// Die PlayStation (1994) rechnete 320 × 240 Bildpunkte mit 15 Bit Farbe (5 je Kanal, 32 Stufen) und glich die groben
// Stufen mit einem 4 × 4-Bayer-Muster aus (Dithering); dazu wackelten die Ecken, weil die Geometrie ohne Nachkommastellen
// rechnete. Auf ein Bild übertragen: auf eine kleine Breite rastern (nächster Nachbar, keine Glättung), die Farbe auf
// 2^Bits Stufen mit Bayer-Schwelle runden, und die Zeilen in Gruppen um ganze Pixel versetzen, wechselnd mit der Zeit.
const PS1 = {
  id: "ps1",
  name: "PS1",
  gruppe: "Pixel und Druck",
  zeitabhaengig: true,
  lebendig: true,
  shader: /* glsl */ `
uniform float breite, bits, dither, wackeln;
void main() {
  vec2 n = vec2(breite, floor(breite * aufloesung.y / aufloesung.x));   // Raster im Seitenverhältnis des Bildes
  vec2 p = floor(uv * n);
  // Wackeln: Gruppen von 8 Zeilen springen um ganze Pixel, 12-mal je Sekunde neu
  float gruppe = floor(p.y / 8.0), takt = floor(zeit * 12.0);
  p.x += floor((zufall(vec2(gruppe, takt)) - 0.5) * 2.0 * wackeln + 0.5);
  vec3 c = texture(bild, (p + 0.5) / n).rgb;
  float stufen = exp2(bits) - 1.0;
  float s = (bayer4(p) - 0.5) * dither;
  c = floor(c * stufen + 0.5 + s) / stufen;
  farbe = vec4(clamp(c, 0.0, 1.0), 1.0);
}`,
  regler: [
    {
      gruppe: "Einstellungen",
      regler: [
        { name: "breite", text: "Breite (Pixel)", min: 80, max: 640, schritt: 8, wert: 320 },
        { name: "bits", text: "Bits je Farbe", min: 2, max: 8, schritt: 1, wert: 5 },
        { name: "dither", text: "Dithering", min: 0, max: 1, schritt: 0.05, wert: 1 },
        { name: "wackeln", text: "Wackeln (Pixel)", min: 0, max: 4, schritt: 0.5, wert: 0.5 },
      ],
    },
  ],
};

// ---------- Verblasster Film ----------
// (Bis 10.12. hieß er „Verwaschene Farbe“. Filip meint mit „verwaschen“ aber weiche Farbwolken wie oto Specimen, siehe
// VERWASCHEN unten; dieser hier ist ein verblasster Film.) Wie ein altes Foto oder ein verblasster Film: Das Schwarz wird angehoben (nie ganz dunkel), das Weiß gesenkt, die
// Farbe nimmt ab, und Schatten und Lichter bekommen getrennt einen Stich („Split Toning“: Schatten kühl, Lichter warm,
// oder umgekehrt). Die Kurve ist linear zwischen Schwarzwert und Weißwert; der Stich wird nach Helligkeit gemischt.
const VERBLASST = {
  id: "verblasst",
  name: "Verblasster Film",
  gruppe: "Film und Kamera",
  shader: /* glsl */ `
uniform float schwarz, weiss, saettigung, schattenWinkel, lichterWinkel, stich;
vec3 richtung(float grad) {
  float w = radians(grad);
  return vec3(cos(w), cos(w - 2.0944), cos(w + 2.0944)) * 0.5;   // ein Farbton als Abweichung von Grau
}
void main() {
  vec4 o = texture(bild, uv);
  float y = hell(o.rgb);
  vec3 c = mix(vec3(y), o.rgb, saettigung);
  c = schwarz + c * (weiss - schwarz);
  c += stich * (richtung(schattenWinkel) * (1.0 - y) + richtung(lichterWinkel) * y) * 0.2;
  farbe = vec4(clamp(c, 0.0, 1.0), o.a);
}`,
  regler: [
    {
      gruppe: "Einstellungen",
      regler: [
        { name: "schwarz", text: "Schwarzwert", min: 0, max: 0.4, schritt: 0.01, wert: 0.12 },
        { name: "weiss", text: "Weißwert", min: 0.6, max: 1, schritt: 0.01, wert: 0.92 },
        { name: "saettigung", text: "Sättigung", min: 0, max: 1.5, schritt: 0.01, wert: 0.6 },
        { name: "schattenWinkel", text: "Schatten Farbton (Grad)", min: 0, max: 360, schritt: 1, wert: 200 },
        { name: "lichterWinkel", text: "Lichter Farbton (Grad)", min: 0, max: 360, schritt: 1, wert: 40 },
        { name: "stich", text: "Stich", min: 0, max: 1, schritt: 0.01, wert: 0.5 },
      ],
    },
  ],
};

// ---------- Verwaschene Farbe (wie oto Specimen) ----------
// Filip: weiche Airbrush-Wolken, die ineinanderlaufen, wie Tinte auf Papier (STIL-2000 §9 und §10). Drei Farbwolken aus
// geglättetem Rauschen (Wertrauschen, drei Oktaven, jede halb so groß und halb so stark), jede wandert langsam in eine
// eigene Richtung. Ihr Gewicht ist das Rauschen mal (0,3 + Band): Tiefen, Mitten und Höhen lassen sich im Visualizer an
// die Bänder koppeln, dann wächst die Wolke, deren Band klingt. Die Farbe ist das gewichtete Mittel der drei Farben
// (so laufen sie ineinander, ohne Kanten), mal der Helligkeit des Bildes (die Formen bleiben lesbar), dazu Körnung.
// Die Farbtöne heißen tonTief, tonMitte, tonHoch, nicht farbe1 …: naga benennt bei Namensgleichheit mit dem Ausgang
// „farbe“ um (farbe → farbe1), dann fand der Generator die Uniform nicht, und sie blieb 0 (im Test gemessen: rot statt
// magenta).
const VERWASCHEN = {
  id: "verwaschen",
  name: "Verwaschene Farbe",
  gruppe: "Licht, Kanten, Zeit",
  zeitabhaengig: true,
  lebendig: true,
  shader: /* glsl */ `
uniform float tonTief, tonMitte, tonHoch, groesse, tempo, tiefen, mitten, hoehen, mischung, korn;
vec3 farbton(float grad) {
  float h = fract(grad / 360.0) * 6.0;
  return clamp(vec3(abs(h - 3.0) - 1.0, 2.0 - abs(h - 2.0), 2.0 - abs(h - 4.0)), 0.0, 1.0);
}
float wert(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = zufall(i), b = zufall(i + vec2(1.0, 0.0)), c = zufall(i + vec2(0.0, 1.0)), d = zufall(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float wolke(vec2 p) { return wert(p) * 0.57 + wert(p * 2.03 + 7.1) * 0.29 + wert(p * 4.01 + 3.3) * 0.14; }
void main() {
  vec4 o = texture(bild, uv);
  vec2 q = uv * vec2(aufloesung.x / aufloesung.y, 1.0) * groesse;
  float t = zeit * tempo;
  float w1 = pow(wolke(q + vec2(t * 0.11, t * 0.05)), 2.0) * (0.3 + tiefen);
  float w2 = pow(wolke(q * 1.3 + vec2(-t * 0.07, t * 0.09) + 11.0), 2.0) * (0.3 + mitten);
  float w3 = pow(wolke(q * 1.7 + vec2(t * 0.05, -t * 0.12) + 23.0), 2.0) * (0.3 + hoehen);
  vec3 f = (farbton(tonTief) * w1 + farbton(tonMitte) * w2 + farbton(tonHoch) * w3) / max(w1 + w2 + w3, 1e-4);
  f = mix(vec3(hell(f)), f, 0.8) * (0.35 + 0.65 * hell(o.rgb));
  f += (zufall(gl_FragCoord.xy + floor(zeit * 24.0)) - 0.5) * korn * 0.15;
  farbe = vec4(mix(o.rgb, clamp(f, 0.0, 1.0), mischung), o.a);
}`,
  regler: [
    {
      gruppe: "Farben",
      regler: [
        { name: "tonTief", text: "Farbe Tiefen (Grad)", min: 0, max: 360, schritt: 1, wert: 330 },
        { name: "tonMitte", text: "Farbe Mitten (Grad)", min: 0, max: 360, schritt: 1, wert: 30 },
        { name: "tonHoch", text: "Farbe Höhen (Grad)", min: 0, max: 360, schritt: 1, wert: 200 },
      ],
    },
    {
      gruppe: "Wolken",
      regler: [
        { name: "groesse", text: "Größe", min: 0.5, max: 8, schritt: 0.1, wert: 2 },
        { name: "tempo", text: "Tempo", min: 0, max: 2, schritt: 0.01, wert: 0.3 },
        { name: "tiefen", text: "Tiefen (an den Klang koppeln)", min: 0, max: 1, schritt: 0.01, wert: 0.5 },
        { name: "mitten", text: "Mitten", min: 0, max: 1, schritt: 0.01, wert: 0.5 },
        { name: "hoehen", text: "Höhen", min: 0, max: 1, schritt: 0.01, wert: 0.5 },
        { name: "mischung", text: "Mischung", min: 0, max: 1, schritt: 0.01, wert: 0.8 },
        { name: "korn", text: "Körnung (Papier)", min: 0, max: 1, schritt: 0.01, wert: 0.25 },
      ],
    },
  ],
};

// ---------- Verschieben durch Rauschen ----------
// STIL-2000 §9 (wie Displace in TouchDesigner): Jeder Bildpunkt holt seine Farbe von einer Stelle, die ein Rauschfeld
// vorgibt. Zwei unabhängige Wolken (dasselbe Wertrauschen wie „Verwaschene Farbe“) geben den Versatz in x und y; sie
// wandern mit der Zeit, so fließt das Bild. Welle und Wobbulator verschieben nur nach einem Sinus, darum wirkt das hier
// organisch. Stärke in Pixeln; im Visualizer an den Pegel koppeln, dann fließt es mit der Lautstärke.
const VERSCHIEBEN = {
  id: "verschieben",
  name: "Verschieben durch Rauschen",
  gruppe: "Verzerrung und Raum",
  zeitabhaengig: true,
  lebendig: true,
  shader: /* glsl */ `
uniform float staerke, groesse, tempo;
float wert(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = zufall(i), b = zufall(i + vec2(1.0, 0.0)), c = zufall(i + vec2(0.0, 1.0)), d = zufall(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float wolke(vec2 p) { return wert(p) * 0.57 + wert(p * 2.03 + 7.1) * 0.29 + wert(p * 4.01 + 3.3) * 0.14; }
void main() {
  vec2 q = uv * vec2(aufloesung.x / aufloesung.y, 1.0) * groesse;
  float t = zeit * tempo;
  vec2 v = vec2(wolke(q + vec2(t, 0.3 * t)), wolke(q + vec2(5.2 - 0.4 * t, 1.7 + t))) - 0.5;
  farbe = texture(bild, uv + v * 2.0 * staerke / aufloesung);
}`,
  regler: [
    {
      gruppe: "Einstellungen",
      regler: [
        { name: "staerke", text: "Stärke (Pixel)", min: 0, max: 80, schritt: 0.5, wert: 12 },
        { name: "groesse", text: "Größe des Musters", min: 0.5, max: 20, schritt: 0.1, wert: 3 },
        { name: "tempo", text: "Tempo", min: 0, max: 2, schritt: 0.01, wert: 0.2 },
      ],
    },
  ],
};

// ---------- Gerenderte Pixel ----------
// Nach OthersideNarrations (MacApps, LOOKS-SAMMLUNG.md „Gerenderte Pixel“, 17.12.): ein fein gerendertes Bild mit
// weichem Licht, danach grob gerastert. Anders als PS1 (ein Punkt je Zelle, wenige Farben, Dithering, Wackeln) ist jede
// Zelle der Mittelwert ihrer Fläche, wie ein Renderer, der klein rechnet und dabei glättet: 6 × 6 Proben je Zelle,
// gleichmäßig verteilt. Weil Mitteln kleine helle Punkte (Sterne, Funken, Lichter in Fenstern) zu Grau verschmiert,
// darf eine Zelle, deren hellste Probe deutlich über dem Mittel liegt, diese Probe übernehmen („Lichter halten“): so
// bleiben Sterne einzelne helle Pixel wie im Vorbild. Volle Farbe, kein Dithering.
const GERENDERT = {
  id: "gerendert",
  name: "Gerenderte Pixel",
  gruppe: "Pixel und Druck",
  shader: /* glsl */ `
uniform float breite, mitteln, lichter;
void main() {
  vec2 n = vec2(breite, floor(breite * aufloesung.y / aufloesung.x));
  vec2 p = floor(uv * n);
  vec3 summe = vec3(0.0), hellste = vec3(0.0);
  float hh = -1.0;
  for (int j = 0; j < 6; j++) {
    for (int i = 0; i < 6; i++) {
      vec3 c = texture(bild, (p + (vec2(float(i), float(j)) + 0.5) / 6.0) / n).rgb;
      summe += c;
      float l = hell(c);
      if (l > hh) { hh = l; hellste = c; }
    }
  }
  vec3 mittel = summe / 36.0;
  vec3 c = mix(texture(bild, (p + 0.5) / n).rgb, mittel, mitteln);
  c = mix(c, hellste, lichter * smoothstep(0.12, 0.45, hh - hell(mittel)));
  farbe = vec4(clamp(c, 0.0, 1.0), 1.0);
}`,
  regler: [
    {
      gruppe: "Einstellungen",
      regler: [
        { name: "breite", text: "Breite (Pixel)", min: 48, max: 640, schritt: 4, wert: 180 },
        { name: "mitteln", text: "Mitteln", min: 0, max: 1, schritt: 0.05, wert: 1 },
        { name: "lichter", text: "Lichter halten", min: 0, max: 1, schritt: 0.05, wert: 0.8 },
      ],
    },
  ],
};

export const LOOKS = [DREAMY, PS1, VERBLASST, VERWASCHEN, VERSCHIEBEN, GERENDERT];
