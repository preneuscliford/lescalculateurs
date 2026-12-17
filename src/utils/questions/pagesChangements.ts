/**
 * Pages « Ce qui change » générées depuis src/data/changements.ts par
 * scripts/generate-pages-questions.cjs :
 * - /pages/ce-qui-change-en-2027 : prochaines échéances et fil daté des changements de l'année ;
 * - /pages/ce-qui-change-au-1er-janvier-2027 : les changements d'une date d'effet, par statut.
 */
import { ANNEE_SUIVI, CHANGEMENTS, FIL, LIBELLES_STATUT, type Changement, type EntreeFil, type StatutChangement } from "../../data/changements";
import { PIED, SITE, echapper, entete, filAriane, tete, urlPage } from "./pagesQuestions";
import { SLUG_INDEX_PROJETS, dateFr } from "./pagesProjets";

export const SLUG_INDEX_CHANGEMENTS = `ce-qui-change-en-${ANNEE_SUIVI}`;

const MOIS_SLUG = ["janvier", "fevrier", "mars", "avril", "mai", "juin", "juillet", "aout", "septembre", "octobre", "novembre", "decembre"];

/** « 2027-01-01 » → « ce-qui-change-au-1er-janvier-2027 » */
export function slugEcheance(iso: string): string {
  const [a, m, j] = iso.split("-").map(Number);
  return `ce-qui-change-au-${j === 1 ? "1er" : j}-${MOIS_SLUG[m - 1]}-${a}`;
}

/** Dates d'effet distinctes, de la plus proche à la plus lointaine */
export function datesEcheances(changements = CHANGEMENTS): string[] {
  return [...new Set(changements.map((c) => c.dateEffet))].sort();
}

const ORDRE_STATUTS: StatutChangement[] = ["officiel", "en_discussion", "en_attente"];
const TITRES_STATUTS: Record<StatutChangement, string> = {
  officiel: "Ce qui est confirmé",
  en_discussion: "Ce qui est encore en discussion",
  en_attente: "Ce qui reste à confirmer",
};
const COULEURS_STATUT: Record<StatutChangement, string> = {
  officiel: "bg-green-100 text-green-900",
  en_discussion: "bg-yellow-100 text-yellow-900",
  en_attente: "bg-gray-200 text-gray-800",
};

const lienSource = (s: Changement["sources"][number]) =>
  `<a class="text-blue-700 underline hover:text-blue-900" href="${s.url}" rel="noopener" target="_blank">${echapper(s.libelle)}</a> <span class="text-gray-500">(${s.type === "officiel" ? "source officielle" : "presse"}, ${dateFr(s.date)})</span>`;

function blocChangement(c: Changement): string {
  const liens = c.liens.map((l) => `<a class="font-semibold text-blue-700 underline hover:text-blue-900" href="${l.url}">${echapper(l.libelle)} →</a>`).join(" · ");
  return `
        <article id="${c.id}" class="border-t border-gray-200 pt-5">
          <p class="text-xs font-medium"><span class="rounded px-2 py-0.5 ${COULEURS_STATUT[c.statut]}">${LIBELLES_STATUT[c.statut]}</span> <span class="text-gray-500">${echapper(c.theme)}</span></p>
          <h3 class="mt-2 text-xl font-semibold text-gray-900">${echapper(c.titre)}</h3>
          <p class="mt-2 text-gray-700">${echapper(c.texte)}</p>
          ${liens ? `<p class="mt-2 text-sm">${liens}</p>` : ""}
          <ul class="mt-2 space-y-1 text-sm">
            ${c.sources.map((s) => `<li>${lienSource(s)}</li>`).join("\n            ")}
          </ul>
        </article>`;
}

/** Dernière vérification d'une liste de changements */
const derniereMaj = (liste: { maj: string }[]) => liste.map((c) => c.maj).sort().pop() ?? "";

/** Titre d'une page d'échéance, avec les thèmes concernés */
export function titreEcheance(iso: string, changements = CHANGEMENTS): string {
  const mots = changements
    .filter((c) => c.dateEffet === iso)
    .sort((a, b) => a.ordreTitre - b.ordreTitre)
    .map((c) => c.motCle);
  return `Ce qui change au ${dateFr(iso)} : ${[...new Set(mots)].join(", ")}`;
}

export function pageEcheance(iso: string, changements = CHANGEMENTS): string {
  const liste = changements.filter((c) => c.dateEffet === iso);
  const slug = slugEcheance(iso);
  const url = urlPage(slug);
  const titre = titreEcheance(iso, changements);
  const maj = derniereMaj(liste);
  const ariane = filAriane([
    { nom: "Accueil", url: SITE },
    { nom: `Ce qui change en ${ANNEE_SUIVI}`, url: urlPage(SLUG_INDEX_CHANGEMENTS) },
    { nom: dateFr(iso), url },
  ]);
  const confirmes = liste.filter((c) => c.statut === "officiel").length;
  const description = `${liste.length} changements au ${dateFr(iso)}, dont ${confirmes} confirmés par un texte officiel : ${liste.map((c) => c.titre.split(" :")[0]).join(", ")}. Montants, dates et sources officielles, vérifiés le ${dateFr(maj)}.`;

  const sommaire = liste.map((c) => `<li><a class="text-blue-700 underline hover:text-blue-900" href="#${c.id}">${echapper(c.titre)}</a></li>`).join("\n          ");
  const groupes = ORDRE_STATUTS.map((statut) => ({ statut, items: liste.filter((c) => c.statut === statut) }))
    .filter((g) => g.items.length)
    .map(
      (g) => `
      <section class="bg-white rounded-lg shadow p-6 space-y-5">
        <h2 class="text-2xl font-bold text-gray-900">${TITRES_STATUTS[g.statut]}</h2>${g.items.map(blocChangement).join("")}
      </section>`,
    )
    .join("\n");

  return `${tete(titre, description, url, [`<script type="application/ld+json">${ariane.jsonLd}</script>`])}

  <body class="bg-gray-50">
${entete(`/pages/${SLUG_INDEX_CHANGEMENTS}`, "Ce qui change")}

    <section class="bg-gradient-to-r from-blue-700 to-indigo-800 text-white py-10">
      <div class="max-w-4xl mx-auto px-4">
        ${ariane.html}
        <h1 class="mt-3 text-3xl sm:text-4xl font-bold">${echapper(titre)}</h1>
        <p class="mt-4 text-lg text-blue-50">Les nouvelles règles qui s'appliquent au ${dateFr(iso)}, vérifiées sur les sources officielles. Pour chaque mesure : ce qui change, où en est le texte, et le simulateur pour calculer votre cas.</p>
      </div>
    </section>

    <main class="max-w-4xl mx-auto px-4 py-10 space-y-10">
      <div role="note" class="rounded-lg border-l-4 border-blue-500 bg-blue-50 p-4 text-sm text-blue-900">
        <p>Dernière vérification : ${dateFr(maj)}. Une mesure n'est indiquée comme confirmée que si son texte est publié au Journal officiel. Tant qu'un texte n'est pas en vigueur, nos simulateurs appliquent les règles actuelles.</p>
      </div>

      <section class="bg-white rounded-lg shadow p-6">
        <h2 class="text-2xl font-bold text-gray-900 mb-3">En bref</h2>
        <ul class="list-disc pl-5 space-y-1">
          ${sommaire}
        </ul>
      </section>
${groupes}

      <section class="bg-white rounded-lg shadow p-6">
        <p class="text-sm text-gray-700"><a class="text-blue-700 underline" href="/pages/${SLUG_INDEX_CHANGEMENTS}">Toutes les échéances et le fil des changements</a> · <a class="text-blue-700 underline" href="/pages/${SLUG_INDEX_PROJETS}">Simulez les changements à venir</a></p>
      </section>
    </main>

${PIED}
  </body>
</html>
`;
}

function ligneFil(e: EntreeFil): string {
  const lien = e.lien ? ` <a class="font-semibold text-blue-700 underline hover:text-blue-900" href="${e.lien.url}">${echapper(e.lien.libelle)} →</a>` : "";
  return `          <li class="border-l-4 border-blue-200 pl-4">
            <p class="text-sm font-semibold text-gray-900"><time datetime="${e.date}">${dateFr(e.date)}</time></p>
            <p class="text-gray-700">${echapper(e.texte)}${lien}</p>
            <p class="text-xs text-gray-500">Source : <a class="underline" href="${e.source.url}" rel="noopener" target="_blank">${echapper(e.source.libelle)}</a></p>
          </li>`;
}

/** Hub /pages/ce-qui-change-en-<année> : échéances à venir et fil */
export function indexChangements(changements = CHANGEMENTS, fil = FIL): string {
  const url = urlPage(SLUG_INDEX_CHANGEMENTS);
  const titre = `Ce qui change en ${ANNEE_SUIVI} : salaires, aides, impôt, logement (dates et montants)`;
  const ariane = filAriane([
    { nom: "Accueil", url: SITE },
    { nom: `Ce qui change en ${ANNEE_SUIVI}`, url },
  ]);
  const tri = [...fil].sort((a, b) => b.date.localeCompare(a.date));
  const maj = [derniereMaj(changements), tri[0]?.date ?? ""].sort().pop() ?? "";
  const description = `Ce qui change en ${ANNEE_SUIVI} pour les salaires, les aides, l'impôt et le logement : les nouvelles règles par date d'effet et le fil des textes publiés, vérifiés sur les sources officielles. Dernière mise à jour : ${dateFr(maj)}.`;
  const echeances = datesEcheances(changements)
    .map((iso) => {
      const liste = changements.filter((c) => c.dateEffet === iso);
      const confirmes = liste.filter((c) => c.statut === "officiel").length;
      return `          <li>
            <a class="text-lg font-semibold text-blue-700 underline hover:text-blue-900" href="/pages/${slugEcheance(iso)}">Ce qui change au ${dateFr(iso)}</a>
            <p class="text-sm text-gray-700">${liste.length} mesures, dont ${confirmes} confirmées par un texte officiel : ${liste.map((c) => echapper(c.titre.split(" :")[0])).join(", ")}.</p>
          </li>`;
    })
    .join("\n");

  return `${tete(titre, description, url, [`<script type="application/ld+json">${ariane.jsonLd}</script>`])}

  <body class="bg-gray-50">
${entete("/pages/simulateurs", "Simulateurs")}

    <section class="bg-gradient-to-r from-blue-700 to-indigo-800 text-white py-10">
      <div class="max-w-4xl mx-auto px-4">
        ${ariane.html}
        <h1 class="mt-3 text-3xl sm:text-4xl font-bold">${echapper(titre)}</h1>
        <p class="mt-4 text-lg text-blue-50">Les changements de ${ANNEE_SUIVI} qui touchent vos salaires, vos aides, vos impôts et votre logement, avec leur date d'effet et leur source officielle. Mis à jour au fil des publications au Journal officiel.</p>
      </div>
    </section>

    <main class="max-w-4xl mx-auto px-4 py-10 space-y-10">
      <section class="bg-white rounded-lg shadow p-6">
        <h2 class="text-2xl font-bold text-gray-900 mb-3">Prochaines échéances</h2>
        <ul class="space-y-3">
${echeances}
        </ul>
      </section>

      <section class="bg-white rounded-lg shadow p-6">
        <h2 class="text-2xl font-bold text-gray-900 mb-1">Le fil des changements</h2>
        <p class="text-sm text-gray-600 mb-4">Les dernières étapes : textes publiés, votes, entrées en vigueur. Dernière mise à jour : ${dateFr(maj)}.</p>
        <ol class="space-y-4">
${tri.map(ligneFil).join("\n")}
        </ol>
      </section>

      <section class="bg-white rounded-lg shadow p-6">
        <h2 class="text-xl font-bold text-gray-900 mb-2">Simulez les changements à venir</h2>
        <p class="text-gray-700">Pour certaines mesures, nous calculons l'effet sur votre situation avant leur entrée en vigueur. <a class="font-semibold text-blue-700 underline" href="/pages/${SLUG_INDEX_PROJETS}">Voir les simulations →</a></p>
      </section>
    </main>

${PIED}
  </body>
</html>
`;
}

/** Pages du sitemap et leur date de dernière modification */
export function pagesSitemapChangements(changements = CHANGEMENTS, fil = FIL): Record<string, string> {
  const dateFil = fil.map((e) => e.date).sort().pop() ?? "";
  const hub = [derniereMaj(changements), dateFil].sort().pop() ?? "";
  return Object.fromEntries([
    [SLUG_INDEX_CHANGEMENTS, hub],
    ...datesEcheances(changements).map((iso) => [slugEcheance(iso), derniereMaj(changements.filter((c) => c.dateEffet === iso))]),
  ]);
}
