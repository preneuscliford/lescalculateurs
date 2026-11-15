/**
 * Pages « combien de chômage pour un salaire de … net » et leur sommaire, générées depuis
 * src/data/chomage-salaire-pages.json par scripts/generate-pages-questions.cjs.
 *
 * Les montants sont des marqueurs data-exemple « chomage-salaire » (calculerChomageSelonSalaire,
 * src/utils/areCalculEngine.ts), recalculés à chaque build ; la meta description et les durées,
 * où un <span> n'a pas sa place, sont calculées ici avec le même moteur.
 */
import liste from "../../data/chomage-salaire-pages.json";
import {
  calculerAllocationJournaliere,
  calculerChomageSelonSalaire,
  calculerDureeIndemnisation,
  salaireBrutSeuilDegressivite,
  type ChomageSelonSalaireResult,
} from "../areCalculEngine";
import { baremes } from "../../data/baremes";
import { socialBaremes } from "../../data/social-baremes";
import { FAQ_VIDE, PIED, SITE, echapper, entete, filAriane, tete, urlPage } from "./pagesQuestions";

export interface PageChomageSalaire {
  /** Salaire mensuel net, ou « smic » (SMIC net temps plein des barèmes) */
  salaire: number | "smic";
  slug: string;
  miseAJour: string;
  statut: string;
  /** Anciennes pages redirigées (301) vers celle-ci */
  remplace?: string[];
}

export interface SommaireChomageSalaire {
  slug: string;
  titre: string;
  ariane: string;
  miseAJour: string;
  statut: string;
  remplace?: string[];
}

const SMIC_NET = baremes.smic.mensuel_net_35h_estimation;
/** Salaire net d'une page (le SMIC est lu dans les barèmes) */
export const salaireNet = (p: PageChomageSalaire) => (p.salaire === "smic" ? SMIC_NET : p.salaire);

export const PAGES_CHOMAGE_SALAIRE = (liste.pages as PageChomageSalaire[])
  .filter((p) => p.statut === "valide")
  .sort((a, b) => salaireNet(a) - salaireNet(b));
const sommaire = liste.sommaire as SommaireChomageSalaire;
export const SOMMAIRE_CHOMAGE_SALAIRE = sommaire.statut === "valide" ? sommaire : null;
const toutes = [...PAGES_CHOMAGE_SALAIRE, ...(SOMMAIRE_CHOMAGE_SALAIRE ? [SOMMAIRE_CHOMAGE_SALAIRE] : [])];
export const SLUGS_CHOMAGE_SALAIRE = toutes.map((p) => p.slug);
/** Date de la dernière modification du contenu de chaque page (lastmod du sitemap) */
export const DATES_CHOMAGE_SALAIRE: Record<string, string> = Object.fromEntries(toutes.map((p) => [p.slug, p.miseAJour]));
export const REDIRECTIONS_CHOMAGE_SALAIRE = toutes.flatMap((p) => (p.remplace ?? []).map((de) => ({ de, vers: p.slug })));

const ARE = socialBaremes.are;
const href = (slug: string) => `/pages/${slug}`;
const nbsp = (t: string) => t.replace(/[  ]/g, " ");
const euros = (n: number) => `${nbsp(Math.round(n).toLocaleString("fr-FR"))} €`;
const euros2 = (n: number) => `${nbsp(n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }))} €`;
const pourcent = (n: number) => `${nbsp(n.toLocaleString("fr-FR", { maximumFractionDigits: 1 }))} %`;
const estSmic = (p: PageChomageSalaire) => p.salaire === "smic";
/** « 1 800 € net » ou « le SMIC (1 478 € net) » */
const libelleSalaire = (p: PageChomageSalaire) => (estSmic(p) ? `le SMIC (${euros(SMIC_NET)} net)` : `${euros(salaireNet(p))} net`);
const libelleCourt = (p: PageChomageSalaire) => (estSmic(p) ? `SMIC (${euros(SMIC_NET)})` : euros(salaireNet(p)));
export const titrePage = (p: PageChomageSalaire) =>
  estSmic(p) ? "Combien de chômage au SMIC en 2026 ? Le calcul net" : `Combien de chômage pour ${euros(salaireNet(p))} net par mois en 2026 ?`;

/** Marqueur data-exemple, rempli par sync-exemples au build */
function montant(p: PageChomageSalaire, champ: keyof ChomageSelonSalaireResult, decimales = 0): string {
  return `<span data-exemple="chomage-salaire" data-params='${JSON.stringify({ salaireNet: salaireNet(p) })}' data-champ="${champ}"${decimales ? ` data-decimales="${decimales}"` : ""}></span>`;
}
const calcul = (p: PageChomageSalaire) => calculerChomageSelonSalaire({ salaireNet: salaireNet(p) });

/** Règle de la formule France Travail qui s'applique à ce salaire */
function regleFormule(p: PageChomageSalaire): string {
  const C = ARE.calculJournalier;
  const r = calcul(p);
  const { sjr, allocationJournaliere } = calculerAllocationJournaliere(r.salaireBrut);
  const option1 = sjr * C.tauxOption1 + C.partFixe;
  const option2 = sjr * C.tauxOption2;
  if (Math.abs(allocationJournaliere - sjr * C.plafondPourcentageSjr) < 1e-9) return `75 % du SJR (plafond de l'allocation)`;
  if (Math.abs(allocationJournaliere - C.minimumJournalier) < 1e-9) return `minimum de ${euros2(C.minimumJournalier)} par jour`;
  return option1 >= option2
    ? `${pourcent(C.tauxOption1 * 100)} du SJR + ${euros2(C.partFixe)} (plus favorable que ${pourcent(C.tauxOption2 * 100)} du SJR)`
    : `${pourcent(C.tauxOption2 * 100)} du SJR (plus favorable que ${pourcent(C.tauxOption1 * 100)} du SJR + ${euros2(C.partFixe)})`;
}

/** Durées d'indemnisation (en mois) selon le temps travaillé et l'âge, contrat sans interruption */
function dureeMois(moisTravailles: number, age: number, ruptureConventionnelle = false): string {
  const fenetre = age >= 55 ? ARE.reglesEligibilite.fenetreReference55AnsEtPlusMois : ARE.reglesEligibilite.fenetreReferenceMoins55AnsMois;
  const d = calculerDureeIndemnisation({
    joursCalendaires: Math.round(Math.min(moisTravailles, fenetre) * 30.42),
    agePersonne: age,
    ruptureConventionnelle,
    dateFinContrat: new Date("2026-11-15T00:00:00Z"),
  });
  const mois = Math.round((d.jours / 30.42) * 2) / 2;
  return `${nbsp(mois.toLocaleString("fr-FR"))} mois`;
}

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

const listeLiens = (liens: { href: string; libelle: string }[]) =>
  liens.map((l) => `          <li><a class="text-blue-700 underline hover:text-blue-900" href="${l.href}">${echapper(l.libelle)}</a></li>`).join("\n");

const SOURCES = `Sources : Unédic, fiches « Allocation d'aide au retour à l'emploi » (5 octobre 2026), « Retenues sociales sur les allocations » (13 octobre 2026) et « Durée d'indemnisation » ; France Travail, montant de l'allocation. Paramètres au 1er juillet 2025, sans revalorisation au 1er juillet 2026.`;

const blocDurees = `
      <section class="bg-white rounded-lg shadow p-6">
        <h2 class="text-2xl font-bold text-gray-900 mb-2">Pendant combien de temps ?</h2>
        <p class="text-gray-700 mb-4">La durée ne dépend pas du salaire, mais du temps travaillé avant la fin du contrat et de l'âge (durée calendaire × 0,75, au moins 182 jours, contrat sans interruption).</p>
        <div class="overflow-x-auto">
          <table class="w-full border-collapse text-sm">
            <thead class="bg-gray-100"><tr><th scope="col" class="${TH} text-left">Temps travaillé</th><th scope="col" class="${TH} text-right">Moins de 55 ans</th><th scope="col" class="${TH} text-right">55 ou 56 ans</th><th scope="col" class="${TH} text-right">57 ans et plus</th></tr></thead>
            <tbody>
              ${[6, 12, 24, 36]
                .map(
                  (m) =>
                    `<tr><th scope="row" class="${TH} text-left font-medium text-gray-900">${m} mois</th><td class="${TD}">${dureeMois(m, 40)}</td><td class="${TD}">${dureeMois(m, 55)}</td><td class="${TD}">${dureeMois(m, 57)}</td></tr>`,
                )
                .join("\n              ")}
            </tbody>
          </table>
        </div>
        <p class="mt-3 text-sm text-gray-600">Après une rupture conventionnelle signée depuis le 1er septembre 2026, la durée est plafonnée à ${dureeMois(24, 40, true)} avant 55 ans et ${dureeMois(36, 55, true)} à partir de 55 ans.</p>
      </section>
`;

export function pageChomageSalaire(p: PageChomageSalaire, pages = PAGES_CHOMAGE_SALAIRE): string {
  const url = urlPage(p.slug);
  const s = SOMMAIRE_CHOMAGE_SALAIRE;
  const titre = titrePage(p);
  const ariane = filAriane([
    { nom: "Accueil", url: SITE },
    { nom: "Simulateur chômage", url: urlPage("are") },
    ...(s ? [{ nom: s.ariane, url: urlPage(s.slug) }] : []),
    { nom: libelleCourt(p), url },
  ]);
  const r = calcul(p);
  const description = `Avec ${libelleSalaire(p)}, l'allocation chômage est d'environ ${euros(r.mensuelNet)} net par mois (${euros(r.mensuelBrut)} brut), soit ${pourcent(r.tauxRemplacementNet)} du salaire. Calcul 2026 détaillé : brut, retenues, durée.`;
  const sansCsg = r.csg === 0 && r.crds === 0;
  const sousSmic = salaireNet(p) < SMIC_NET;
  const R = ARE.retenues;

  const etapes: [string, string, string][] = [
    ["Salaire brut correspondant", `${montant(p, "salaireBrut", 2)} €`, "Cotisations salariales d'un non-cadre (20,84 %)"],
    ["Salaire journalier de référence (SJR)", `${montant(p, "sjr", 2)} €`, "Brut × 12 ÷ 365"],
    ["Allocation journalière brute", `${montant(p, "allocationJournaliereBrute", 2)} €`, regleFormule(p)],
    ["Retraite complémentaire", `− ${montant(p, "retraiteComplementaire", 2)} €`, `3 % du SJR, sans descendre sous ${euros2(R.seuilRetraiteComplementaire)}`],
    ...(sansCsg
      ? ([["CSG et CRDS", "0,00 €", `Non prélevées : allocation brute sous ${euros(R.seuilCsgCrds)} par jour`]] as [string, string, string][])
      : ([
          ["CSG", `− ${montant(p, "csg", 2)} €`, "6,2 % de 98,25 % de l'allocation"],
          ["CRDS", `− ${montant(p, "crds", 2)} €`, "0,5 % de 98,25 % de l'allocation"],
        ] as [string, string, string][])),
    ["Allocation journalière nette", `${montant(p, "allocationJournaliereNette", 2)} €`, ""],
  ];
  const lignesEtapes = etapes
    .map(
      ([l, v, d]) =>
        `<tr><th scope="row" class="${TH} text-left font-medium text-gray-900">${l}${d ? `<span class="block text-xs font-normal text-gray-600">${d}</span>` : ""}</th><td class="${TD}${l.startsWith("Allocation journalière nette") ? " font-semibold" : ""}">${v}</td></tr>`,
    )
    .join("\n              ");

  const i = pages.findIndex((x) => x.slug === p.slug);
  const voisines = pages.slice(Math.max(0, i - 2), i + 3);
  const lignesVoisines = voisines
    .map((x) => {
      const courant = x.slug === p.slug;
      const libelle = courant ? `<strong>${libelleCourt(x)}</strong>` : `<a class="text-blue-700 underline hover:text-blue-900" href="${href(x.slug)}">${libelleCourt(x)}</a>`;
      return `<tr${courant ? ' class="bg-blue-50"' : ""}><th scope="row" class="${TH} text-left font-medium">${libelle}</th><td class="${TD}">${montant(x, "mensuelBrut")} €</td><td class="${TD} font-semibold">${montant(x, "mensuelNet")} €</td><td class="${TD}">${montant(x, "tauxRemplacementNet", 1)} %</td></tr>`;
    })
    .join("\n              ");

  const faq: [string, string][] = [
    [
      estSmic(p) ? "Combien de chômage quand on était payé au SMIC ?" : `Combien de chômage pour ${euros(salaireNet(p))} net par mois ?`,
      `Environ ${montant(p, "mensuelNet")} € net par mois (${montant(p, "mensuelBrut")} € brut), soit ${montant(p, "allocationJournaliereNette", 2)} € net par jour. Un mois de 31 jours donne un peu plus, un mois de 30 jours un peu moins : France Travail paie chaque jour du mois.`,
    ],
    [
      "Pourquoi le chômage net est-il plus faible que le brut ?",
      sansCsg
        ? `Seule la participation à la retraite complémentaire est retenue (${montant(p, "retraiteComplementaire", 2)} € par jour). Avec ce salaire, l'allocation brute reste sous ${euros(R.seuilCsgCrds)} par jour : ni CSG ni CRDS.`
        : `Trois retenues s'appliquent chaque jour : ${montant(p, "retraiteComplementaire", 2)} € pour la retraite complémentaire, ${montant(p, "csg", 2)} € de CSG et ${montant(p, "crds", 2)} € de CRDS. Si votre revenu fiscal de référence est faible (foyer non imposable), la CSG et la CRDS ne sont pas prélevées.`,
    ],
    [
      "Le chômage baisse-t-il au bout de 6 mois ?",
      `Non. La dégressivité ne touche que les allocations supérieures à ${euros2(ARE.degressivite.seuilAllocationJournaliere)} brut par jour, soit un salaire d'environ ${euros(Math.round(salaireBrutSeuilDegressivite() / 10) * 10)} brut par mois. Elle ne s'applique pas non plus à partir de 55 ans.`,
    ],
    [
      "Et si je touche des primes ou un 13e mois ?",
      "Les primes versées pendant la période de référence entrent dans le salaire de référence : elles augmentent l'allocation. Le simulateur chômage permet de saisir votre salaire brut moyen, primes comprises.",
    ],
  ];
  if (sousSmic) {
    faq.push([
      "Y a-t-il un montant minimum ?",
      `Oui : ${euros2(ARE.calculJournalier.minimumJournalier)} brut par jour, sans dépasser 75 % du salaire journalier de référence. La retenue pour la retraite complémentaire ne peut pas faire descendre l'allocation sous ce minimum.`,
    ]);
  }

  const liens = [
    ...(s ? [{ href: href(s.slug), libelle: "Le chômage pour tous les salaires" }] : []),
    { href: "/pages/are", libelle: "Simulateur chômage (ARE)" },
    { href: "/pages/are/are-calcul-montant-net-2026", libelle: "Passer de l'ARE brute à l'ARE nette" },
    { href: "/pages/are/are-duree-indemnisation-2026", libelle: "Durée d'indemnisation" },
    { href: "/pages/fin-de-droits-chomage", libelle: "Date de fin de droits au chômage" },
    { href: "/pages/salaire-brut-net-calcul-2026", libelle: "Salaire brut en net" },
  ];

  return `${tete(titre, description, url, [`<script type="application/ld+json">${ariane.jsonLd}</script>`, FAQ_VIDE])}

  <body class="bg-gray-50">
${entete("/pages/are", "Simulateur chômage")}

    <section class="bg-gradient-to-r from-blue-700 to-indigo-800 text-white py-10">
      <div class="max-w-4xl mx-auto px-4">
        ${ariane.html}
        <h1 class="mt-3 text-3xl sm:text-4xl font-bold">${echapper(titre)}</h1>
        <p class="mt-4 text-lg text-blue-50">
          Avec ${libelleSalaire(p)} par mois, l'allocation chômage (ARE) est d'environ <strong>${montant(p, "mensuelNet")} € net par mois</strong>
          (${montant(p, "mensuelBrut")} € brut), soit <strong>${montant(p, "tauxRemplacementNet", 1)} %</strong> de votre salaire net.
          Elle est versée jusqu'à ${dureeMois(24, 40)} si vous avez travaillé 2 ans ou plus avant 55 ans.
        </p>
      </div>
    </section>

    <main class="max-w-4xl mx-auto px-4 py-10 space-y-10">
      <section class="bg-white rounded-lg shadow p-6">
        <h2 class="text-2xl font-bold text-gray-900 mb-2">Le calcul pas à pas</h2>
        <p class="text-gray-700 mb-4">Pour ${libelleSalaire(p)} par mois, sans interruption sur la période de référence, salarié non cadre imposable, en métropole.</p>
        <div class="overflow-x-auto">
          <table class="w-full border-collapse text-sm">
            <thead class="bg-gray-100"><tr><th scope="col" class="${TH} text-left">Étape</th><th scope="col" class="${TH} text-right">Par jour</th></tr></thead>
            <tbody>
              ${lignesEtapes}
              <tr class="bg-blue-50"><th scope="row" class="${TH} text-left font-semibold text-gray-900">Par mois (30,42 jours en moyenne)</th><td class="${TD} font-semibold">${montant(p, "mensuelNet")} € net<span class="block text-xs font-normal text-gray-600">${montant(p, "mensuelBrut")} € brut</span></td></tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="bg-white rounded-lg shadow p-6">
        <h2 class="text-2xl font-bold text-gray-900 mb-2">Avec un salaire un peu différent</h2>
        <p class="text-gray-700 mb-4">Allocation mensuelle selon le salaire net, mêmes hypothèses.</p>
        <div class="overflow-x-auto">
          <table class="w-full border-collapse text-sm">
            <thead class="bg-gray-100"><tr><th scope="col" class="${TH} text-left">Salaire net</th><th scope="col" class="${TH} text-right">Chômage brut</th><th scope="col" class="${TH} text-right">Chômage net</th><th scope="col" class="${TH} text-right">Part du salaire</th></tr></thead>
            <tbody>
              ${lignesVoisines}
            </tbody>
          </table>
        </div>
      </section>
${blocDurees}
      <section class="bg-white rounded-lg shadow p-6">
        <h2 class="text-2xl font-bold text-gray-900 mb-4">Questions fréquentes</h2>
        <div class="space-y-5">
${blocFaq(faq)}
        </div>
      </section>

      <section class="bg-white rounded-lg shadow p-6">
        <h2 class="text-xl font-bold text-gray-900 mb-3">Ce que le calcul ne prend pas en compte</h2>
        <p class="text-gray-700">Les primes et le 13e mois, les périodes sans contrat (elles réduisent le salaire journalier de référence), l'exonération de CSG des foyers non imposables, la cotisation supplémentaire d'Alsace-Moselle, le délai d'attente de 7 jours et les différés d'indemnisation (congés payés, indemnités supra-légales). Seul France Travail fixe le montant.</p>
        <p class="mt-3 text-sm text-gray-600">${SOURCES}</p>
      </section>

      <section class="bg-white rounded-lg shadow p-6">
        <h2 class="text-xl font-bold text-gray-900 mb-3">Autres salaires et simulateurs</h2>
        <ul class="grid gap-2 sm:grid-cols-2 text-sm">
${listeLiens(liens)}
        </ul>
      </section>
    </main>

${PIED}
  </body>
</html>
`;
}

/** Page sommaire : une ligne par salaire */
export function sommaireChomageSalaire(s: SommaireChomageSalaire, pages = PAGES_CHOMAGE_SALAIRE): string {
  const url = urlPage(s.slug);
  const ariane = filAriane([
    { nom: "Accueil", url: SITE },
    { nom: "Simulateur chômage", url: urlPage("are") },
    { nom: s.ariane, url },
  ]);
  const premiere = pages[0];
  const derniere = pages[pages.length - 1];
  const description = `Allocation chômage 2026 selon le salaire net : de ${euros(calcul(premiere).mensuelNet)} net par mois pour ${euros(salaireNet(premiere))} à ${euros(calcul(derniere).mensuelNet)} pour ${euros(salaireNet(derniere))}. Brut, net, part du salaire et durée.`;
  const lignes = pages
    .map(
      (p) =>
        `<tr><th scope="row" class="${TH} text-left font-medium"><a class="text-blue-700 underline hover:text-blue-900" href="${href(p.slug)}">${libelleCourt(p)}</a></th><td class="${TD}">${montant(p, "mensuelBrut")} €</td><td class="${TD} font-semibold">${montant(p, "mensuelNet")} €</td><td class="${TD}">${montant(p, "tauxRemplacementNet", 1)} %</td></tr>`,
    )
    .join("\n              ");
  const C = ARE.calculJournalier;
  const faq: [string, string][] = [
    [
      "Le chômage est-il calculé sur le salaire net ou brut ?",
      `Sur le brut : le salaire journalier de référence (SJR) est le salaire brut des 24 derniers mois divisé par le nombre de jours. L'allocation brute est la plus favorable entre ${pourcent(C.tauxOption1 * 100)} du SJR + ${euros2(C.partFixe)} et ${pourcent(C.tauxOption2 * 100)} du SJR, sans dépasser 75 % du SJR. Les montants de ce tableau partent du net pour vous éviter la conversion.`,
    ],
    [
      "Quel est le montant minimum du chômage ?",
      `${euros2(C.minimumJournalier)} brut par jour, soit environ ${euros(C.minimumJournalier * C.coefficientMensuel)} par mois, sauf si 75 % du SJR est plus faible (très petits salaires).`,
    ],
    [
      "Quelle part du salaire touche-t-on au chômage ?",
      `Entre ${montant(derniere, "tauxRemplacementNet", 1)} % et ${montant(premiere, "tauxRemplacementNet", 1)} % du salaire net dans ce tableau : la part est plus forte pour les petits salaires, grâce à la partie fixe de l'allocation.`,
    ],
  ];
  return `${tete(s.titre, description, url, [`<script type="application/ld+json">${ariane.jsonLd}</script>`, FAQ_VIDE])}

  <body class="bg-gray-50">
${entete("/pages/are", "Simulateur chômage")}

    <section class="bg-gradient-to-r from-blue-700 to-indigo-800 text-white py-10">
      <div class="max-w-4xl mx-auto px-4">
        ${ariane.html}
        <h1 class="mt-3 text-3xl sm:text-4xl font-bold">${echapper(s.titre)}</h1>
        <p class="mt-4 text-lg text-blue-50">Allocation chômage (ARE) brute et nette pour chaque salaire net, avec la part du salaire conservée. Choisissez votre salaire pour voir le calcul pas à pas.</p>
      </div>
    </section>

    <main class="max-w-4xl mx-auto px-4 py-10 space-y-10">
      <section class="bg-white rounded-lg shadow p-6">
        <h2 class="text-2xl font-bold text-gray-900 mb-2">Le chômage selon le salaire net</h2>
        <p class="text-gray-700 mb-4">Montants mensuels (30,42 jours en moyenne), salaire constant sur la période de référence, salarié non cadre imposable, en métropole.</p>
        <div class="overflow-x-auto">
          <table class="w-full border-collapse text-sm">
            <thead class="bg-gray-100"><tr><th scope="col" class="${TH} text-left">Salaire net</th><th scope="col" class="${TH} text-right">Chômage brut</th><th scope="col" class="${TH} text-right">Chômage net</th><th scope="col" class="${TH} text-right">Part du salaire</th></tr></thead>
            <tbody>
              ${lignes}
            </tbody>
          </table>
        </div>
        <p class="mt-3 text-xs text-gray-600">${SOURCES}</p>
      </section>
${blocDurees}
      <section class="bg-white rounded-lg shadow p-6">
        <h2 class="text-2xl font-bold text-gray-900 mb-4">Questions fréquentes</h2>
        <div class="space-y-5">
${blocFaq(faq)}
        </div>
      </section>

      <section class="bg-white rounded-lg shadow p-6">
        <h2 class="text-xl font-bold text-gray-900 mb-3">Simulateurs</h2>
        <ul class="grid gap-2 sm:grid-cols-2 text-sm">
${listeLiens([
  { href: "/pages/are", libelle: "Simulateur chômage (ARE)" },
  { href: "/pages/are/are-calcul-montant-net-2026", libelle: "Passer de l'ARE brute à l'ARE nette" },
  { href: "/pages/fin-de-droits-chomage", libelle: "Date de fin de droits au chômage" },
  { href: "/pages/salaire-brut-net-calcul-2026", libelle: "Salaire brut en net" },
])}
        </ul>
      </section>
    </main>

${PIED}
  </body>
</html>
`;
}

/** Marqueurs du bloc de liens inséré dans le simulateur chômage (src/pages/are.html) */
export const MARQUEURS_BLOC_SALAIRES = ["<!-- lc:chomage-salaires -->", "<!-- /lc:chomage-salaires -->"] as const;

/** Bloc « Votre salaire net » du simulateur : un lien par page de salaire et vers le tableau */
export function blocSalairesChomage(pages = PAGES_CHOMAGE_SALAIRE): string {
  const [debut, fin] = MARQUEURS_BLOC_SALAIRES;
  const liens = pages
    .map((p) => `          <li><a class="text-blue-700 underline hover:text-blue-900" href="${href(p.slug)}">${estSmic(p) ? "Au SMIC" : `${euros(salaireNet(p))} net`}</a></li>`)
    .join("\n");
  return `${debut}
        <p class="mt-4 text-gray-700 font-medium">Le calcul détaillé selon votre salaire net :</p>
        <ul class="mt-2 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
${liens}
        </ul>${SOMMAIRE_CHOMAGE_SALAIRE ? `
        <p class="mt-3 text-sm"><a class="text-blue-700 underline hover:text-blue-900" href="${href(SOMMAIRE_CHOMAGE_SALAIRE.slug)}">Le tableau du chômage pour tous les salaires</a></p>` : ""}
        ${fin}`;
}
