// Runde 38: gemessene Korpus-Kurven (werkzeuge/instrument-messen.py). Je Instrument: um wie viele dB das Modell
// (Bogen, Blasrohr) in jeder Sechstel-Oktave lauter oder leiser werden muss, damit sein mittleres Spektrum dem der
// Aufnahme gleicht. Bänder: 60 Hz · 2^(i/6), i = 0 … 48 (60 Hz bis 16 kHz). Begrenzt auf ± 15 dB.
// Dazu, ebenfalls gemessen (Median über alle Töne): Vibrato (Hz, ± Cent), Einschwingzeit (s), Rauschanteil (dB).
// Runde 39: alles neu gemessen, mit drei Korrekturen im Messwerkzeug (Obertöne mit Vibrato wurden zu leise gemessen,
// Oktavfehler zählten als Vibrato, die Vibrato-Tiefe war durch die Rahmenlänge um ein Viertel zu klein). Die Oboe
// hatte so ein „Vibrato von 84 Cent“, das es nie gab.
// Quellen frei: VSCO 2 Community Edition (CC0), tonejs-instruments (CC BY 3.0, Saxophon von Karoryfer), University of
// Iowa Musical Instrument Samples (frei nutzbar, schalltot aufgenommen).
// Runde 39: Geige und Cello neu gemessen, weil der Bogen heller geworden ist (der Korpus ist immer „Aufnahme minus
// Modell“, ändert sich das Modell, muss er neu). Saxophon neu aus Iowa
// (Altsaxophon, tiefe Oktave, mf; pp und ff für den Anschlag), Trompete neu (Lippen-Modell).

export const BAND_START = 60;
export const BAENDER_JE_OKTAVE = 6;

export const KORPUS = {
  geige: { name: "Geige", quelle: "VSCO 2 CE, Solo Violin Arco Vib (30 Töne) bis 5 kHz; darüber vor allem Iowa MIS, Violin arco mf sul A (schalltot)", vibratoHz: 5.15, vibratoCent: 11.0, anschlag: 0.72, rauschenDb: -31.6,
    db: [1.1, 1.1, 1.1, 1.1, 1.1, -2.6, -6.3, -10.0, -13.6, -15.0, -15.0, -12.3, -5.9, -3.1, -1.3, -2.2, -4.2, -2.3, 1.6, 4.3, 3.7, 0.9, 1.6, 4.8, 3.4, 0.3, 0.9, 0.8, 0.6, -0.3, 0.0, 4.5, 5.6, 2.6, 2.0, 3.4, 3.6, 4.3, 3.3, -0.6, -2.9, -3.3, -2.5, -1.3, 0.4, 1.3, 1.8, 1.0, -0.7] },
  cello: { name: "Cello", quelle: "VSCO 2 CE, Cello Section susvib (27 Töne)", vibratoHz: 5.29, vibratoCent: 7.8, anschlag: 0.5, rauschenDb: -35.2,
    db: [-15.0, -15.0, -11.5, 0.0, 6.8, 7.3, 8.9, 12.2, 12.5, 15.0, 15.0, 9.8, 5.1, 4.7, 8.7, 12.1, 11.1, 8.8, 4.5, 0.6, 0.8, 2.2, 2.6, 1.8, 0.4, 1.3, 2.6, 0.6, -1.8, -1.2, -0.2, -0.6, -1.8, -3.3, -5.1, -7.6, -10.2, -11.8, -12.2, -12.1, -12.7, -13.8, -13.1, -10.0, -6.3, -3.6, -3.1, -4.4, -4.9] },
  klarinette: { name: "Klarinette", quelle: "VSCO 2 CE, Clarinet susLong (33 Töne)", vibratoHz: 0, vibratoCent: 0, anschlag: 0.12, rauschenDb: -37.7,
    db: [1.2, 1.2, 1.2, 0.9, 0.6, 0.3, 0.0, -0.3, -0.6, 1.4, 2.0, 1.3, 0.4, -1.1, -5.7, -10.3, -6.2, 2.7, 9.7, 15.0, 15.0, 14.7, 1.9, -0.4, 1.0, 1.7, 14.6, 15.0, 0.2, -0.1, 2.1, -1.0, 7.1, 6.7, -4.1, -7.8, -11.2, -10.9, -5.1, -6.3, -12.1, -14.5, -14.5, -12.8, -11.1, -10.3, -9.3, -7.7, -6.6] },
  floete: { name: "Flöte", quelle: "VSCO 2 CE, Flute susNV und susvib (32 Töne)", vibratoHz: 5.29, vibratoCent: 9.1, anschlag: 0.14, rauschenDb: -37.9,
    db: [2.6, 2.6, 2.6, 2.6, 2.6, 2.6, 2.6, 2.6, 1.6, 0.5, -0.5, -1.6, -2.6, -3.7, -5.0, -5.5, -3.6, -0.1, 4.3, 7.1, 5.7, 3.9, 3.2, 3.7, 9.8, 15.0, 12.3, 7.4, 7.1, 5.9, 5.0, 4.5, 0.0, -4.4, -8.1, -11.0, -11.7, -12.8, -14.8, -15.0, -14.9, -15.0, -15.0, -15.0, -14.0, -11.7, -11.9, -14.2, -15.0] },
  oboe: { name: "Oboe", quelle: "VSCO 2 CE, Oboe Sus (18 Töne)", vibratoHz: 0, vibratoCent: 0, anschlag: 0.105, rauschenDb: -39.2,
    db: [-0.7, -0.7, -0.7, -0.7, -0.7, -0.7, -0.7, -4.9, -9.2, -13.4, -15.0, -15.0, -15.0, -15.0, -10.9, -8.6, -6.5, -2.8, 0.0, 1.2, 1.4, 0.7, -1.1, 0.4, 5.4, 9.5, 13.2, 14.6, 11.9, 5.9, 0.3, -2.5, -4.4, -0.5, 7.1, 10.1, 12.4, 13.5, 11.4, 10.0, 7.5, 2.0, -0.6, -0.1, 0.1, 2.7, 5.0, 5.8, 7.6] },
  saxophon: { name: "Altsaxophon", quelle: "Iowa MIS, Alto Sax NoVib mf Des3–H3 (11 Töne, schalltot); Vibrato aus Vib mf", vibratoHz: 4.49, vibratoCent: 5.9, anschlag: 0.08, rauschenDb: -40.2,
    db: [-7.4, -7.4, -8.8, -10.2, -11.7, -13.1, -14.5, -15.0, -15.0, -14.1, -12.7, -11.3, -8.3, -4.1, -1.9, -1.3, -0.5, 0.4, 1.8, 2.4, -0.9, -5.7, -6.7, -4.5, -1.6, 0.4, 0.0, 0.4, 1.5, 1.1, 2.0, 5.2, 7.9, 9.7, 9.9, 8.3, 7.2, 5.6, 4.6, 6.5, 8.6, 8.2, 5.8, 3.8, 2.8, 1.6, 0.4, -0.5, -1.4] },
  trompete: { name: "Trompete", quelle: "tonejs-instruments, Trompete (11 Töne F3 bis C6, CC BY 3.0)", vibratoHz: 5.61, vibratoCent: 14.3, anschlag: 0.03, rauschenDb: -34.6,
    db: [-0.1, -0.1, -0.1, -0.1, -1.8, -3.5, -5.2, -6.9, -8.6, -10.3, -8.4, -6.1, -4.6, -3.2, -1.1, 0.0, 0.1, 0.4, 2.5, 5.5, 5.6, 6.9, 10.9, 12.4, 13.0, 14.6, 15.0, 15.0, 15.0, 15.0, 14.5, 15.0, 14.7, 14.2, 14.1, 12.5, 9.8, 6.9, 3.8, 0.6, -1.4, -1.8, -2.4, -3.7, -3.9, -2.5, -1.8, -3.7, -6.4] },
};
