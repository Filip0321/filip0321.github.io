// Runde 42: Klang-Gruppen beim Laden auf den neuesten Stand bringen.
//
// Bisher stand in jedem gespeicherten Patch (und im letzten Stand im Browser) eine KOPIE jeder Klang-Gruppe: alle
// Module mit ihren Werten, so wie sie beim Einfügen waren. Wurde „Streicher“ in klaenge.js besser, klang ein alter
// Patch weiter mit den alten Streichern. Jetzt merkt sich eine Klang-Gruppe, aus welchem Klang sie stammt (klang:
// "streicher") und welches ihrer Module welcher Baustein der Definition ist (quelle: { Baustein-Id: Modul-Id }). Beim
// Laden wird sie aus klaenge.js neu gebaut, wie ein Import statt einer Kopie:
//
//   bleibt     Lage der Gruppe, ob sie auf- oder zugeklappt ist, das gewählte Preset (wenn es das noch gibt), die
//              Abweichungen einer Vorlage (extra: z. B. Regen ohne Rauschbett), Kabel von und nach draußen, Module,
//              die du selbst in die Gruppe gelegt hast
//   wird neu   alle Module der Definition mit ihren Werten aus dem Preset, die Kabel innen, Außenbuchsen, Makros,
//              Presets
//
// Wer eine Klang-Gruppe von innen verändern und behalten will: auflösen (×) und neu gruppieren. Eine selbst gebaute
// Gruppe hat keinen „klang“ und wird nie angefasst.
//
// Ältere Patches ohne diese Angaben: Die Gruppe wird am Titel erkannt („Streicher: Ensemble“ → streicher), die Module
// an ihrer Id („st_vt“ aus einer Vorlage → Baustein „vt“) oder, wenn das nicht geht, an gleichen Typen in gleicher
// Reihenfolge (so legt „Klang einfügen“ sie an). Passt beides nicht, bleibt die Gruppe, wie sie ist.

import { KLAENGE } from "./klaenge.js";

const basisTitel = (t) => String(t ?? "").split(":")[0].trim();

function zuordnung(g, module, d) {
  if (g.klang && g.quelle) return g.quelle;
  const mods = g.mitglieder.map((id) => module.find((m) => m.id === id)).filter(Boolean);
  const q = {};
  for (const mm of mods) {
    const i = mm.id.indexOf("_");
    if (i <= 0) continue;
    const dm = d.module.find((x) => x.id === mm.id.slice(i + 1) && x.typ === mm.typ);
    if (dm && !q[dm.id]) q[dm.id] = mm.id;
  }
  if (Object.keys(q).length >= d.module.length * 0.6) return q;
  const eigene = mods.filter((mm) => mm.typ !== "ausgang");
  if (eigene.length === d.module.length && eigene.every((mm, i) => mm.typ === d.module[i].typ)) {
    return Object.fromEntries(d.module.map((x, i) => [x.id, eigene[i].id]));
  }
  return null;
}

// Werte eines Bausteins: Definition, darüber das Preset, darüber die Abweichungen der Vorlage (wie ausKlaengen)
function werteFuer(dm, pw, extra) {
  const werte = { ...dm.werte, ...(pw?.werte ?? {}), ...(extra?.werte?.[dm.id] ?? {}) };
  let stumm = pw ? pw.stumm : Boolean(dm.werte.__stumm);
  if (extra?.aus?.includes(dm.id)) stumm = true;
  if (extra?.an?.includes(dm.id)) stumm = false;
  if (stumm) werte.__stumm = true;
  else delete werte.__stumm;
  return werte;
}

const fingerabdruck = (liste) => JSON.stringify(liste.map((m) => [m.typ, Object.entries(m.werte ?? {}).sort()]).sort());

/** Gibt { daten, anzahl } zurück: eine aufgefrischte Kopie und wie viele Gruppen sich dabei geändert haben. */
export function auffrischen(daten) {
  if (!daten?.gruppen?.length) return { daten, anzahl: 0 };
  const neu = JSON.parse(JSON.stringify(daten));
  let anzahl = 0;
  for (const g of neu.gruppen) {
    const name = g.klang ?? Object.keys(KLAENGE).find((n) => KLAENGE[n].titel === basisTitel(g.titel));
    const d = name && KLAENGE[name];
    if (!d) continue;
    const q = zuordnung(g, neu.module, d);
    if (!q) continue;

    const presets = d.gruppe.presets;
    const preset = presets ? (g.preset && presets[g.preset] ? g.preset : d.gruppe.preset) : null;
    const pw = preset ? presets[preset] : null;
    const alteDef = new Set(Object.values(q).filter((id) => g.mitglieder.includes(id)));
    const vorher = fingerabdruck(neu.module.filter((m) => alteDef.has(m.id)));

    // Ids: vorhandene behalten (dann passen die Kabel von draußen weiter), neue Bausteine bekommen freie Ids
    const vergeben = new Set(neu.module.map((m) => m.id));
    const idFuer = {};
    for (const dm of d.module) {
      let id = q[dm.id] && alteDef.has(q[dm.id]) ? q[dm.id] : null;
      if (!id) {
        id = `${g.id}_${dm.id}`;
        while (vergeben.has(id)) id += "x";
        vergeben.add(id);
      }
      idFuer[dm.id] = id;
    }
    const neueModule = d.module.map((dm) => ({ ...dm, id: idFuer[dm.id], x: g.x + dm.x, y: g.y + 60 + dm.y, werte: werteFuer(dm, pw?.[dm.id], g.extra) }));

    // Module: die alten Bausteine raus, die neuen rein; was du selbst hineingelegt hast, bleibt
    const eigene = g.mitglieder.filter((id) => !alteDef.has(id));
    neu.module = neu.module.filter((m) => !alteDef.has(m.id)).concat(neueModule);
    const mitglieder = new Set([...neueModule.map((m) => m.id), ...eigene]);
    const gibt = new Set(neu.module.map((m) => m.id));

    // Kabel: innen zwischen alten Bausteinen weg, innen nach der Definition neu; nach draußen bleiben sie
    neu.kabel = neu.kabel.filter(([a, , b]) => !(alteDef.has(a) && alteDef.has(b)) && gibt.has(a) && gibt.has(b));
    for (const [a, an, b, bn] of d.kabel) neu.kabel.push([idFuer[a], an, idFuer[b], bn]);

    // außen: die der Definition, dazu jede Buchse, an der ein Kabel von draußen steckt, und eigene außen
    const aussen = d.gruppe.aussen.map(([a, n, r, art]) => [idFuer[a], n, r, art]);
    const hat = (m, n, r) => aussen.some(([x, y, z]) => x === m && y === n && z === r);
    for (const x of g.aussen ?? []) if (eigene.includes(x[0]) && !hat(x[0], x[1], x[2])) aussen.push(x);
    for (const [a, an, b, bn] of neu.kabel) {
      if (mitglieder.has(a) && !mitglieder.has(b) && !hat(a, an, "aus")) aussen.push([a, an, "aus", "ton"]);
      if (mitglieder.has(b) && !mitglieder.has(a) && !hat(b, bn, "ein")) aussen.push([b, bn, "ein", "ton"]);
    }

    g.mitglieder = [...mitglieder];
    g.aussen = aussen;
    g.makros = d.gruppe.makros.map(([a, n]) => [idFuer[a], n]);
    if (presets) {
      g.presets = Object.fromEntries(Object.entries(presets).map(([n, pr]) => [n, Object.fromEntries(Object.entries(pr).map(([mid, e]) => [idFuer[mid], e]))]));
      g.preset = preset;
    } else {
      delete g.presets;
      delete g.preset;
    }
    // Titel: „Streicher: Ensemble“ folgt dem Preset; einen selbst vergebenen Titel lassen
    if (basisTitel(g.titel) === d.titel) g.titel = g.titel.includes(":") && preset ? `${d.titel}: ${preset}` : d.titel;
    g.klang = name;
    g.quelle = idFuer;
    if (fingerabdruck(neueModule) !== vorher) anzahl++;
  }
  return { daten: neu, anzahl };
}
