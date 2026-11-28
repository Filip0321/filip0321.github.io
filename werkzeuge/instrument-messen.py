#!/usr/bin/env python3
"""
Misst Instrumentenaufnahmen für die Patch-Wand (Runde 38): Obertöne, Korpus, Vibrato, Einschwingen, Rauschen.

Gebrauch:
  python3 werkzeuge/instrument-messen.py messen   ORDNER_ODER_DATEIEN… --name Geige  > geige.json
  python3 werkzeuge/instrument-messen.py korpus     aufnahme.json modell.json --name Geige > korpus-geige.json

  messen   jede Datei ein gehaltener Ton (VSCO, tonejs …) oder eine chromatische Tonleiter (Iowa): Töne werden an
           den Pausen getrennt. Formate: alles, was ffmpeg lesen kann (wav, aif, mp3, m4a, flac).
  korpus   Differenz Aufnahme − Modell je Band: genau der Filter, der das Modell nach der Aufnahme klingen lässt.
           Die Ausgabe lädt das Modul „Korpus“ der Patch-Wand („Datei laden“).

Braucht numpy und ffmpeg (Mac: brew install ffmpeg; pip install numpy).

Warum so? Eine Geige ist (grob) Quelle × Filter: die Saite macht eine Sägezahn-ähnliche Schwingung mit allen
Obertönen, der Holzkörper verstärkt manche Frequenzen und schwächt andere (Luftresonanz um 280 Hz, Holzmoden um 450
bis 550 Hz, der Steg um 2 bis 3 kHz). Jeder einzelne Ton zeigt den Filter nur an seinen Obertönen (bei 440 Hz an
440, 880, 1320 …). Viele Töne zusammen tasten ihn dicht ab. So bekommt man den Korpus aus ganz gewöhnlichen Aufnahmen,
ohne den Körper selbst anzuklopfen (die Messung „aus der Musik heraus“).
"""

import argparse, json, math, os, shutil, subprocess, sys
import numpy as np

FS = 48000
# Bänder für den Korpus: Sechstel-Oktaven von 60 Hz bis 16 kHz (fein genug für Geigenresonanzen, grob genug, dass
# jedes Band Obertöne von mehreren Tönen bekommt)
BAENDER = [60 * 2 ** (i / 6) for i in range(int(6 * math.log2(16000 / 60)) + 1)]


def lade(pfad):
    """Datei → Mono-Float bei 48 kHz (über ffmpeg, damit jedes Format geht)."""
    if not shutil.which("ffmpeg"):
        sys.exit("ffmpeg fehlt (Mac: brew install ffmpeg)")
    roh = subprocess.run(["ffmpeg", "-v", "error", "-i", pfad, "-ac", "1", "-ar", str(FS), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(roh, dtype=np.float32).astype(np.float64)


def rms_verlauf(x, hop=480):
    """Lautstärke in Schritten von 10 ms."""
    n = len(x) // hop
    return np.sqrt(np.mean(x[: n * hop].reshape(n, hop) ** 2, axis=1) + 1e-20), hop


def toene_trennen(x):
    """Chromatische Dateien (Iowa): Töne an den Pausen trennen (unter −40 dB des lautesten Moments)."""
    r, hop = rms_verlauf(x)
    an = r > r.max() * 10 ** (-40 / 20)
    teile, start = [], None
    for i, a in enumerate(np.append(an, False)):
        if a and start is None:
            start = i
        elif not a and start is not None:
            if (i - start) * hop / FS > 0.3:
                teile.append(x[start * hop: i * hop])
            start = None
    return teile


def yin(rahmen, fmin=50, fmax=2000, schwelle=0.12):
    """Grundfrequenz nach YIN (de Cheveigné und Kawahara 2002): Differenzfunktion, kumulativ normiert, erste Senke
    unter der Schwelle, dann parabolisch verfeinert. Genauer als die Autokorrelation, weil Oktavfehler seltener sind."""
    n = len(rahmen) // 2
    lmin, lmax = int(FS / fmax), min(n - 1, int(FS / fmin))
    # d(τ) = Σ (x_j − x_{j+τ})² = Σ x_j² + Σ x_{j+τ}² − 2 Σ x_j·x_{j+τ}; die Kreuzsumme schnell über die FFT
    a, b = rahmen[:n], rahmen[: n + lmax + 2]
    groesse = 1 << int(np.ceil(np.log2(len(b) + n)))
    kreuz = np.fft.irfft(np.fft.rfft(b, groesse) * np.conj(np.fft.rfft(a, groesse)), groesse)[: lmax + 2]
    quad = np.concatenate(([0.0], np.cumsum(b ** 2)))
    t = np.arange(lmax + 2)
    d = np.sum(a ** 2) + (quad[t + n] - quad[t]) - 2 * kreuz
    cmnd = np.ones_like(d)
    cmnd[1:] = d[1:] * np.arange(1, len(d)) / np.maximum(np.cumsum(d[1:]), 1e-20)
    tau = None
    for t in range(lmin, lmax):
        if cmnd[t] < schwelle and cmnd[t] <= cmnd[t + 1]:
            tau = t
            break
    if tau is None:
        tau = lmin + int(np.argmin(cmnd[lmin:lmax]))
    a, b, c = cmnd[tau - 1], cmnd[tau], cmnd[tau + 1]
    versatz = 0.5 * (a - c) / (a - 2 * b + c) if (a - 2 * b + c) != 0 else 0
    return FS / (tau + versatz), cmnd[tau]


def ton_messen(x):
    """Ein gehaltener Ton → Grundfrequenz, Obertöne (dB), Vibrato, Einschwingen, Rauschanteil."""
    r, hop = rms_verlauf(x)
    oben = np.percentile(r, 90)
    # Einschwingen: von 10 % auf 90 % des gehaltenen Pegels
    i10 = int(np.argmax(r > 0.1 * oben))
    i90 = int(np.argmax(r > 0.9 * oben))
    anschlag = max(0.0, (i90 - i10) * hop / FS)
    # gehaltener Teil: nach dem Einschwingen bis dorthin, wo es unter die Hälfte fällt
    halten = np.where(r > 0.5 * oben)[0]
    a, e = max(i90, halten[0]) * hop, halten[-1] * hop
    if e - a < FS * 0.3:
        a, e = int(len(x) * 0.3), int(len(x) * 0.8)
    mitte = x[a:e]
    # Grundfrequenz in Rahmen zu 4096 Samples, Schritt 256 (gut 5 ms: genug für Vibrato bis 12 Hz)
    L, schritt = 4096, 256
    spur = []
    for s in range(0, len(mitte) - L, schritt):
        f, guete = yin(mitte[s: s + L])
        spur.append(f if guete < 0.3 else np.nan)
    spur = np.array(spur)
    f0 = float(np.nanmedian(spur))
    # Vibrato: Tonhöhe in Cent um den Mittelwert, Trend weg, Spektrum zwischen 2 und 12 Hz
    cent = 1200 * np.log2(spur / f0)
    # Runde 39: einzelne Oktav- und Quintfehler von YIN (± 700 bis 1200 Cent) machten aus einem geraden Ton ein
    # „Vibrato von ± 280 Cent“. Alles, was mehr als einen Halbton danebenliegt, ist kein Vibrato und fliegt raus.
    cent = cent[np.isfinite(cent) & (np.abs(cent) < 100)]
    vib_rate = vib_tiefe = 0.0
    if len(cent) > 64:
        g = min(95, max(1, len(cent) // 2 * 2 - 1))
        cent = cent - np.convolve(cent, np.ones(g) / g, mode="same")  # langsames Ziehen (0,5 s) heraus
        rand = 48
        cent = cent[rand:-rand] if len(cent) > 3 * rand else cent
        fr = FS / schritt
        spek = np.abs(np.fft.rfft(cent * np.hanning(len(cent)), 8192))
        frq = np.fft.rfftfreq(8192, 1 / fr)
        b = (frq > 2) & (frq < 12)
        vib_rate = float(frq[b][np.argmax(spek[b])])
        vib_tiefe = float(np.std(cent) * math.sqrt(2))  # Sinus: Spitze = √2 · Standardabweichung
        # Runde 39: Jeder YIN-Rahmen ist 4096 Samples (85 ms) lang und mittelt die Tonhöhe darüber; ein Vibrato von
        # 5 Hz erscheint so nur zu sinc(5 · 0,085) ≈ 73 % so tief. Zurückrechnen:
        x = math.pi * vib_rate * L / FS
        vib_tiefe /= max(0.3, math.sin(x) / x)
    # Obertöne: Spektrum in Rahmen zu 8192, Leistung je Oberton gemittelt. Runde 39: die Leistung im ganzen Bereich
    # k·f0 ± 0,45·f0 aufsummiert statt nur das höchste Bin genommen. Mit Vibrato wandert der k-te Oberton um k-mal so
    # viele Hertz wie der Grundton (bei ± 14 Cent und k = 20 um ± 70 Hz); seine Leistung verteilt sich auf viele Bins,
    # und das höchste Bin allein zeigte ihn 10 dB und mehr zu leise. Das Modell (ohne Vibrato gerendert) wirkte
    # dadurch oben zu hell, und der Korpus dunkelte es zu stark ab. Die Summe (Parseval) bleibt beim Wandern gleich.
    # Für das Rauschen zählt nur, was zwischen den Obertönen liegt, mit einem Abstand, der mit dem Vibrato wächst.
    N = 8192
    fenster = np.hanning(N)
    kmax = int(min(80, (FS / 2 * 0.9) // f0))
    leistung = np.zeros(kmax)
    rausch = harm = 0.0
    frq = np.fft.rfftfreq(N, 1 / FS)
    wander = 2 ** (vib_tiefe * 1.5 / 1200) - 1  # relative Auslenkung des Vibratos, mit Reserve
    rahmen = range(0, len(mitte) - N, N // 2)
    for s in rahmen:
        X = np.abs(np.fft.rfft(mitte[s: s + N] * fenster)) ** 2
        maske = np.zeros_like(X, dtype=bool)
        for k in range(1, kmax + 1):
            b = (frq > (k - 0.45) * f0) & (frq < (k + 0.45) * f0)
            if b.any():
                leistung[k - 1] += X[b].sum()
            breite = 0.25 * f0 + k * f0 * wander + 3 * FS / N
            maske |= (frq > k * f0 - breite) & (frq < k * f0 + breite)
        harm += X[maske & (frq > f0 * 0.5)].sum()
        rausch += X[~maske & (frq > f0 * 0.5) & (frq < 16000)].sum()
    leistung /= max(1, len(rahmen))
    db = 10 * np.log10(leistung + 1e-20)
    return {
        "f0": round(f0, 2),
        "obertoene_db": [round(float(v), 2) for v in db],
        "vibrato_hz": round(vib_rate, 2),
        "vibrato_cent": round(vib_tiefe, 1),
        "anschlag_s": round(anschlag, 3),
        "rauschen_db": round(float(10 * np.log10(rausch / max(harm, 1e-20))), 1),
        # ungerade gegen gerade Obertöne in den ersten sechs (Klarinette tief: deutlich positiv)
        "ungerade_minus_gerade_db": round(float(np.mean(db[0:6:2]) - np.mean(db[1:6:2])), 1) if kmax >= 6 else None,
    }


def korpus_aus_toenen(toene):
    """Alle Obertöne aller Töne als Punkte (Frequenz, dB) → ein Wert je Sechstel-Oktave.
    Jeder Ton wird vorher auf gleiche Gesamtleistung gebracht, damit laute Töne nicht mehr zählen."""
    punkte = [[] for _ in BAENDER]
    for t in toene:
        db = np.array(t["obertoene_db"])
        db = db - 10 * np.log10(np.sum(10 ** (db / 10)))
        for k, v in enumerate(db):
            f = t["f0"] * (k + 1)
            i = int(round(6 * math.log2(f / BAENDER[0])))
            if 0 <= i < len(BAENDER):
                punkte[i].append(v)
    werte = [float(np.median(p)) if p else np.nan for p in punkte]
    w = np.array(werte)
    gut = np.isfinite(w)
    if gut.sum() < 2:
        return [0.0] * len(BAENDER), gut.tolist()
    idx = np.arange(len(w))
    w = np.interp(idx, idx[gut], w[gut])  # Lücken innen linear, außen den Randwert halten
    w = np.convolve(np.pad(w, 1, mode="edge"), [0.25, 0.5, 0.25], mode="valid")  # leicht glätten
    return [round(float(v), 2) for v in w], gut.tolist()


def messen(args):
    dateien = []
    for p in args.pfade:
        if os.path.isdir(p):
            dateien += sorted(os.path.join(p, f) for f in os.listdir(p) if not f.startswith("."))
        else:
            dateien.append(p)
    toene = []
    for d in dateien:
        try:
            x = lade(d)
        except subprocess.CalledProcessError:
            print(f"übersprungen (kein Ton lesbar): {d}", file=sys.stderr)
            continue
        if len(x) < FS * 0.4:
            continue
        teile = toene_trennen(x) if args.tonleiter else [x]
        for t in teile:
            try:
                m = ton_messen(t)
            except Exception as e:  # eine schlechte Datei soll nicht alles abbrechen
                print(f"übersprungen: {d}: {e}", file=sys.stderr)
                continue
            if not np.isfinite(m["f0"]):  # kein Ton gefunden (Stille, Geräusch am Anfang)
                continue
            m["datei"] = os.path.basename(d)
            toene.append(m)
            print(f"{os.path.basename(d)}: {m['f0']} Hz, Vibrato {m['vibrato_hz']} Hz ±{m['vibrato_cent']} Cent, "
                  f"Anschlag {m['anschlag_s']} s, Rauschen {m['rauschen_db']} dB", file=sys.stderr)
    baender, belegt = korpus_aus_toenen(toene)
    mit_vib = [t for t in toene if t["vibrato_cent"] > 4]
    ergebnis = {
        "name": args.name,
        "toene": len(toene),
        "baender_hz": [round(b, 1) for b in BAENDER],
        "korpus_db": baender,
        "belegt": belegt,
        "vibrato_hz": round(float(np.median([t["vibrato_hz"] for t in mit_vib])), 2) if mit_vib else 0,
        "vibrato_cent": round(float(np.median([t["vibrato_cent"] for t in mit_vib])), 1) if mit_vib else 0,
        "anschlag_s": round(float(np.median([t["anschlag_s"] for t in toene])), 3) if toene else 0,
        "rauschen_db": round(float(np.median([t["rauschen_db"] for t in toene])), 1) if toene else 0,
        "einzeln": toene,
    }
    print(json.dumps(ergebnis, ensure_ascii=False))


def korpus(args):
    a = json.load(open(args.aufnahme))
    m = json.load(open(args.modell))
    diff = np.array(a["korpus_db"]) - np.array(m["korpus_db"])
    # nur wo die Aufnahme Werte hat; außerhalb sanft auf 0
    belegt = np.array(a["belegt"])
    if belegt.any():
        erst, letzt = np.argmax(belegt), len(belegt) - 1 - np.argmax(belegt[::-1])
        for i in range(len(diff)):
            if i < erst:
                diff[i] = diff[erst] * max(0, 1 - (erst - i) / 6)
            elif i > letzt:
                diff[i] = diff[letzt] * max(0, 1 - (i - letzt) / 6)
    diff = np.clip(diff - np.median(diff), -24, 24)  # Mitte auf 0 dB, Ausreißer begrenzen
    print(json.dumps({
        "name": args.name or a["name"],
        "art": "korpus",
        "baender_hz": a["baender_hz"],
        "korpus_db": [round(float(v), 2) for v in diff],
        "vibrato_hz": a["vibrato_hz"], "vibrato_cent": a["vibrato_cent"], "anschlag_s": a["anschlag_s"], "rauschen_db": a["rauschen_db"],
    }, ensure_ascii=False))


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    u = p.add_subparsers(dest="befehl", required=True)
    a = u.add_parser("messen")
    a.add_argument("pfade", nargs="+")
    a.add_argument("--name", default="Instrument")
    a.add_argument("--tonleiter", action="store_true", help="Dateien enthalten mehrere Töne mit Pausen (Iowa)")
    a.set_defaults(f=messen)
    b = u.add_parser("korpus")
    b.add_argument("aufnahme")
    b.add_argument("modell")
    b.add_argument("--name")
    b.set_defaults(f=korpus)
    args = p.parse_args()
    args.f(args)
