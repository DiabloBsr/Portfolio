// Relève les contributions publiques des comptes GitHub et écrit donnees/contributions.json.
// Aucun jeton : on lit le calendrier que GitHub affiche sur chaque profil.
import { mkdirSync, writeFileSync } from "node:fs";

const COMPTES = ["DiabloBsr", "olivio-bassir"];

async function relever(compte) {
  const rep = await fetch(`https://github.com/users/${compte}/contributions`, { signal: AbortSignal.timeout(20000) });
  if (!rep.ok) throw new Error(`${compte} : GitHub répond ${rep.status}`);
  const html = await rep.text();

  const bulles = new Map();
  for (const [, id, texte] of html.matchAll(/<tool-tip[^>]*\bfor="([^"]+)"[^>]*>([^<]*)</g)) {
    bulles.set(id, Number(texte.trim().match(/^([\d,]+) contribution/)?.[1].replaceAll(",", "") ?? 0));
  }
  const jours = {};
  for (const [balise] of html.matchAll(/<td[^>]*data-date="[^"]+"[^>]*>/g)) {
    const date = balise.match(/data-date="([^"]+)"/)[1], id = balise.match(/\bid="([^"]+)"/)?.[1];
    if (!bulles.has(id)) throw new Error(`${compte} : pas de nombre pour le ${date}`);
    jours[date] = bulles.get(id);
  }

  // Si GitHub change sa page, on s'arrête ici : le site garde le dernier relevé correct.
  const annonce = Number(html.match(/([\d,]+)\s+contributions?\s+in the last year/)?.[1].replaceAll(",", ""));
  const somme = Object.values(jours).reduce((a, b) => a + b, 0);
  if (Object.keys(jours).length < 360 || somme !== annonce) throw new Error(`${compte} : relevé incohérent (${somme} comptées, ${annonce} annoncées)`);
  return jours;
}

const releves = await Promise.all(COMPTES.map(relever));
const dates = [...new Set(releves.flatMap((r) => Object.keys(r)))].sort();
const sortie = {
  releve: new Date().toISOString().slice(0, 10),
  heure: new Date().toISOString().slice(11, 16) + " UTC",
  debut: dates[0],
  comptes: Object.fromEntries(COMPTES.map((c, i) => [c, dates.map((d) => releves[i][d] ?? 0)])),
};
mkdirSync(new URL("../donnees/", import.meta.url), { recursive: true });
writeFileSync(new URL("../donnees/contributions.json", import.meta.url), JSON.stringify(sortie) + "\n");
for (const c of COMPTES) console.log(c, sortie.comptes[c].reduce((a, b) => a + b, 0));
