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
export { verdictPTZ } from "../projetsSimulation";
import { LIBELLES_STADE, PROJETS, encadreActif, estNoindex, type Projet, type StadeProjet } from "../../data/projets";
import { comparerIR, comparerPrimeActivite, comparerPTZAncien, verdictPTZ, type SituationIR, type SituationPrimeActivite, type SituationPTZAncien } from "../projetsSimulation";
import { verifierEligibilitePTZ } from "../ptzEligibiliteCalculEngine";
import { socialBaremes } from "../../data/social-baremes";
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

/**
 * Bandeau d'avertissement du stade (role="note").
 * La date s'écrit « Dernière vérification : … » : le build (vite.config.ts, addLastUpdated) efface
 * les « Vérifié le … » écrits dans les pages, ce qui retirait la date du bandeau.
 */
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
          <p class="mt-1">Stade : ${LIBELLES_STADE[p.stade]} · Application prévue : ${echapper(p.application)} · Dernière vérification : ${dateFr(p.maj)} · Source officielle : ${lienSource}</p>`,
      );
    case "publie":
      return bloc(
        "border-green-500 bg-green-50 text-green-900",
        `<p><strong>Adopté et publié au Journal officiel : s'applique à partir du ${dateFr(p.dateEffetPrevue)}.</strong></p>
          <p class="mt-1">Dernière vérification : ${dateFr(p.maj)} · Source officielle : ${lienSource}</p>`,
      );
    case "en_vigueur":
      return bloc(
        "border-green-500 bg-green-50 text-green-900",
        `<p><strong>En vigueur depuis le ${dateFr(p.dateStade ?? p.dateEffetPrevue)}.</strong> <a class="underline font-medium" href="${p.calculateur}">${echapper(p.libelleCalculateur)} à jour →</a></p>
          <p class="mt-1">Dernière vérification : ${dateFr(p.maj)} · Source officielle : ${lienSource}</p>`,
      );
    case "abandonne":
      return bloc(
        "border-gray-400 bg-gray-100 text-gray-800",
        `<p><strong>Mesure abandonnée${p.dateStade ? ` le ${dateFr(p.dateStade)}` : ""} : ces montants ne s'appliqueront pas.</strong> <a class="underline font-medium" href="${p.calculateur}">${echapper(p.libelleCalculateur)} (règles en vigueur) →</a></p>
          <p class="mt-1">Dernière vérification : ${dateFr(p.maj)} · Source officielle : ${lienSource}</p>`,
      );
  }
}

/** « Publié au Journal officiel » → « publié au Journal officiel » (les noms propres gardent leur majuscule) */
const minusculeInitiale = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

/** Encadré du simulateur : un lien par mesure à venir (vide s'il n'y en a pas) */
export function encadreCalculateur(calculateur: string, projets = PROJETS): string {
  const [debut, fin] = MARQUEURS_ENCADRE_PROJETS;
  const actifs = projets.filter((p) => p.calculateur === calculateur && encadreActif(p));
  if (!actifs.length) return `${debut}\n      ${fin}`;
  const lignes = actifs
    .map(
      (p) =>
        `<p><strong>Un changement est prévu :</strong> ${echapper(p.titreCourt)} (${minusculeInitiale(LIBELLES_STADE[p.stade])}). <a class="font-semibold underline" href="${href(p.slug)}">Simulez le projet →</a></p>`,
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

/** Hausse des seuils du barème (première tranche), en % arrondi à une décimale, au format français */
function hausseTranchesIR(p: Projet): string {
  if (p.parametres.simulateur !== "ir") return "";
  const { actuel, projet } = p.parametres;
  return ((projet.bareme[0].plafond / actuel.bareme[0].plafond - 1) * 100).toFixed(1).replace(".", ",");
}

function tableauParametresIR(p: Projet): string {
  if (p.parametres.simulateur !== "ir") return "";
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
const SIMULATEUR_IR = (p: Projet) => `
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

/** Contenu propre au simulateur concerné : description, formulaire, tableaux et FAQ */
interface VueProjet {
  description: string;
  simulateur: string;
  changements: string;
  exemples: string;
  faq: [string, string][];
}

const tableau = (entetes: string[], lignes: string) => `<div class="overflow-x-auto">
          <table class="w-full border-collapse text-sm">
            <thead class="bg-gray-100"><tr>${entetes.map((e, i) => `<th scope="col" class="${TH} ${i === 0 ? "text-left" : "text-right"}">${e}</th>`).join("")}</tr></thead>
            <tbody>
              ${lignes}
            </tbody>
          </table>
        </div>`;

function vueIR(p: Projet, enDiscussion: boolean): VueProjet {
  const lesCas = cas(p);
  const exemple = lesCas[1];
  const lignesCas = lesCas
    .map(
      (c) =>
        `<tr><th scope="row" class="${TH} text-left font-medium text-gray-900">${c.libelle}<span class="block text-xs font-normal text-gray-600">${nbsp(c.r.parts.toLocaleString("fr-FR"))} part${c.r.parts > 1 ? "s" : ""}</span></th><td class="${TD}">${euros(c.r.actuel.impotNet)}</td><td class="${TD} font-semibold">${euros(c.r.projet.impotNet)}</td><td class="${TD}">${signe(c.r.ecart)}</td></tr>`,
    )
    .join("\n              ");
  return {
    description: `${p.titreCourt} : ${LIBELLES_STADE[p.stade].toLowerCase()}, pas encore en vigueur. Exemple : ${exemple.libelle.toLowerCase()}, ${euros(exemple.r.actuel.impotNet)} aujourd'hui, ${euros(exemple.r.projet.impotNet)} avec le projet. Simulez votre cas.`,
    simulateur: SIMULATEUR_IR(p),
    changements: `
      <section class="bg-white rounded-lg shadow p-6">
        <h2 class="text-2xl font-bold text-gray-900 mb-2">Ce qui change</h2>
        <p class="text-gray-700 mb-4">Montants du barème actuel (impôt 2026 sur les revenus 2025) et du projet, par part de quotient familial.</p>
        ${tableau(["Paramètre", "Actuel", "Projet"], tableauParametresIR(p))}
      </section>`,
    exemples: `
      <section class="bg-white rounded-lg shadow p-6">
        <h2 class="text-2xl font-bold text-gray-900 mb-2">Exemples à revenu identique</h2>
        <p class="text-gray-700 mb-4">Impôt net après décote, revenu net imposable du foyer, sans réduction ni crédit d'impôt.</p>
        ${tableau(["Foyer", "Règles actuelles", "Projet", "Écart"], lignesCas)}
      </section>`,
    faq: [
      [
        "Ce nouveau barème s'applique-t-il déjà ?",
        enDiscussion
          ? `Non. Le texte est au stade « ${LIBELLES_STADE[p.stade].toLowerCase()} » (dernière vérification : ${dateFr(p.maj)}). Les montants peuvent encore changer pendant les débats. Pour calculer votre impôt actuel, utilisez le <a class="text-blue-700 underline" href="${p.calculateur}">${echapper(p.libelleCalculateur.toLowerCase())}</a>.`
          : `${LIBELLES_STADE[p.stade]} (dernière vérification : ${dateFr(p.maj)}).`,
      ],
      [
        "Mon impôt va-t-il baisser ?",
        `À revenu identique, oui, un peu : ${exemple.libelle.toLowerCase()} paierait ${euros(exemple.r.projet.impotNet)} au lieu de ${euros(exemple.r.actuel.impotNet)}. Mais la hausse des tranches sert à compenser l'inflation : si vos revenus augmentent d'environ ${hausseTranchesIR(p)} %, votre impôt reste à peu près stable.`,
      ],
      [
        "Les taux d'imposition changent-ils ?",
        "Non. Les cinq taux (0 %, 11 %, 30 %, 41 % et 45 %) restent les mêmes. Seuls les seuils des tranches, les plafonds du quotient familial et la décote sont relevés.",
      ],
      [
        "Quand saura-t-on si c'est définitif ?",
        "Quand la loi de finances sera promulguée et publiée au Journal officiel. Nous suivons le texte chaque jour et mettons cette page à jour à chaque étape.",
      ],
    ],
  };
}

/** Cas types d'un projet de prime d'activité (montants mensuels, locataire sans aide au logement) */
export const CAS_TYPES_PRIME_ACTIVITE: { libelle: string; situation: SituationPrimeActivite }[] = [
  { libelle: "Personne seule, 900 € net, 30 € payés par l'employeur", situation: { revenus: 900, partEmployeur: 30, couple: false, enfants: 0, aideLogement: false } },
  { libelle: "Personne seule, 1 200 € net, 40 € payés par l'employeur", situation: { revenus: 1200, partEmployeur: 40, couple: false, enfants: 0, aideLogement: false } },
  { libelle: "Personne seule, 1 800 € net, 40 € payés par l'employeur", situation: { revenus: 1800, partEmployeur: 40, couple: false, enfants: 0, aideLogement: false } },
  { libelle: "Parent seul, 1 enfant, 1 300 € net, 40 € payés par l'employeur", situation: { revenus: 1300, partEmployeur: 40, couple: false, enfants: 1, aideLogement: false } },
  {
    libelle: "Couple, 2 enfants, 1 500 € et 1 000 € net, 40 € et 30 € payés par les employeurs",
    situation: { revenus: 1500, partEmployeur: 40, couple: true, enfants: 2, revenusConjoint: 1000, partEmployeurConjoint: 30, aideLogement: false },
  },
];

const pourcent = (taux: number) => `${nbsp(String(Math.round(taux * 10000) / 100).replace(".", ","))} %`;
const centimes = (n: number) => `${nbsp(String(Math.round(n * 100)))} centimes`;

const SIMULATEUR_PRIME_ACTIVITE = (p: Projet) => `
      <section class="bg-white rounded-lg shadow p-6" aria-labelledby="simulateur-projet">
        <h2 id="simulateur-projet" class="text-2xl font-bold text-gray-900 mb-2">Simulez : règles actuelles ou décret de 2027</h2>
        <p class="text-gray-700 mb-4">Même salaire, même foyer : seule la prise en compte de la part payée par l'employeur change. Montants mensuels, résultat indicatif.</p>
        <form id="form-projet" data-projet="${p.id}" class="grid gap-4 sm:grid-cols-2" novalidate>
          <label class="block text-sm font-medium text-gray-700">Votre salaire net mensuel (€)
            <input name="revenus" type="number" min="0" step="10" value="1200" inputmode="numeric" class="calculator-input mt-1" required />
          </label>
          <label class="block text-sm font-medium text-gray-700">Part payée par votre employeur pour la mutuelle et la prévoyance (€ par mois)
            <input name="partEmployeur" type="number" min="0" step="1" value="40" inputmode="numeric" class="calculator-input mt-1" />
          </label>
          <label class="block text-sm font-medium text-gray-700">Situation
            <select name="situation" class="calculator-input mt-1">
              <option value="seul">Seul(e)</option>
              <option value="couple">En couple</option>
            </select>
          </label>
          <label class="block text-sm font-medium text-gray-700">Enfants à charge
            <input name="enfants" type="number" min="0" max="10" step="1" value="0" inputmode="numeric" class="calculator-input mt-1" />
          </label>
          <label class="block text-sm font-medium text-gray-700" data-conjoint>Salaire net mensuel du conjoint (€)
            <input name="revenusConjoint" type="number" min="0" step="10" value="0" inputmode="numeric" class="calculator-input mt-1" />
          </label>
          <label class="block text-sm font-medium text-gray-700" data-conjoint>Part payée par l'employeur du conjoint (€ par mois)
            <input name="partEmployeurConjoint" type="number" min="0" step="1" value="0" inputmode="numeric" class="calculator-input mt-1" />
          </label>
          <label class="flex items-center gap-2 text-sm font-medium text-gray-700 sm:col-span-2">
            <input name="aideLogement" type="checkbox" class="h-4 w-4" /> Je suis locataire et je touche une aide au logement (APL, ALS, ALF)
          </label>
        </form>
        <div id="resultat-projet" class="mt-6 grid gap-4 sm:grid-cols-3" aria-live="polite">
          <div class="rounded-lg border border-gray-200 p-4"><p class="text-sm text-gray-600">Règles actuelles</p><p class="mt-1 text-2xl font-bold text-gray-900" data-sortie="actuel">—</p></div>
          <div class="rounded-lg border border-yellow-300 bg-yellow-50 p-4"><p class="text-sm text-yellow-900">Avec le décret (pas encore appliqué)</p><p class="mt-1 text-2xl font-bold text-gray-900" data-sortie="projet">—</p></div>
          <div class="rounded-lg border border-gray-200 p-4"><p class="text-sm text-gray-600">Écart par mois</p><p class="mt-1 text-2xl font-bold text-gray-900" data-sortie="ecart">—</p></div>
        </div>
        <p class="mt-3 text-xs text-gray-600" data-sortie="parts"></p>
      </section>`;

const eurosCentimes = (n: number) => `${nbsp(n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }))} €`;
const signeCentimes = (n: number) => (Math.round(n * 100) === 0 ? "0 €" : `${n < 0 ? "−" : "+"} ${eurosCentimes(Math.abs(n))}`);

function vuePrimeActivite(p: Projet, enDiscussion: boolean): VueProjet {
  const taux = socialBaremes.primeActivite.revenusProfessionnelsPrisEnCompte;
  const perteParEuro = 1 - taux;
  const lesCas = CAS_TYPES_PRIME_ACTIVITE.map((c) => ({ ...c, r: comparerPrimeActivite(p, c.situation) }));
  const exemple = lesCas[1];
  const lignesCas = lesCas
    .map(
      (c) =>
        `<tr><th scope="row" class="${TH} text-left font-medium text-gray-900">${c.libelle}</th><td class="${TD}">${eurosCentimes(c.r.actuel.montantEstime)}</td><td class="${TD} font-semibold">${eurosCentimes(c.r.projet.montantEstime)}</td><td class="${TD}">${signeCentimes(c.r.ecart)}</td><td class="${TD}">${signe(c.r.ecart * 12)}</td></tr>`,
    )
    .join("\n              ");
  const ligne = (libelle: string, actuel: string, projet: string) =>
    `<tr><th scope="row" class="${TH} text-left font-medium text-gray-900">${libelle}</th><td class="${TD} whitespace-normal">${actuel}</td><td class="${TD} whitespace-normal font-semibold">${projet}</td></tr>`;
  const lignesRegles = [
    ligne("Part de l'employeur (mutuelle, prévoyance collectives)", "Non comptée", "Comptée dans les revenus professionnels"),
    ligne("Revenus professionnels ajoutés au montant forfaitaire", pourcent(taux), pourcent(taux)),
    ligne("Montant forfaitaire (personne seule)", eurosCentimes(socialBaremes.primeActivite.montantForfaitaire.nonMajoree.unePersonne), eurosCentimes(socialBaremes.primeActivite.montantForfaitaire.nonMajoree.unePersonne)),
    ligne("Salaire net versé", "Inchangé", "Inchangé"),
  ].join("\n              ");
  return {
    description: `${p.titreCourt}. Décret publié, appliqué aux revenus de 2027. Exemple : ${exemple.libelle.toLowerCase()}, ${eurosCentimes(exemple.r.actuel.montantEstime)} par mois aujourd'hui, ${eurosCentimes(exemple.r.projet.montantEstime)} ensuite. Simulez votre cas.`,
    simulateur: SIMULATEUR_PRIME_ACTIVITE(p),
    changements: `
      <section class="bg-white rounded-lg shadow p-6">
        <h2 class="text-2xl font-bold text-gray-900 mb-2">Ce qui change</h2>
        <p class="text-gray-700 mb-4">Aujourd'hui, ce que votre employeur verse pour votre complémentaire santé et votre prévoyance collectives est exclu des revenus retenus par la CAF. Avec le décret, ces sommes s'ajoutent à votre salaire dans le calcul, comme un revenu professionnel. Le barème de la prime (montants au ${dateFr(socialBaremes.primeActivite.dateEffet)}) ne change pas.</p>
        ${tableau(["Règle", "Actuelle", "Avec le décret"], lignesRegles)}
        <p class="text-gray-700 mt-4">Chaque euro payé par l'employeur augmente les ressources retenues d'un euro, mais n'est repris qu'à ${pourcent(taux)} dans le calcul de la prime : la prime baisse donc d'environ ${centimes(perteParEuro)} par euro. La perte est plus faible si votre salaire se situe dans la zone où la bonification individuelle augmente avec le revenu.</p>
      </section>`,
    exemples: `
      <section class="bg-white rounded-lg shadow p-6">
        <h2 class="text-2xl font-bold text-gray-900 mb-2">Exemples à salaire identique</h2>
        <p class="text-gray-700 mb-4">Prime d'activité par mois, locataire sans aide au logement, sans autre ressource, barème actuel. Les montants de part employeur sont des exemples : la vôtre figure sur votre bulletin de paie.</p>
        ${tableau(["Foyer", "Règles actuelles", "Avec le décret", "Écart par mois", "Sur un an"], lignesCas)}
      </section>`,
    faq: [
      [
        "Ce changement s'applique-t-il déjà ?",
        enDiscussion
          ? `Non. Le texte est au stade « ${LIBELLES_STADE[p.stade].toLowerCase()} » (dernière vérification : ${dateFr(p.maj)}). Pour calculer votre prime actuelle, utilisez le <a class="text-blue-700 underline" href="${p.calculateur}">${echapper(p.libelleCalculateur.toLowerCase())}</a>.`
          : `Pas encore. Le décret est publié au Journal officiel mais vise les revenus perçus à partir du ${dateFr(p.dateEffetPrevue)} (dernière vérification : ${dateFr(p.maj)}). D'ici là, notre <a class="text-blue-700 underline" href="${p.calculateur}">${echapper(p.libelleCalculateur.toLowerCase())}</a> applique les règles actuelles.`,
      ],
      [
        "Mon salaire va-t-il baisser ?",
        "Non. Votre salaire net versé et votre mutuelle ne changent pas. Seule la prime d'activité est recalculée, parce que la CAF compte désormais la part de l'employeur dans vos revenus.",
      ],
      [
        "De combien ma prime va-t-elle baisser ?",
        `De l'ordre de ${centimes(perteParEuro)} par euro payé par votre employeur chaque mois : ${exemple.libelle.toLowerCase()} toucherait ${eurosCentimes(exemple.r.projet.montantEstime)} au lieu de ${eurosCentimes(exemple.r.actuel.montantEstime)}, soit ${signe(exemple.r.ecart * 12)} sur un an.`,
      ],
      [
        "Où trouver la part payée par mon employeur ?",
        "Sur votre bulletin de paie, dans les lignes « complémentaire santé », « mutuelle » ou « prévoyance », colonne « part employeur » ou « part patronale ».",
      ],
      [
        "Le RSA est-il aussi concerné ?",
        `Oui, le même décret vise le RSA. Le RSA déduit les revenus d'activité en totalité : l'effet par euro y est plus fort que pour la prime d'activité. Faites le point avec le <a class="text-blue-700 underline" href="/pages/rsa">simulateur de RSA</a>.`,
      ],
    ],
  };
}

/** Cas types d'un projet de PTZ dans l'ancien (âges à la date de l'offre de prêt) */
export const CAS_TYPES_PTZ_ANCIEN: { libelle: string; situation: SituationPTZAncien }[] = [
  { libelle: "Couple de 29 et 31 ans, zone A, revenu fiscal 52 000 €", situation: { zone: "A", ages: [29, 31], nombrePersonnes: 2, revenuFiscalReference: 52000 } },
  { libelle: "Personne seule de 30 ans, zone B1, revenu fiscal 30 000 €", situation: { zone: "B1", ages: [30], nombrePersonnes: 1, revenuFiscalReference: 30000 } },
  { libelle: "Couple de 33 et 36 ans, zone A, revenu fiscal 52 000 €", situation: { zone: "A", ages: [33, 36], nombrePersonnes: 2, revenuFiscalReference: 52000 } },
  { libelle: "Personne seule de 28 ans, zone B2, revenu fiscal 26 000 €", situation: { zone: "B2", ages: [28], nombrePersonnes: 1, revenuFiscalReference: 26000 } },
  { libelle: "Couple de 30 ans, 1 enfant, zone A, revenu fiscal 95 000 €", situation: { zone: "A", ages: [30, 30], nombrePersonnes: 3, revenuFiscalReference: 95000 } },
];

const ZONES_PTZ = ["A", "B1", "B2", "C"] as const;
const LIBELLES_ZONE: Record<(typeof ZONES_PTZ)[number], string> = {
  A: "Zone A ou A bis (Paris et les marchés les plus tendus)",
  B1: "Zone B1 (grandes agglomérations)",
  B2: "Zone B2 (villes moyennes)",
  C: "Zone C (reste du territoire)",
};
const listeZones = (zones: readonly string[]) => zones.join(" et ");

const SIMULATEUR_PTZ_ANCIEN = (p: Projet) => `
      <section class="bg-white rounded-lg shadow p-6" aria-labelledby="simulateur-projet">
        <h2 id="simulateur-projet" class="text-2xl font-bold text-gray-900 mb-2">Simulez : règles actuelles ou loi de finances 2027</h2>
        <p class="text-gray-700 mb-4">Achat d'un logement ancien avec travaux, pour en faire votre résidence principale. Le simulateur vérifie la zone et le plafond de ressources ; les conditions de travaux, de performance énergétique et de première accession restent à remplir dans les deux cas.</p>
        <form id="form-projet" data-projet="${p.id}" class="grid gap-4 sm:grid-cols-2" novalidate>
          <label class="block text-sm font-medium text-gray-700 sm:col-span-2">Zone de la commune du logement
            <select name="zone" class="calculator-input mt-1">
              ${ZONES_PTZ.map((z) => `<option value="${z}"${z === "A" ? " selected" : ""}>${LIBELLES_ZONE[z]}</option>`).join("\n              ")}
            </select>
          </label>
          <label class="block text-sm font-medium text-gray-700">Votre âge à la date de l'offre de prêt
            <input name="age1" type="number" min="18" max="99" step="1" value="30" inputmode="numeric" class="calculator-input mt-1" required />
          </label>
          <label class="flex items-center gap-2 text-sm font-medium text-gray-700 sm:mt-6">
            <input name="coEmprunteur" type="checkbox" class="h-4 w-4" /> J'achète avec un co-emprunteur
          </label>
          <label class="block text-sm font-medium text-gray-700" data-coemprunteur>Âge du co-emprunteur à la date de l'offre
            <input name="age2" type="number" min="18" max="99" step="1" value="30" inputmode="numeric" class="calculator-input mt-1" />
          </label>
          <label class="block text-sm font-medium text-gray-700">Nombre de personnes qui vivront dans le logement
            <input name="personnes" type="number" min="1" max="8" step="1" value="2" inputmode="numeric" class="calculator-input mt-1" />
          </label>
          <label class="block text-sm font-medium text-gray-700">Revenu fiscal de référence du foyer (€)
            <input name="rfr" type="number" min="0" step="500" value="45000" inputmode="numeric" class="calculator-input mt-1" />
          </label>
        </form>
        <div id="resultat-projet" class="mt-6 grid gap-4 sm:grid-cols-3" aria-live="polite">
          <div class="rounded-lg border border-gray-200 p-4"><p class="text-sm text-gray-600">Règles actuelles</p><p class="mt-1 text-xl font-bold text-gray-900" data-sortie="actuel">—</p></div>
          <div class="rounded-lg border border-yellow-300 bg-yellow-50 p-4"><p class="text-sm text-yellow-900">Loi de finances 2027 (non en vigueur)</p><p class="mt-1 text-xl font-bold text-gray-900" data-sortie="projet">—</p></div>
          <div class="rounded-lg border border-gray-200 p-4"><p class="text-sm text-gray-600">Ce que change le projet</p><p class="mt-1 text-xl font-bold text-gray-900" data-sortie="ecart">—</p></div>
        </div>
        <p class="mt-3 text-xs text-gray-600" data-sortie="parts"></p>
      </section>`;

function vuePTZAncien(p: Projet, enDiscussion: boolean): VueProjet {
  if (p.parametres.simulateur !== "ptz-ancien") throw new Error(`${p.id} : simulateur ptz-ancien attendu`);
  const { actuel, projet } = p.parametres;
  const age = projet.regles.ageSansConditionDeZone;
  const lesCas = CAS_TYPES_PTZ_ANCIEN.map((c) => ({ ...c, r: comparerPTZAncien(p, c.situation) }));
  const exemple = lesCas[0];
  const plafond2A = verifierEligibilitePTZ({ zone: "A", nombrePersonnes: 2, revenuFiscalReference: 0 }).plafondApplicable;
  const lignesCas = lesCas
    .map(
      (c) =>
        `<tr><th scope="row" class="${TH} text-left font-medium text-gray-900">${c.libelle}</th><td class="${TD} whitespace-normal">${verdictPTZ(c.r.actuel)}</td><td class="${TD} whitespace-normal font-semibold">${verdictPTZ(c.r.projet)}</td></tr>`,
    )
    .join("\n              ");
  const ligne = (libelle: string, a: string, b: string) =>
    `<tr><th scope="row" class="${TH} text-left font-medium text-gray-900">${libelle}</th><td class="${TD} whitespace-normal">${a}</td><td class="${TD} whitespace-normal font-semibold">${b}</td></tr>`;
  const lignesRegles = [
    ligne("Zones ouvertes à l'achat ancien avec travaux", `${listeZones(actuel.regles.zonesAncienTravaux)} seulement`, `${listeZones(projet.regles.zonesAncienTravaux)}, et toutes les zones si chaque emprunteur a moins de ${age} ans`),
    ligne("Âge des emprunteurs", "Sans condition d'âge", `Moins de ${age} ans pour chacun, à la date d'émission de l'offre de prêt (pour l'accès hors ${listeZones(projet.regles.zonesAncienTravaux)})`),
    ligne("Travaux", "Au moins 25 % du coût total de l'opération", "Inchangé"),
    ligne("Plafonds de ressources, montant du prêt", `Barème actuel (ex. ${euros(plafond2A)} pour 2 personnes en zone A)`, "Inchangés"),
  ].join("\n              ");
  return {
    description: `${p.titreCourt} : ${LIBELLES_STADE[p.stade].toLowerCase()}, pas encore en vigueur. Aujourd'hui, le PTZ ancien est réservé aux zones ${listeZones(actuel.regles.zonesAncienTravaux)}. Vérifiez votre cas.`,
    simulateur: SIMULATEUR_PTZ_ANCIEN(p),
    changements: `
      <section class="bg-white rounded-lg shadow p-6">
        <h2 class="text-2xl font-bold text-gray-900 mb-2">Ce qui change</h2>
        <p class="text-gray-700 mb-4">Aujourd'hui, le prêt à taux zéro finance l'achat d'un logement ancien à rénover uniquement dans les communes des zones ${listeZones(actuel.regles.zonesAncienTravaux)}. La loi de finances pour 2027 lève cette condition de zone lorsque chacun des emprunteurs a moins de ${age} ans à la date d'émission de l'offre de prêt : un jeune couple pourrait alors obtenir un PTZ pour un appartement ancien à rénover en zone A ou B1. Les autres règles ne changent pas.</p>
        ${tableau(["Règle", "Actuelle", "Loi de finances 2027"], lignesRegles)}
        <p class="text-gray-700 mt-4">Dans les deux cas, le logement doit devenir votre résidence principale, vous ne devez pas avoir été propriétaire de votre résidence principale au cours des deux dernières années, et après travaux le logement doit atteindre au moins la classe D du DPE.</p>
      </section>`,
    exemples: `
      <section class="bg-white rounded-lg shadow p-6">
        <h2 class="text-2xl font-bold text-gray-900 mb-2">Exemples</h2>
        <p class="text-gray-700 mb-4">Achat d'un logement ancien avec au moins 25 % de travaux, premier achat de la résidence principale. Plafonds de ressources du barème actuel.</p>
        ${tableau(["Situation", "Règles actuelles", "Loi de finances 2027"], lignesCas)}
      </section>`,
    faq: [
      [
        "Puis-je déjà obtenir un PTZ dans l'ancien en zone A ou B1 ?",
        enDiscussion
          ? `Non. Le texte est au stade « ${LIBELLES_STADE[p.stade].toLowerCase()} » (dernière vérification : ${dateFr(p.maj)}) et ne viserait que les offres de prêt émises à partir du ${dateFr(p.dateEffetPrevue)}. D'ici là, seules les zones ${listeZones(actuel.regles.zonesAncienTravaux)} sont ouvertes à l'achat ancien avec travaux. Pour vérifier vos ressources, utilisez le <a class="text-blue-700 underline" href="${p.calculateur}">${echapper(minusculeInitiale(p.libelleCalculateur))}</a>.`
          : `${LIBELLES_STADE[p.stade]} (dernière vérification : ${dateFr(p.maj)}).`,
      ],
      [
        "Que se passe-t-il si l'un de nous a 35 ans ?",
        `La condition d'âge vaut pour chacun des emprunteurs. Si l'un d'eux a ${age} ans ou plus à la date d'émission de l'offre de prêt, la règle actuelle s'applique : PTZ ancien seulement en zone ${listeZones(actuel.regles.zonesAncienTravaux)}. C'est la date de l'offre de prêt qui compte, pas celle du compromis de vente.`,
      ],
      [
        "Les plafonds de revenus changent-ils ?",
        `Non. Les plafonds de ressources et le mode de calcul du montant ne sont pas modifiés par cette mesure. Exemple : ${minusculeInitiale(exemple.libelle)}. Résultat aujourd'hui : « ${verdictPTZ(exemple.r.actuel)} » ; avec la loi de finances 2027 : « ${verdictPTZ(exemple.r.projet)} ».`,
      ],
      [
        "Et en outre-mer ?",
        "La même loi de finances prévoit une règle à part pour l'outre-mer (article 7 ter du texte adopté) : en Guadeloupe, en Guyane, en Martinique, à La Réunion et à Mayotte, la condition de zone ne s'appliquerait plus du tout, quel que soit l'âge des emprunteurs, pour les offres de prêt émises à partir du 1er janvier 2027. La condition de performance énergétique après travaux ne s'y appliquerait pas non plus, tant que des règles adaptées au climat local ne sont pas fixées. Ce simulateur ne traite pas ce cas.",
      ],
      [
        "Quels travaux faut-il faire ?",
        "Des travaux d'au moins 25 % du coût total de l'opération (achat et travaux compris), comme aujourd'hui. Exemple : pour un logement acheté 150 000 €, au moins 50 000 € de travaux (50 000 € sur un total de 200 000 €). Après travaux, le logement doit atteindre au moins la classe D du DPE.",
      ],
      [
        "Quand saura-t-on si c'est définitif ?",
        "Quand la loi de finances sera promulguée et publiée au Journal officiel, après la décision du Conseil constitutionnel. Nous suivons le texte et mettons cette page à jour à chaque étape.",
      ],
    ],
  };
}

export function pageProjet(p: Projet, aujourdhui: string): string {
  const url = urlPage(p.slug);
  const ariane = filAriane([
    { nom: "Accueil", url: SITE },
    { nom: "Changements à venir", url: urlPage(SLUG_INDEX_PROJETS) },
    { nom: p.titreCourt, url },
  ]);
  const enDiscussion = encadreActif(p) && p.stade !== "publie";
  const vue =
    p.parametres.simulateur === "ir" ? vueIR(p, enDiscussion) : p.parametres.simulateur === "ptz-ancien" ? vuePTZAncien(p, enDiscussion) : vuePrimeActivite(p, enDiscussion);
  const { description, faq } = vue;

  const calendrier = p.calendrier
    .map((e) => `<li><span class="font-medium text-gray-900">${dateFr(e.date)}</span> : ${echapper(e.libelle)}</li>`)
    .join("\n          ");
  const sources = p.sources
    .map(
      (s) =>
        `<li><a class="text-blue-700 underline hover:text-blue-900" href="${s.url}" rel="noopener" target="_blank">${echapper(s.libelle)}</a> <span class="text-gray-500">(${s.type === "officiel" ? "source officielle" : "presse"}, ${dateFr(s.date)})</span></li>`,
    )
    .join("\n          ");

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
${vue.simulateur}
${vue.changements}
${vue.exemples}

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
        <p class="mt-3 text-sm text-gray-600">Dernière vérification de cette page : ${dateFr(p.maj)}. <a class="text-blue-700 underline" href="${href(SLUG_INDEX_PROJETS)}">Tous les changements à venir</a> · <a class="text-blue-700 underline" href="${p.calculateur}">${echapper(p.libelleCalculateur)}</a></p>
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
            <p class="text-xs text-gray-500">${echapper(p.theme)} · application prévue : ${echapper(p.application)} · dernière vérification : ${dateFr(p.maj)}</p>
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
      <p class="text-gray-700">Toutes les nouvelles règles par date d'effet et le fil des textes publiés : <a class="font-semibold text-blue-700 underline" href="/pages/ce-qui-change-en-2027">Ce qui change en 2027 →</a></p>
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
