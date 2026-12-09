import { gl, baueProgramm, VERTEX_SHADER } from "../webgl.js";

// auf einer VHS kasette bekam Helligkeit viel mehr Platz als die Farben selber

const VHS_SHADER = /* glsl */ `#version 300 es
precision highp float;

in vec2 uv;
out vec4 farbe;

uniform sampler2D bild;
uniform vec2 aufloesung;
uniform float zeit;

// Band
uniform float wackeln;
uniform float tracking;
uniform float trackingHoehe;
uniform float trackingTempo;
uniform float trackingPosition;
uniform float band;
uniform float kopfHoehe;
uniform float kopfStaerke;
uniform float kopfRauschen;

// Signal (Helligkeit)
uniform float weich;
uniform float schaerfe;
uniform float schaerfeBreite;
uniform float geistAbstand;
uniform float geistStaerke;
uniform float schwarzwert;
uniform float hellRauschen;

// Farbe
uniform float bluten;
uniform float farbVerzoegerung;
uniform float saettigung;
uniform float regenbogen;
uniform float regenbogenFeinheit;
uniform float farbRauschen;
uniform float farbstich;
uniform float farbstichWinkel;

float zufall1(float n) {
  return fract(sin(n) * 43758.5453);
}

float zufall2(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}
// wie beim CRT-SHADER

vec3 zuYiq(vec3 c) {
  return vec3(
    0.299 * c.r + 0.587 * c.g + 0.114 * c.b, // Formel um "perceived" Luminance zu berechnen
    0.596 * c.r - 0.274 * c.g - 0.322 * c.b,
    0.211 * c.r - 0.523 * c.g + 0.312 * c.b
  );
} 
// das ist die umwandlung von rgb zu yiq (amerikanischer Fernseher Farbraum)
// Y ist für Helligkeit
// I ist Achse mit Farbe von Orange nach Blau
// Q ist Achse mit Farbe von Lila nach Grün

vec3 zuRgb(vec3 yiq) {
  return vec3(
    yiq.x + 0.956 * yiq.y + 0.621 * yiq.z,
    yiq.x - 0.272 * yiq.y - 0.647 * yiq.z,
    yiq.x - 1.106 * yiq.y + 1.703 * yiq.z
  );
}
// Die werte kann man hier finden:
// https://www.geeksforgeeks.org/computer-graphics/yiq-color-model-in-computer-graphics/

// Helligkeit an einer Stelle, waagerecht weichgezeichnet (Gewichte 1-2-1)
float helligkeit(vec2 q) {
  vec2 schritt = vec2(weich / aufloesung.x, 0.0); // (p ist zwischen 0 und 1)
  vec3 gewicht = vec3(0.299, 0.587, 0.114); // die Gewichtung von Farben (wie der Mensch sie wahrnimmt)
  return (dot(texture(bild, q - schritt).rgb, gewicht) // je nachdem wie weich es sein soll
        // werden weiter entfernte nachbarn genutzt
        + dot(texture(bild, q).rgb, gewicht) * 2.0 // der eigentliche Pixel wird stärker gewertet
        + dot(texture(bild, q + schritt).rgb, gewicht)) 
        * 0.25; // durch 4 teilen, um average zu ermitteln
}

void main() {
  vec2 p = uv;
  vec2 pixel = vec2(1.0 / aufloesung.x, 0.0); // (1,0) als koordinate, in uv (0...1) 
  //- damit muliplizieren lässt den effekt nur im waagerechten bleiben
  //addieren hieße "geh einen pixel nach rechts"
  float zeile = floor(p.y * aufloesung.y); // abgerundet welche zeile an Pixel 
  // (wieder zurücl aus 0..1 zu original pixeln)
  float bild30 = floor(zeit * 30.0); // damit der zufall sich jedes bild bei 30fps ändert


  // Band

  // Wackeln: langsame Welle plus Zittern pro Zeile
  float welle = sin(p.y * 40.0 + zeit * 3.0) * 0.5 + (zufall1(zeile + bild30) - 0.5);
  p.x += welle * wackeln / aufloesung.x;

  // Kopfumschaltung: unten wackelt es stärker
  float unten = 1.0 - smoothstep(0.0, max(kopfHoehe, 0.001), p.y); // 0.001 damit smoothstep 
  // auch 2 unterschiedliche größen hat
  p.x += unten * (zufall1(zeile * 1.7 + bild30) - 0.5) * wackeln * kopfStaerke / aufloesung.x;

  // Tracking-Band: ein wandernder Streifen mit weit verschobenen Zeilen
  float mitte = fract(trackingPosition + zeit * trackingTempo); 
  // damit es immer zwischen 0..1 bleibt aber nach oben wandert
  float abstandBand = abs(fract(p.y - mitte + 0.5) - 0.5);
  // im Kreis den Abstand
  float imBand = 1.0 - smoothstep(0.0, max(trackingHoehe, 0.001), abstandBand);
  float riss = zufall1(floor(zeile / 3.0) * 0.71 + bild30);
  p.x += imBand * riss * tracking / aufloesung.x;


  // Signal: Helligkeit 

  float roh = helligkeit(p); // original helligkeit
  float hell = roh; // schärfen und Regenbogen braucht original

  // Nachschärfen: Unterschied zur Umgebung verstärken
  float umgebung = (helligkeit(p - schaerfeBreite * pixel)
                  + helligkeit(p + schaerfeBreite * pixel)) * 0.5; // Helligkeit der um breite entfernten Pixel
  // schärfen ist eigentlich nur Kantenerkennung
  hell += (roh - umgebung) * schaerfe; // differenz in Helligkeit verstärken 

  // Geisterbild: verspätete Kopie
  hell += helligkeit(p - geistAbstand * pixel) * geistStaerke; // wenn nicht Null dann benachbarte Helligkeit dazu

  // Rauschen in der Helligkeit
  hell += (zufall2(gl_FragCoord.xy + zeit + 5.0) - 0.5) * hellRauschen; // pro Pixel zufallszahl dazu

  // Schwarzwert: 0 wird zu schwarzwert, 1 bleibt 1
  hell = schwarzwert + hell * (1.0 - schwarzwert); 


  // Farbe

  // verschmiert und gegenüber der Helligkeit verzögert
  vec2 farbanteil = vec2(0.0);
  for (int i = -4; i <= 4; i++) {
    float versatz = float(i) * bluten / 4.0 - farbVerzoegerung;
    farbanteil += zuYiq(texture(bild, p + versatz * pixel).rgb).yz; // ohne Y, also nur die Farbe
  }
  farbanteil /= 9.0;

  // Regenbogen: feine Helligkeitsdetails werden als Farbe missverstanden
  float fein = roh - (helligkeit(p - pixel) + helligkeit(p + pixel)) * 0.5; // nur benachbarte Helligkeitsunterschiede
  float phase = gl_FragCoord.x * regenbogenFeinheit + (zeile + bild30) * 3.14159; // farben ändern gradial
  farbanteil += fein * regenbogen * vec2(cos(phase), sin(phase));

  // Farbrauschen in 4 Pixel breiten Flecken
  vec2 fleck = vec2(floor(gl_FragCoord.x / 4.0), gl_FragCoord.y);
  farbanteil += (vec2(zufall2(fleck + zeit + 3.1), zufall2(fleck + zeit + 7.3)) - 0.5) * farbRauschen;

  farbanteil *= saettigung;

  // Farbstich: alles in eine Richtung im I-Q-Farbraum schieben
  float winkel = radians(farbstichWinkel); // da I und Q zwei Achsen kann mit einem Kreis jede Farbe aneinander
  farbanteil += farbstich * vec2(cos(winkel), sin(winkel));

  vec3 c = zuRgb(vec3(hell, farbanteil));

  // Störungen obendrauf

  // Störstreifen: abgeriebene Stellen auf dem Band
  if (zufall1(zeile * 0.37 + bild30) > 1.0 - band * 0.02) {
    c += vec3(zufall2(gl_FragCoord.xy + zeit) * 0.6);
  }

  // buntes Rauschen im Kopfumschalt-Bereich
  vec3 bunt = vec3(
    zufall2(gl_FragCoord.xy + zeit + 1.0),
    zufall2(gl_FragCoord.xy + zeit + 2.0),
    zufall2(gl_FragCoord.xy + zeit + 3.0)
  );
  c = mix(c, bunt, unten * kopfRauschen);

  farbe = vec4(c, 1.0);
}`;

// WebGL-Programm (rendere und zurueckholen in crt.js)

export const vhsProgramm = gl ? baueProgramm(VERTEX_SHADER, VHS_SHADER) : null;

// Vorlagen (MacApps, Auftrag O-7, nach den Rezepten in LOOKS-SAMMLUNG.md „Shoegaze-VHS“ und „Camcorder-Nacht“).
// Der Farbstich wirkt im I-Q-Farbraum: Winkel 0° = +I (orange), 90° = +Q (lila), 180° = −I (blau), 270° = −Q (grün).
// Die Winkel sind aus den gemessenen Farben der Vorbilder gerechnet (I und Q wie in zuYiq oben):
//   Shoegaze kalt  Blau #21598f: I = −0,199, Q = 0,019 → 175°; dazu wenig Sättigung, fast einfarbig blau
//   Shoegaze warm  Rosa #d35694: I = 0,215, Q = 0,178 → 40°
//   Stadt (Nacht)  Neonrot #835e4d: I = 0,106, Q = 0,009 → 5°; satt, tiefes Schwarz, Kamera schärft nach (Säume)
//   Nebel          Sepia #a98d71: I = 0,100, Q = −0,012 → 353°; flach (Schwarzwert hoch), weich, wenig Farbe
// Das Ausblühen heller Lichter (Stadt bei Nacht) kann VHS nicht; dafür in der Kette „Bloom und Glow“ dahinter.
const VHS_VORLAGEN = {
  "Shoegaze kalt": { wackeln: 2, tracking: 0, trackingHoehe: 0.08, trackingTempo: 0.1, trackingPosition: 0.5, band: 0.2, kopfHoehe: 0.04, kopfStaerke: 6, kopfRauschen: 0.1,
    weich: 2, schaerfe: 0.3, schaerfeBreite: 2, geistAbstand: 8, geistStaerke: 0.15, schwarzwert: 0.06, hellRauschen: 0.05,
    bluten: 10, farbVerzoegerung: 3, saettigung: 0.25, regenbogen: 0, regenbogenFeinheit: 1.57, farbRauschen: 0.12, farbstich: 0.12, farbstichWinkel: 175 },
  "Shoegaze warm": { wackeln: 2, tracking: 0, trackingHoehe: 0.08, trackingTempo: 0.1, trackingPosition: 0.5, band: 0.2, kopfHoehe: 0.04, kopfStaerke: 6, kopfRauschen: 0.1,
    weich: 2.5, schaerfe: 0.3, schaerfeBreite: 2, geistAbstand: 8, geistStaerke: 0.15, schwarzwert: 0.08, hellRauschen: 0.05,
    bluten: 10, farbVerzoegerung: 3, saettigung: 0.55, regenbogen: 0, regenbogenFeinheit: 1.57, farbRauschen: 0.1, farbstich: 0.12, farbstichWinkel: 40 },
  "Camcorder, Stadt bei Nacht": { wackeln: 1.5, tracking: 0, trackingHoehe: 0.08, trackingTempo: 0.1, trackingPosition: 0.5, band: 0.1, kopfHoehe: 0.04, kopfStaerke: 4, kopfRauschen: 0,
    weich: 1, schaerfe: 0.8, schaerfeBreite: 2, geistAbstand: 8, geistStaerke: 0.1, schwarzwert: 0.02, hellRauschen: 0.06,
    bluten: 6, farbVerzoegerung: 2, saettigung: 0.95, regenbogen: 0, regenbogenFeinheit: 1.57, farbRauschen: 0.08, farbstich: 0.04, farbstichWinkel: 5 },
  "Camcorder, Nebel": { wackeln: 1, tracking: 0, trackingHoehe: 0.08, trackingTempo: 0.1, trackingPosition: 0.5, band: 0.1, kopfHoehe: 0.04, kopfStaerke: 4, kopfRauschen: 0,
    weich: 2.5, schaerfe: 0.2, schaerfeBreite: 2, geistAbstand: 8, geistStaerke: 0, schwarzwert: 0.18, hellRauschen: 0.04,
    bluten: 8, farbVerzoegerung: 2, saettigung: 0.35, regenbogen: 0, regenbogenFeinheit: 1.57, farbRauschen: 0.05, farbstich: 0.08, farbstichWinkel: 353 },
};

// Regler für dieses Effekt-Programm: ein Eintrag = ein Regler im Bedienfeld und ein uniform im Shader
// (name = Name des uniforms). Gebaut werden sie von /lib/effekt-regler.js, auf jeder Seite gleich.
export const VHS_REGLER = [
  { gruppe: "Vorlage", vorlagen: VHS_VORLAGEN, regler: [] },
  {
    gruppe: "Band",
    regler: [
      { name: "wackeln", text: "Wackeln", min: 0, max: 10, schritt: 0.5, wert: 3 },
      { name: "tracking", text: "Tracking", min: 0, max: 300, schritt: 1, wert: 0 },
      { name: "trackingHoehe", text: "Tracking-Höhe", min: 0, max: 0.4, schritt: 0.01, wert: 0.08 },
      { name: "trackingTempo", text: "Tracking-Tempo", min: -1, max: 1, schritt: 0.01, wert: 0.1 },
      { name: "trackingPosition", text: "Tracking-Position", min: 0, max: 1, schritt: 0.01, wert: 0.5 },
      { name: "band", text: "Bandrauschen", min: 0, max: 1, schritt: 0.05, wert: 0.3 },
      { name: "kopfHoehe", text: "Kopf-Höhe", min: 0, max: 0.15, schritt: 0.005, wert: 0.04 },
      { name: "kopfStaerke", text: "Kopf-Wackeln", min: 0, max: 20, schritt: 0.5, wert: 6 },
      { name: "kopfRauschen", text: "Kopf-Rauschen", min: 0, max: 1, schritt: 0.05, wert: 0 },
    ],
  },
  {
    gruppe: "Signal",
    regler: [
      { name: "weich", text: "Weichzeichnen", min: 0, max: 4, schritt: 0.25, wert: 1 },
      { name: "schaerfe", text: "Schärfe", min: 0, max: 3, schritt: 0.05, wert: 0.5 },
      { name: "schaerfeBreite", text: "Schärfe-Breite", min: 1, max: 8, schritt: 0.5, wert: 2 },
      { name: "geistAbstand", text: "Geist-Abstand", min: 0, max: 40, schritt: 1, wert: 8 },
      { name: "geistStaerke", text: "Geist-Stärke", min: -0.8, max: 0.8, schritt: 0.05, wert: 0 },
      { name: "schwarzwert", text: "Schwarzwert", min: 0, max: 0.4, schritt: 0.01, wert: 0.05 },
      { name: "hellRauschen", text: "Helligkeitsrauschen", min: 0, max: 0.3, schritt: 0.01, wert: 0.03 },
    ],
  },
  {
    gruppe: "Farbe",
    regler: [
      { name: "bluten", text: "Farbbluten", min: 0, max: 20, schritt: 1, wert: 8 },
      { name: "farbVerzoegerung", text: "Farbverzögerung", min: -10, max: 10, schritt: 0.5, wert: 2 },
      { name: "saettigung", text: "Sättigung", min: 0, max: 1.5, schritt: 0.05, wert: 0.8 },
      { name: "regenbogen", text: "Regenbogen", min: 0, max: 8, schritt: 0.1, wert: 0 },
      { name: "regenbogenFeinheit", text: "Regenbogen-Feinheit", min: 0.5, max: 3, schritt: 0.05, wert: 1.57 },
      { name: "farbRauschen", text: "Farbrauschen", min: 0, max: 0.5, schritt: 0.01, wert: 0.05 },
      { name: "farbstich", text: "Farbstich", min: 0, max: 0.2, schritt: 0.005, wert: 0 },
      { name: "farbstichWinkel", text: "Farbstich-Winkel", min: 0, max: 360, schritt: 1, wert: 200 },
    ],
  },
];
