// Fremdes behalten: Patches aus der Mac- und iPhone-App „Patch“ enthalten Dinge, die diese Seite nicht kennt
// (Modulationen mit Tiefe und Bereich, Busse, Gleiten, Notensperre, Mutation, Kammfilter, lange LFOs, eigene Module wie
// den Resonator, Felder an bekannten Modulen …). Bisher speicherte die Seite nur, was sie selbst gebaut hatte: Alles
// andere war nach dem Speichern weg. Jetzt merkt sie sich beim Laden das Original und setzt es beim Speichern wieder
// ein. Sie ändert dabei nichts am Klang: Was sie nicht kennt, spielt sie weiter nicht; sie trägt es nur mit.
//
//   oben            Felder neben module, kabel, gruppen, tempo (z. B. modulationen, busse, reihe): unverändert zurück
//   Module          unbekannte Typen (neuesModul gibt null) als Rohdaten zurück, an ihrer alten Stelle in der Liste;
//                   bei bekannten: Felder neben id, typ, x, y, werte, schritte zurück, und Werte, die die Seite nicht
//                   gesetzt hat, bleiben (die Seite überschreibt nur, was sie selbst kennt)
//   Kabel           solche, die nicht gesteckt werden konnten (Modul unbekannt, Buchse unbekannt), zurück, solange
//                   beide Module noch da sind; in der alten Reihenfolge
//   Gruppen         Felder, die die Seite nicht kennt, je Gruppe (an der id) zurück
//   tempo           fehlte es im Original und blieb es unverändert, wird es nicht dazugeschrieben
// Gelöscht wird nur, was man wirklich löscht: ein Modul, das man entfernt, nimmt seine fremden Kabel mit.
// Nur Daten, kein DOM: getestet in Node (MacApps/werkzeuge/patch-fremd-test.mjs).

const OBEN = new Set(["module", "kabel", "gruppen", "tempo"]);
const MODUL = new Set(["id", "typ", "x", "y", "werte", "schritte"]);
const klon = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
const kabelSchluessel = (k) => k.join("\u0000");

/// beim Laden: das Original merken. bekannt(typ) sagt, ob die Seite den Typ bauen kann.
export function merke(daten, bekannt) {
  const module = daten.module ?? [];
  return {
    oben: Object.fromEntries(Object.entries(daten).filter(([k]) => !OBEN.has(k)).map(([k, v]) => [k, klon(v)])),
    hatteTempo: daten.tempo !== undefined,
    schluessel: Object.keys(daten),
    tempo: daten.tempo,
    reihe: module.map((m) => m.id),
    roh: Object.fromEntries(module.map((m) => [m.id, klon(m)])),
    fremdeModule: module.filter((m) => !bekannt(m.typ)).map((m) => m.id),
    kabel: (daten.kabel ?? []).map(klon),
    nichtGesteckt: new Set(),
    gruppen: Object.fromEntries((daten.gruppen ?? []).filter((g) => g && g.id).map((g) => [g.id, klon(g)])),
    tempoNachLaden: undefined,
  };
}

/// ein Kabel, das beim Laden nicht gesteckt werden konnte
export function nichtGesteckt(gemerkt, k) { gemerkt?.nichtGesteckt.add(kabelSchluessel(k)); }

/// das Tempo, das die Seite nach dem Laden hatte (fehlt es im Original und bleibt es so, wird es nicht geschrieben)
export function tempoNachLaden(gemerkt, t) { if (gemerkt) gemerkt.tempoNachLaden = t; }

/// beim Speichern: was die Seite selbst schreibt (eigen) plus das Gemerkte
export function zurueck(eigen, gemerkt) {
  if (!gemerkt) return eigen;
  const aus = { ...klon(gemerkt.oben), ...eigen };
  // Module: bekannte aus eigen, ergänzt um ihre fremden Felder und Werte; unbekannte roh. Reihenfolge wie im Original.
  const eigeneModule = new Map(eigen.module.map((m) => [m.id, m]));
  const vorhanden = new Set(eigen.module.map((m) => m.id));
  const fremd = new Set(gemerkt.fremdeModule);
  const modul = (id) => {
    if (fremd.has(id)) return klon(gemerkt.roh[id]);
    const m = eigeneModule.get(id), r = gemerkt.roh[id];
    if (!r || r.typ !== m.typ) return m;
    const extra = Object.fromEntries(Object.entries(r).filter(([k]) => !MODUL.has(k)));
    // Werte: in der Reihenfolge des Originals, die der Seite gewinnen, fremde bleiben
    const werte = { ...(r.werte ?? {}), ...(m.werte ?? {}) };
    // Schlüssel in der Reihenfolge des Originals (für einen ruhigen Vergleich der Dateien)
    const neu = {};
    for (const k of Object.keys(r)) { if (k === "werte") neu.werte = werte; else if (k in m) neu[k] = m[k]; else if (k in extra) neu[k] = extra[k]; }
    for (const k of Object.keys(m)) if (!(k in neu)) neu[k] = k === "werte" ? werte : m[k];
    return neu;
  };
  const ids = [...gemerkt.reihe.filter((id) => vorhanden.has(id) || fremd.has(id)), ...eigen.module.map((m) => m.id).filter((id) => !gemerkt.reihe.includes(id))];
  aus.module = ids.map(modul);
  // Kabel: alte Reihenfolge; ein altes Kabel bleibt, wenn die Seite es noch hat oder es nicht stecken konnte und beide
  // Module noch da sind
  const alle = new Set(ids);
  const eigeneKabel = new Map(eigen.kabel.map((k) => [kabelSchluessel(k), k]));
  const alt = gemerkt.kabel.filter((k) => {
    const s = kabelSchluessel(k);
    if (eigeneKabel.has(s)) return true;
    return (gemerkt.nichtGesteckt.has(s) || fremd.has(k[0]) || fremd.has(k[2])) && alle.has(k[0]) && alle.has(k[2]);
  });
  const altSchluessel = new Set(alt.map(kabelSchluessel));
  aus.kabel = [...alt.map(klon), ...eigen.kabel.filter((k) => !altSchluessel.has(kabelSchluessel(k)))];
  // Gruppen: fremde Felder je Gruppe zurück
  if (Array.isArray(eigen.gruppen)) {
    aus.gruppen = eigen.gruppen.map((g) => {
      const r = g && gemerkt.gruppen[g.id];
      return r ? { ...Object.fromEntries(Object.entries(r).filter(([k]) => !(k in g))), ...g } : g;
    });
  }
  // Tempo: nicht dazuschreiben, wenn es fehlte und gleich blieb
  if (!gemerkt.hatteTempo && eigen.tempo === gemerkt.tempoNachLaden) delete aus.tempo;
  // gruppen: hatte das Original keine und hat die Seite keine, nicht dazuschreiben
  if (!("gruppen" in (gemerkt.oben ?? {})) && Array.isArray(aus.gruppen) && aus.gruppen.length === 0 && gemerkt.keineGruppen) delete aus.gruppen;
  // Felder in der Reihenfolge des Originals, neue dahinter (für einen ruhigen Vergleich der Dateien)
  const geordnet = {};
  for (const k of gemerkt.schluessel) if (k in aus) geordnet[k] = aus[k];
  for (const k of Object.keys(aus)) if (!(k in geordnet)) geordnet[k] = aus[k];
  return geordnet;
}
