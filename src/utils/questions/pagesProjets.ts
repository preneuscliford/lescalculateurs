/**
 * Pages « changements à venir » générées depuis le registre src/data/projets.ts par
 * scripts/generate-pages-questions.cjs :
 * - une page par mesure (src/pages/<slug>/index.html) : bandeau du stade, résumé, calendrier,
 *   simulateur « règles actuelles / projet », cas types, FAQ, sources ;
 * - le sommaire /pages/projets, regroupé par stade ;
 * - l'encadré « un changement est prévu » du simulateur concerné, entre ses marqueurs.
 *
 * Les montants des cas types sont calculés ici avec le moteur, à chaque build.
 */
import { LIBELLES_STADE, PROJETS, encadreActif, estNoindex, type Projet, type StadeProjet } from "../../data/projets";
import { comparerIR, type SituationIR } from "../projetsSimulation";
import { FAQ_VIDE, PIED, SITE, echapper, entete, filAriane, tete, urlPage } from "./pagesQuestions";

export const SLUG_INDEX_PROJETS = "projets";
export const MARQUEURS_ENCADRE_PROJETS = ["<!-- lc:projets -->", "<!-- /lc:projets -->"] as const;

const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
/** « 11 décembre 2026 » (« 1er » pour le premier du mois) */
export function dateFr(iso: string): string {
  const [a, m, j] = iso.split("-").map(Number);
  return `${j === 1 ? "1er" : j} ${MOIS[m - 1]} ${a}`;
}
const nbsp = (t: string) => t.replace(/[  ]/g, " ");
const euros = (n: number) => `${nbsp(Math.round(n).toLocaleString("fr-FR"))} €`;
const signe = (n: number) => (Math.round(n) === 0 ? "0 €" : `${n < 0 ? "−" : "+"} ${euros(Math.abs(n))}`);
const href = (slug: string) => `/pages/${slug}`;
const sourceOfficielle = (p: Projet) => p.sources.find((s) => s.type === "officiel");

/** Bandeau d'avertissement du stade (role="note") */
export function bandeauProjet(p: Projet): string {
  const source = sourceOfficielle(p);
  const lienSource = source ? `<a class="underline font-medium" href="${source.url}" rel="noopener" target="_blank">${echapper(source.libelle)}</a>` : "À VÉRIFIER";
  const bloc = (couleur: string, contenu: string) =>
    `<div role="note" data-stade="${p.stade}" class="rounded-lg border-l-4 p-4 text-sm ${couleur}">${contenu}</div>`;
  switch (p.stade) {
    case "annonce":
    case "projet":
    case "vote":
      return bloc(
        "border-yellow-400 bg-yellow-50 text-yellow-900",
        `<p><strong>⚠️ Mesure en discussion : ces montants ne sont PAS en vigueur.</strong></p>
          <p class="mt-1">Stade : ${LIBELLES_STADE[p.stade]} · Application prévue : ${echapper(p.application)} · Vérifié le ${dateFr(p.maj)} · Source officielle : ${lienSource}</p>`,
      );
    case "publie":
      return bloc(
        "border-green-500 bg-green-50 text-green-900",
        `<p><strong>Adopté et publié au Journal officiel : s'applique à partir du ${dateFr(p.dateEffetPrevue)}.</strong></p>
          <p class="mt-1">Vérifié le ${dateFr(p.maj)} · Source officielle : ${lienSource}</p>`,
      );
    case "en_vigueur":
      return bloc(
        "border-green-500 bg-green-50 text-green-900",
        `<p><strong>En vigueur depuis le ${dateFr(p.dateStade ?? p.dateEffetPrevue)}.</strong> <a class="underline font-medium" href="${p.calculateur}">${echapper(p.libelleCalculateur)} à jour →</a></p>
          <p class="mt-1">Vérifié le ${dateFr(p.maj)} · Source officielle : ${lienSource}</p>`,
      );
    case "abandonne":
      return bloc(
        "border-gray-400 bg-gray-100 text-gray-800",
        `<p><strong>Mesure abandonnée${p.dateStade ? ` le ${dateFr(p.dateStade)}` : ""} : ces montants ne s'appliqueront pas.</strong> <a class="underline font-medium" href="${p.calculateur}">${echapper(p.libelleCalculateur)} (règles en vigueur) →</a></p>
          <p class="mt-1">Vérifié le ${dateFr(p.maj)} · Source officielle : ${lienSource}</p>`,
      );
  }
}

/** Encadré du simulateur : un lien par mesure à venir (vide s'il n'y en a pas) */
export function encadreCalculateur(calculateur: string, projets = PROJETS): string {
  const [debut, fin] = MARQUEURS_ENCADRE_PROJETS;
  const actifs = projets.filter((p) => p.calculateur === calculateur && encadreActif(p));
  if (!actifs.length) return `${debut}\n      ${fin}`;
  const lignes = actifs
    .map(
      (p) =>
        `<p><strong>Un changement est prévu :</strong> ${echapper(p.titreCourt)} (${LIBELLES_STADE[p.stade].toLowerCase()}). <a class="font-semibold underline" href="${href(p.slug)}">Simulez le projet →</a></p>`,
    )
    .join("\n        ");
  return `${debut}
      <aside role="note" class="mb-6 rounded-lg border-l-4 border-yellow-400 bg-yellow-50 p-4 text-sm text-yellow-900">
        ${lignes}
      </aside>
      ${fin}`;
}

/** Calculateurs qui reçoivent un encadré (chemins des pages) */
export const CALCULATEURS_PROJETS = [...new Set(PROJETS.map((p) => p.calculateur))];

const TD = "border border-gray-300 px-3 py-2 text-right text-gray-900 whitespace-nowrap";
const TH = "border border-gray-300 px-3 py-2";

const blocFaq = (faq: [string, string][]) =>
  faq
    .map(
      ([q, a]) => `          <div>
            <h3 class="text-lg font-semibold text-gray-900 mb-1" data-faq-q="faq">${echapper(q)}</h3>
            <p class="text-gray-700" data-faq-a="faq">${a}</p>
          </div>`,
    )
    .join("\n");

/** Cas types d'un projet d'impôt sur le revenu (revenu net imposable) */
export const CAS_TYPES_IR: { libelle: string; situation: SituationIR }[] = [
  { libelle: "Célibataire, 20 000 €", situation: { revenu: 20000, couple: false, enfants: 0 } },
  { libelle: "Célibataire, 35 000 €", situation: { revenu: 35000, couple: false, enfants: 0 } },
  { libelle: "Parent isolé, 1 enfant, 40 000 €", situation: { revenu: 40000, couple: false, enfants: 1, parentIsole: true } },
  { libelle: "Couple sans enfant, 45 000 €", situation: { revenu: 45000, couple: true, enfants: 0 } },
  { libelle: "Couple, 2 enfants, 70 000 €", situation: { revenu: 70000, couple: true, enfants: 2 } },
];

function tableauParametresIR(p: Projet): string {
  const { actuel, projet } = p.parametres;
  const lignes: [string, number, number][] = [
    ...actuel.bareme.slice(0, -1).map((t, i): [string, number, number] => [`Fin de la tranche à ${Math.round(t.taux * 100)} %`, t.plafond, projet.bareme[i].plafond]),
    ["Plafond de l'avantage par demi-part", actuel.parametres.plafondDemiPart, projet.parametres.plafondDemiPart],
    ["Plafond parent isolé (premier enfant)", actuel.parametres.plafondParentIsolePremierEnfant, projet.parametres.plafondParentIsolePremierEnfant],
    ["Décote : forfait célibataire", actuel.parametres.decote.seul.forfait, projet.parametres.decote.seul.forfait],
    ["Décote : forfait couple", actuel.parametres.decote.couple.forfait, projet.parametres.decote.couple.forfait],
  ];
  return lignes
    .map(([l, a, b]) => `<tr><th scope="row" class="${TH} text-left font-medium text-gray-900">${l}</th><td class="${TD}">${euros(a)}</td><td class="${TD} font-semibold">${euros(b)}</td></tr>`)
    .join("\n              ");
}

function cas(p: Projet) {
  return CAS_TYPES_IR.map((c) => ({ ...c, r: comparerIR(p, c.situation) }));
}

/** Formulaire du simulateur comparatif (le script le remplit dans le navigateur) */
const SIMULATEUR = (p: Projet) => `
      <section class="bg-white rounded-lg shadow p-6" aria-labelledby="simulateur-projet">
        <h2 id="simulateur-projet" class="text-2xl font-bold text-gray-900 mb-2">Simulez : règles actuelles ou projet</h2>
        <p class="text-gray-700 mb-4">Même revenu, mêmes parts : seul le barème change. Résultat indicatif, hors réductions et crédits d'impôt.</p>
        <form id="form-projet" data-projet="${p.id}" class="grid gap-4 sm:grid-cols-2" novalidate>
          <label class="block text-sm font-medium text-gray-700">Revenu net imposable du foyer (€ par an)
            <input name="revenu" type="number" min="0" step="100" value="35000" inputmode="numeric" class="calculator-input mt-1" required />
          </label>
          <label class="block text-sm font-medium text-gray-700">Situation
            <select name="situation" class="calculator-input mt-1">
              <option value="seul">Célibataire, divorcé ou veuf</option>
              <option value="couple">Marié ou pacsé</option>
            </select>
          </label>
          <label class="block text-sm font-medium text-gray-700">Enfants à charge
            <input name="enfants" type="number" min="0" max="10" step="1" value="0" inputmode="numeric" class="calculator-input mt-1" />
          </label>
          <label class="flex items-center gap-2 text-sm font-medium text-gray-700 sm:mt-6">
            <input name="parentIsole" type="checkbox" class="h-4 w-4" /> Je vis seul(e) avec mes enfants (case T)
          </label>
        </form>
        <div id="resultat-projet" class="mt-6 grid gap-4 sm:grid-cols-3" aria-live="polite">
          <div class="rounded-lg border border-gray-200 p-4"><p class="text-sm text-gray-600">Règles actuelles (impôt 2026)</p><p class="mt-1 text-2xl font-bold text-gray-900" data-sortie="actuel">—</p></div>
          <div class="rounded-lg border border-yellow-300 bg-yellow-50 p-4"><p class="text-sm text-yellow-900">Projet (non en vigueur)</p><p class="mt-1 text-2xl font-bold text-gray-900" data-sortie="projet">—</p></div>
          <div class="rounded-lg border border-gray-200 p-4"><p class="text-sm text-gray-600">Écart</p><p class="mt-1 text-2xl font-bold text-gray-900" data-sortie="ecart">—</p></div>
        </div>
        <p class="mt-3 text-xs text-gray-600" data-sortie="parts"></p>
      </section>`;

export function pageProjet(p: Projet, aujourdhui: string): string {
  const url = urlPage(p.slug);
  const ariane = filAriane([
    { nom: "Accueil", url: SITE },
    { nom: "Changements à venir", url: urlPage(SLUG_INDEX_PROJETS) },
    { nom: p.titreCourt, url },
  ]);
  const lesCas = cas(p);
  const exemple = lesCas[1];
  const description = `${p.titreCourt} : ${LIBELLES_STADE[p.stade].toLowerCase()}, pas encore en vigueur. Exemple : ${exemple.libelle.toLowerCase()}, ${euros(exemple.r.actuel.impotNet)} aujourd'hui, ${euros(exemple.r.projet.impotNet)} avec le projet. Simulez votre cas.`;

  const lignesCas = lesCas
    .map(
      (c) =>
        `<tr><th scope="row" class="${TH} text-left font-medium text-gray-900">${c.libelle}<span class="block text-xs font-normal text-gray-600">${nbsp(c.r.parts.toLocaleString("fr-FR"))} part${c.r.parts > 1 ? "s" : ""}</span></th><td class="${TD}">${euros(c.r.actuel.impotNet)}</td><td class="${TD} font-semibold">${euros(c.r.projet.impotNet)}</td><td class="${TD}">${signe(c.r.ecart)}</td></tr>`,
    )
    .join("\n              ");

  const calendrier = p.calendrier
    .map((e) => `<li><span class="font-medium text-gray-900">${dateFr(e.date)}</span> : ${echapper(e.libelle)}</li>`)
    .join("\n          ");
  const sources = p.sources
    .map(
      (s) =>
        `<li><a class="text-blue-700 underline hover:text-blue-900" href="${s.url}" rel="noopener" target="_blank">${echapper(s.libelle)}</a> <span class="text-gray-500">(${s.type === "officiel" ? "source officielle" : "presse"}, ${dateFr(s.date)})</span></li>`,
    )
    .join("\n          ");

  const enDiscussion = encadreActif(p) && p.stade !== "publie";
  const faq: [string, string][] = [
    [
      "Ce nouveau barème s'applique-t-il déjà ?",
      enDiscussion
        ? `Non. Le texte est au stade « ${LIBELLES_STADE[p.stade].toLowerCase()} » (vérifié le ${dateFr(p.maj)}). Les montants peuvent encore changer pendant les débats. Pour calculer votre impôt actuel, utilisez le <a class="text-blue-700 underline" href="${p.calculateur}">${echapper(p.libelleCalculateur.toLowerCase())}</a>.`
        : `${LIBELLES_STADE[p.stade]} (vérifié le ${dateFr(p.maj)}).`,
    ],
    [
      "Mon impôt va-t-il baisser ?",
      `À revenu identique, oui, un peu : ${exemple.libelle.toLowerCase()} paierait ${euros(exemple.r.projet.impotNet)} au lieu de ${euros(exemple.r.actuel.impotNet)}. Mais la hausse des tranches sert à compenser l'inflation : si vos revenus augmentent d'environ 2,1 %, votre impôt reste à peu près stable.`,
    ],
    [
      "Les taux d'imposition changent-ils ?",
      "Non. Les cinq taux (0 %, 11 %, 30 %, 41 % et 45 %) restent les mêmes. Seuls les seuils des tranches, les plafonds du quotient familial et la décote sont relevés.",
    ],
    [
      "Quand saura-t-on si c'est définitif ?",
      "Quand la loi de finances sera promulguée et publiée au Journal officiel. Nous suivons le texte chaque jour et mettons cette page à jour à chaque étape.",
    ],
  ];

  let html = `${tete(p.titre, description, url, [`<script type="application/ld+json">${ariane.jsonLd}</script>`, FAQ_VIDE])}

  <body class="bg-gray-50">
${entete(p.calculateur, p.libelleCalculateur.replace(/ sur le revenu$/, ""))}

    <section class="bg-gradient-to-r from-blue-700 to-indigo-800 text-white py-10">
      <div class="max-w-4xl mx-auto px-4">
        ${ariane.html}
        <h1 class="mt-3 text-3xl sm:text-4xl font-bold">${echapper(p.titre)}</h1>
        <p class="mt-4 text-lg text-blue-50">${echapper(p.resume)}</p>
      </div>
    </section>

    <main class="max-w-4xl mx-auto px-4 py-10 space-y-10">
      ${bandeauProjet(p)}
${SIMULATEUR(p)}

      <section class="bg-white rounded-lg shadow p-6">
        <h2 class="text-2xl font-bold text-gray-900 mb-2">Ce qui change</h2>
        <p class="text-gray-700 mb-4">Montants du barème actuel (impôt 2026 sur les revenus 2025) et du projet, par part de quotient familial.</p>
        <div class="overflow-x-auto">
          <table class="w-full border-collapse text-sm">
            <thead class="bg-gray-100"><tr><th scope="col" class="${TH} text-left">Paramètre</th><th scope="col" class="${TH} text-right">Actuel</th><th scope="col" class="${TH} text-right">Projet</th></tr></thead>
            <tbody>
              ${tableauParametresIR(p)}
            </tbody>
          </table>
        </div>
      </section>

      <section class="bg-white rounded-lg shadow p-6">
        <h2 class="text-2xl font-bold text-gray-900 mb-2">Exemples à revenu identique</h2>
        <p class="text-gray-700 mb-4">Impôt net après décote, revenu net imposable du foyer, sans réduction ni crédit d'impôt.</p>
        <div class="overflow-x-auto">
          <table class="w-full border-collapse text-sm">
            <thead class="bg-gray-100"><tr><th scope="col" class="${TH} text-left">Foyer</th><th scope="col" class="${TH} text-right">Règles actuelles</th><th scope="col" class="${TH} text-right">Projet</th><th scope="col" class="${TH} text-right">Écart</th></tr></thead>
            <tbody>
              ${lignesCas}
            </tbody>
          </table>
        </div>
      </section>

      <section class="bg-white rounded-lg shadow p-6">
        <h2 class="text-2xl font-bold text-gray-900 mb-3">Où en est le texte ?</h2>
        <ol class="space-y-2 text-gray-700">
          ${calendrier}
        </ol>
      </section>

      <section class="bg-white rounded-lg shadow p-6">
        <h2 class="text-2xl font-bold text-gray-900 mb-4">Questions fréquentes</h2>
        <div class="space-y-5">
${blocFaq(faq)}
        </div>
      </section>

      <section class="bg-white rounded-lg shadow p-6">
        <h2 class="text-xl font-bold text-gray-900 mb-3">Sources</h2>
        <ul class="space-y-2 text-sm">
          ${sources}
        </ul>
        <p class="mt-3 text-sm text-gray-600">Page mise à jour le ${dateFr(p.maj)}. <a class="text-blue-700 underline" href="${href(SLUG_INDEX_PROJETS)}">Tous les changements à venir</a> · <a class="text-blue-700 underline" href="${p.calculateur}">${echapper(p.libelleCalculateur)}</a></p>
      </section>
    </main>

${PIED}
    <script type="module" src="/pages/scripts/projet-simulateur.ts"></script>
  </body>
</html>
`;
  if (estNoindex(p, aujourdhui)) html = html.replace(`<meta name="viewport"`, `<meta name="robots" content="noindex" />\n    <meta name="viewport"`);
  return html;
}

const ORDRE_STADES: StadeProjet[] = ["annonce", "projet", "vote", "publie", "en_vigueur", "abandonne"];

/** Sommaire /pages/projets : les mesures regroupées par stade */
export function indexProjets(projets = PROJETS): string {
  const url = urlPage(SLUG_INDEX_PROJETS);
  const titre = "Changements à venir : simulez les projets de loi et les nouvelles règles";
  const ariane = filAriane([
    { nom: "Accueil", url: SITE },
    { nom: "Changements à venir", url },
  ]);
  const description = "Impôt, aides, retraite : les mesures annoncées ou en discussion, leur stade (projet, voté, publié) et une simulation de leur effet. Montants non en vigueur tant que le texte n'est pas publié.";
  const groupes = ORDRE_STADES.map((stade) => ({ stade, liste: projets.filter((p) => p.stade === stade) }))
    .filter((g) => g.liste.length)
    .map(
      (g) => `
      <section class="bg-white rounded-lg shadow p-6">
        <h2 class="text-2xl font-bold text-gray-900 mb-3">${LIBELLES_STADE[g.stade]}</h2>
        <ul class="space-y-3">
${g.liste
  .map(
    (p) => `          <li>
            <a class="text-lg font-semibold text-blue-700 underline hover:text-blue-900" href="${href(p.slug)}">${echapper(p.titreCourt)}</a>
            <p class="text-sm text-gray-700">${echapper(p.resume)}</p>
            <p class="text-xs text-gray-500">${echapper(p.theme)} · application prévue : ${echapper(p.application)} · vérifié le ${dateFr(p.maj)}</p>
          </li>`,
  )
  .join("\n")}
        </ul>
      </section>`,
    )
    .join("\n");

  return `${tete(titre, description, url, [`<script type="application/ld+json">${ariane.jsonLd}</script>`])}

  <body class="bg-gray-50">
${entete("/pages/simulateurs", "Simulateurs")}

    <section class="bg-gradient-to-r from-blue-700 to-indigo-800 text-white py-10">
      <div class="max-w-4xl mx-auto px-4">
        ${ariane.html}
        <h1 class="mt-3 text-3xl sm:text-4xl font-bold">${echapper(titre)}</h1>
        <p class="mt-4 text-lg text-blue-50">Les mesures annoncées ou en cours d'examen, avec leur stade vérifié sur les sources officielles. Tant qu'un texte n'est pas en vigueur, nos simulateurs continuent d'appliquer les règles actuelles.</p>
      </div>
    </section>

    <main class="max-w-4xl mx-auto px-4 py-10 space-y-10">
${groupes}
    </main>

${PIED}
  </body>
</html>
`;
}

/** Pages du sitemap (hors mesures abandonnées depuis plus de 30 jours) et leur date */
export function pagesSitemapProjets(aujourdhui: string, projets = PROJETS): Record<string, string> {
  const visibles = projets.filter((p) => !estNoindex(p, aujourdhui));
  const derniere = projets.map((p) => p.maj).sort().pop() ?? aujourdhui;
  return Object.fromEntries([[SLUG_INDEX_PROJETS, derniere], ...visibles.map((p) => [p.slug, p.maj])]);
}
