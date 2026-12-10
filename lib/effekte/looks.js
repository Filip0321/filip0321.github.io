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

// ---------- verwaschene Farbe ----------
// Wie ein altes Foto oder ein verblasster Film: Das Schwarz wird angehoben (nie ganz dunkel), das Weiß gesenkt, die
// Farbe nimmt ab, und Schatten und Lichter bekommen getrennt einen Stich („Split Toning“: Schatten kühl, Lichter warm,
// oder umgekehrt). Die Kurve ist linear zwischen Schwarzwert und Weißwert; der Stich wird nach Helligkeit gemischt.
const VERWASCHEN = {
  id: "verwaschen",
  name: "Verwaschene Farbe",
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

export const LOOKS = [DREAMY, PS1, VERWASCHEN];
