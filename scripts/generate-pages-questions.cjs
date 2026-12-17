#!/usr/bin/env node
/**
 * Génère les pages de questions depuis les listes validées (entrées « valide ») :
 * - src/data/questions-validees.json : une page par situation et le sommaire de l'aide
 *   (src/pages/<slug>/index.html) ;
 * - src/data/notaire-departements-pages.json : une page « frais de notaire » par département
 *   (src/pages/<slug>.html) et la page globale par département ;
 * montants calculés par les moteurs (data-exemple) et FAQ JSON-LD régénérée depuis la FAQ visible ;
 * - le sitemap (public/sitemap.xml) : pages ajoutées, pages redirigées et URL /r/ retirées ;
 * - src/data/aides-foyer-pages.json et chomage-salaire-pages.json : pages « combien touche… » et
 *   « combien de chômage pour … net » avec leurs sommaires (src/pages/<slug>/index.html) ;
 * - les redirections 301 des pages remplacées (vercel.json).
 *
 * Lancé au build avant sync-exemples. --check : échoue si un fichier n'est pas à jour, sans écrire.
 * Voir src/utils/questions/pagesQuestions.ts et pagesNotaire.ts.
 */
const fs = require("fs");
const os = require("os");
const path = require("path");
const esbuild = require("esbuild");

const root = path.resolve(__dirname, "..");
const check = process.argv.includes("--check");

const entree = path.join(os.tmpdir(), `pages-questions-entree-${process.pid}.ts`);
const bundle = path.join(os.tmpdir(), `pages-questions-${process.pid}.cjs`);
fs.writeFileSync(
  entree,
  `export * from ${JSON.stringify(path.join(root, "src/utils/questions/pagesQuestions.ts"))};\n` +
    `export * from ${JSON.stringify(path.join(root, "src/utils/questions/pagesNotaire.ts"))};\n` +
    `export * from ${JSON.stringify(path.join(root, "src/utils/questions/pagesAidesFoyer.ts"))};\n` +
    `export * from ${JSON.stringify(path.join(root, "src/utils/questions/pagesChomageSalaire.ts"))};\n` +
    `export * from ${JSON.stringify(path.join(root, "src/utils/questions/pagesProjets.ts"))};\n` +
    `export * from ${JSON.stringify(path.join(root, "src/utils/questions/pagesChangements.ts"))};\n` +
    `export { PROJETS } from ${JSON.stringify(path.join(root, "src/data/projets.ts"))};\n` +
    `export { synchroniserExemples, synchroniserFaqJsonLd } from ${JSON.stringify(path.join(root, "src/utils/exemplesChiffres.ts"))};\n`,
);
esbuild.buildSync({ entryPoints: [entree], bundle: true, platform: "node", format: "cjs", outfile: bundle, logLevel: "error" });
const Q = require(bundle);
fs.unlinkSync(entree);
fs.unlinkSync(bundle);

const siteUpdate = JSON.parse(fs.readFileSync(path.join(root, "src/data/site-update.json"), "utf8"));
const aMettreAJour = [];

/** Écrit le fichier s'il change (en gardant ses fins de ligne), ou le signale en mode --check */
function ecrire(relatif, contenu) {
  const fichier = path.join(root, relatif);
  const actuel = fs.existsSync(fichier) ? fs.readFileSync(fichier, "utf8") : null;
  const final = actuel && actuel.includes("\r\n") ? contenu.replace(/\r?\n/g, "\r\n") : contenu;
  if (actuel === final) return;
  aMettreAJour.push(relatif);
  if (check) return;
  fs.mkdirSync(path.dirname(fichier), { recursive: true });
  fs.writeFileSync(fichier, final, "utf8");
}

/** Montants et FAQ JSON-LD calculés comme le fait sync-exemples */
function finaliser(html) {
  return Q.synchroniserFaqJsonLd(Q.synchroniserExemples(html).html).html;
}

/** Titre (h1) d'une page existante, pour les liens */
function lireTitre(slug) {
  const fichier = path.join(root, "src/pages", slug, "index.html");
  if (!fs.existsSync(fichier)) return null;
  const h1 = /<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(fs.readFileSync(fichier, "utf8"));
  if (!h1) return null;
  return h1[1]
    .replace(/<[^>]+>/g, "")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&amp;/g, "&")
    .replace(/&eacute;/g, "é")
    .replace(/\s+/g, " ")
    .trim();
}

for (const q of Q.QUESTIONS) {
  if (q.simulateur !== "apl") throw new Error(`Pas encore de modèle de page pour le simulateur ${q.simulateur} (${q.id})`);
  ecrire(path.join("src/pages", q.slug, "index.html"), finaliser(Q.pageApl(q, lireTitre)));
}
for (const s of Q.SOMMAIRES) {
  if (s.simulateur !== "apl") throw new Error(`Pas encore de modèle de sommaire pour ${s.simulateur}`);
  ecrire(path.join("src/pages", s.slug, "index.html"), finaliser(Q.sommaireApl(s)));
}

// Frais de notaire par département : pages du lot et page globale
const generees = new Set(Q.SLUGS_NOTAIRE);
const existe = (slug) => generees.has(slug) || fs.existsSync(path.join(root, "src/pages", `${slug}.html`));
for (const p of Q.PAGES_NOTAIRE) ecrire(path.join("src/pages", `${p.slug}.html`), finaliser(Q.pageNotaire(p, existe)));
ecrire(path.join("src/pages", `${Q.SLUG_PAGE_GLOBALE}.html`), finaliser(Q.pageGlobaleNotaire(existe)));

// Simulateur notaire : bloc de liens vers les pages départementales, entre ses marqueurs
{
  const [debut, fin] = Q.MARQUEURS_BLOC_DEPARTEMENTS;
  const simulateur = fs.readFileSync(path.join(root, "src/pages/notaire.html"), "utf8").replace(/\r\n/g, "\n");
  const i = simulateur.indexOf(debut);
  const j = simulateur.indexOf(fin);
  if (i < 0 || j < i) throw new Error(`Marqueurs ${debut} … ${fin} introuvables dans src/pages/notaire.html`);
  ecrire("src/pages/notaire.html", simulateur.slice(0, i) + Q.blocDepartementsNotaire() + simulateur.slice(j + fin.length));
}

// Aides d'une mère célibataire selon le nombre d'enfants : pages et sommaire
for (const p of Q.PAGES_AIDES_FOYER) ecrire(path.join("src/pages", p.slug, "index.html"), finaliser(Q.pageAidesFoyer(p)));
for (const s of Q.SOMMAIRES_AIDES_FOYER) ecrire(path.join("src/pages", s.slug, "index.html"), finaliser(Q.sommaireAidesFoyer(s)));

// Chômage selon le salaire net : pages et sommaire
for (const p of Q.PAGES_CHOMAGE_SALAIRE) ecrire(path.join("src/pages", p.slug, "index.html"), finaliser(Q.pageChomageSalaire(p)));
if (Q.SOMMAIRE_CHOMAGE_SALAIRE) ecrire(path.join("src/pages", Q.SOMMAIRE_CHOMAGE_SALAIRE.slug, "index.html"), finaliser(Q.sommaireChomageSalaire(Q.SOMMAIRE_CHOMAGE_SALAIRE)));

// Simulateur chômage : liens vers les pages de salaire, entre leurs marqueurs
{
  const [debut, fin] = Q.MARQUEURS_BLOC_SALAIRES;
  const simulateur = fs.readFileSync(path.join(root, "src/pages/are.html"), "utf8").replace(/\r\n/g, "\n");
  const i = simulateur.indexOf(debut);
  const j = simulateur.indexOf(fin);
  if (i < 0 || j < i) throw new Error(`Marqueurs ${debut} … ${fin} introuvables dans src/pages/are.html`);
  ecrire("src/pages/are.html", simulateur.slice(0, i) + Q.blocSalairesChomage() + simulateur.slice(j + fin.length));
}

// Changements à venir : une page par mesure, le sommaire et l'encadré des simulateurs concernés
// (date du jour à Paris : une mesure abandonnée passe en noindex 30 jours après son abandon)
const aujourdhui = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
for (const p of Q.PROJETS) ecrire(path.join("src/pages", p.slug, "index.html"), finaliser(Q.pageProjet(p, aujourdhui)));
ecrire(path.join("src/pages", Q.SLUG_INDEX_PROJETS, "index.html"), Q.indexProjets());
for (const calculateur of Q.CALCULATEURS_PROJETS) {
  const [debut, fin] = Q.MARQUEURS_ENCADRE_PROJETS;
  const relatif = path.join("src", `${calculateur}.html`);
  const page = fs.readFileSync(path.join(root, relatif), "utf8").replace(/\r\n/g, "\n");
  const i = page.indexOf(debut);
  const j = page.indexOf(fin);
  if (i < 0 || j < i) throw new Error(`Marqueurs ${debut} … ${fin} introuvables dans ${relatif}`);
  ecrire(relatif, page.slice(0, i) + Q.encadreCalculateur(calculateur) + page.slice(j + fin.length));
}
const datesProjets = Q.pagesSitemapProjets(aujourdhui);

// Ce qui change : hub (échéances et fil) et une page par date d'effet
ecrire(path.join("src/pages", Q.SLUG_INDEX_CHANGEMENTS, "index.html"), Q.indexChangements());
for (const iso of Q.datesEcheances()) ecrire(path.join("src/pages", Q.slugEcheance(iso), "index.html"), Q.pageEcheance(iso));
const datesChangements = Q.pagesSitemapChangements();

// Sitemap
const sitemap = fs.readFileSync(path.join(root, "public/sitemap.xml"), "utf8");
const pagesSitemap = [...Q.QUESTIONS.map((q) => q.slug), ...Q.SOMMAIRES.map((s) => s.slug), ...Q.SLUGS_NOTAIRE, ...Q.SLUGS_AIDES_FOYER, ...Q.SLUGS_CHOMAGE_SALAIRE, ...Object.keys(datesProjets), ...Object.keys(datesChangements)];
const redirigees = [...Q.REDIRECTIONS, ...Q.REDIRECTIONS_NOTAIRE, ...Q.REDIRECTIONS_AIDES_FOYER, ...Q.REDIRECTIONS_CHOMAGE_SALAIRE];
// Date de dernière modification du contenu de chaque page générée (lastmod)
const datesSitemap = Object.fromEntries([
  ...[...Q.QUESTIONS.map((q) => q.slug), ...Q.SOMMAIRES.map((s) => s.slug)].map((slug) => [slug, Q.MISE_A_JOUR_QUESTIONS]),
  ...Q.SLUGS_NOTAIRE.map((slug) => [slug, Q.MISE_A_JOUR_NOTAIRE]),
  ...Object.entries(Q.DATES_AIDES_FOYER),
  ...Object.entries(Q.DATES_CHOMAGE_SALAIRE),
  ...Object.entries(datesProjets),
  ...Object.entries(datesChangements),
]);
ecrire("public/sitemap.xml", Q.majSitemap(sitemap.replace(/\r\n/g, "\n"), siteUpdate.lastVerified, pagesSitemap, redirigees.map((r) => r.de), datesSitemap));

// Redirections 301 des pages remplacées
const vercelTexte = fs.readFileSync(path.join(root, "vercel.json"), "utf8");
const vercel = JSON.parse(vercelTexte);
const existantes = new Set(vercel.redirects.map((r) => r.source));
const nouvelles = Q.redirectionsVercel(redirigees).filter((r) => !existantes.has(r.source));
if (nouvelles.length) {
  vercel.redirects.push(...nouvelles);
  ecrire("vercel.json", JSON.stringify(vercel, null, 2) + "\n");
}

if (check && aMettreAJour.length) {
  console.error(`Pages de questions à régénérer (npm run questions:generate) :\n  ${aMettreAJour.join("\n  ")}`);
  process.exit(1);
}
console.log(
  check
    ? "Pages de questions à jour."
    : `${Q.QUESTIONS.length} page(s) de questions, ${Q.SOMMAIRES.length} sommaire(s), ${Q.PAGES_NOTAIRE.length} page(s) notaire, ${Q.PAGES_AIDES_FOYER.length} page(s) aides du foyer, ${Q.PAGES_CHOMAGE_SALAIRE.length} page(s) chômage selon le salaire, ${Q.PROJETS.length} changement(s) à venir ; ${aMettreAJour.length} fichier(s) mis à jour${aMettreAJour.length ? ` : ${aMettreAJour.join(", ")}` : ""}.`,
);
