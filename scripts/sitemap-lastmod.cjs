#!/usr/bin/env node
/**
 * Met chaque <lastmod> de public/sitemap.xml à la date réelle de dernière modification de la page :
 * la date (heure de Paris) du dernier commit qui a modifié son fichier source, ou la date du jour si ce
 * fichier a des modifications pas encore commitées (elles partiront dans le même commit que le sitemap).
 *
 * Pourquoi : Google n'utilise <lastmod> que s'il est exact de façon régulière. Une date figée (ou
 * avancée à chaque build) lui fait ignorer le champ, et il ne relit pas en priorité les pages modifiées.
 *
 *   node scripts/sitemap-lastmod.cjs          -> réécrit public/sitemap.xml si besoin
 *   node scripts/sitemap-lastmod.cjs --check  -> échoue si une date n'est pas à jour, sans écrire
 *
 * Lancé au build (après generate-pages-questions et sync-exemples). Sans historique git complet
 * (clone superficiel, comme sur Vercel), il ne fait rien : le sitemap commité est servi tel quel.
 * Fichiers sources d'une URL : src/index.html pour « / », sinon ceux qui existent parmi
 * src/<chemin>.html, src/<chemin>/index.html, public/<chemin>.html et public/<chemin>/index.html
 * (s'il y en a plusieurs, la date la plus récente l'emporte).
 */
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const root = path.resolve(__dirname, "..");
const check = process.argv.includes("--check");
const SITE = "https://www.lescalculateurs.fr";
const SITEMAP = "public/sitemap.xml";

const git = (...args) =>
  execFileSync("git", args, {
    cwd: root,
    encoding: "utf8",
    maxBuffer: 256 * 1024 * 1024,
    env: { ...process.env, TZ: "Europe/Paris" },
  });

try {
  if (git("rev-parse", "--is-shallow-repository").trim() !== "false") {
    console.log(
      "sitemap-lastmod : historique git incomplet (clone superficiel), sitemap laissé tel quel.",
    );
    process.exit(0);
  }
} catch {
  console.log("sitemap-lastmod : pas de dépôt git, sitemap laissé tel quel.");
  process.exit(0);
}

const aujourdhui = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });

/** Fichiers sources possibles d'une URL du sitemap (chemins relatifs à la racine) qui existent */
function sources(loc) {
  if (!loc.startsWith(SITE)) return [];
  const chemin = decodeURIComponent(loc.slice(SITE.length))
    .replace(/^\/+|\/+$/g, "")
    .replace(/\.html$/, "");
  if (!chemin) return ["src/index.html"];
  return [
    `src/${chemin}.html`,
    `src/${chemin}/index.html`,
    `public/${chemin}.html`,
    `public/${chemin}/index.html`,
  ].filter((c) => fs.existsSync(path.join(root, c)));
}

// Date du dernier commit de la branche (première ascendance : date d'arrivée sur main) par fichier
const dateCommit = new Map();
let courante = null;
for (const ligne of git(
  "log",
  "--first-parent",
  "--diff-merges=first-parent",
  "--name-only",
  "--format=@%cd",
  "--date=format-local:%Y-%m-%d",
  "--",
  "src",
  "public",
).split("\n")) {
  if (ligne.startsWith("@")) courante = ligne.slice(1);
  else if (ligne && !dateCommit.has(ligne)) dateCommit.set(ligne, courante);
}
// Fichiers modifiés ou nouveaux, pas encore commités
const nonCommites = new Set(
  git("status", "--porcelain", "--untracked-files=all", "--", "src", "public")
    .split("\n")
    .filter(Boolean)
    .map((l) => l.slice(3).replace(/^"|"$/g, "").split(" -> ").pop()),
);

const xml = fs.readFileSync(path.join(root, SITEMAP), "utf8");
const sansSource = [];
const changees = [];
const sortie = xml.replace(/<url>[\s\S]*?<\/url>/g, (bloc) => {
  const loc = /<loc>([^<]*)<\/loc>/.exec(bloc)?.[1] ?? "";
  const fichiers = sources(loc);
  if (!fichiers.length) {
    sansSource.push(loc);
    return bloc;
  }
  // Plusieurs sources possibles (ex. ancienne page .html et page générée …/index.html) : la plus récente
  const date = fichiers
    .map((f) => (nonCommites.has(f) ? aujourdhui : (dateCommit.get(f) ?? aujourdhui)))
    .sort()
    .pop();
  if (!/<lastmod>[^<]*<\/lastmod>/.test(bloc)) {
    changees.push(loc);
    return bloc.replace("</loc>", `</loc>\n    <lastmod>${date}</lastmod>`);
  }
  return bloc.replace(/<lastmod>([^<]*)<\/lastmod>/, (m, ancienne) => {
    if (ancienne === date) return m;
    changees.push(loc);
    return `<lastmod>${date}</lastmod>`;
  });
});

if (sansSource.length)
  console.warn(
    `sitemap-lastmod : fichier source introuvable, lastmod inchangé pour :\n  ${sansSource.join("\n  ")}`,
  );
if (check) {
  if (changees.length) {
    console.error(
      `sitemap-lastmod : ${changees.length} date(s) à mettre à jour (node scripts/sitemap-lastmod.cjs).`,
    );
    process.exit(1);
  }
  console.log("sitemap-lastmod : dates à jour.");
  process.exit(0);
}
if (sortie !== xml) fs.writeFileSync(path.join(root, SITEMAP), sortie, "utf8");
console.log(
  `sitemap-lastmod : ${changees.length} date(s) mise(s) à jour sur ${(xml.match(/<url>/g) || []).length} URL.`,
);
