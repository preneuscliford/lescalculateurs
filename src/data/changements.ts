/**
 * Registre « Ce qui change » : les nouvelles règles regroupées par date d'effet, et le fil daté
 * des étapes (publication au Journal officiel, vote, entrée en vigueur).
 *
 * Pages générées par scripts/generate-pages-questions.cjs (src/utils/questions/pagesChangements.ts) :
 * - /pages/ce-qui-change-en-<ANNEE_SUIVI> : prochaines échéances et fil des changements ;
 * - /pages/ce-qui-change-au-<1er-janvier-2027> : une page par date d'effet.
 *
 * Règles :
 * - chaque changement cite au moins une source officielle ; la presse ne sert qu'à repérer un sujet ;
 * - statut « officiel » seulement si le texte est publié (Journal officiel, arrêté, décret) ;
 * - les textes sont écrits avec nos mots : jamais de reprise d'article de presse ;
 * - `maj` = date de la dernière vérification sur les sources officielles (AAAA-MM-JJ).
 */
import type { SourceProjet } from "./projets";

/** Année du hub « Ce qui change en … » (/pages/ce-qui-change-en-2027) */
export const ANNEE_SUIVI = 2027;

export type StatutChangement = "officiel" | "en_discussion" | "en_attente";

export const LIBELLES_STATUT: Record<StatutChangement, string> = {
  officiel: "Texte officiel publié",
  en_discussion: "En discussion au Parlement",
  en_attente: "En attente d'un texte officiel",
};

export interface LienInterne {
  libelle: string;
  /** Chemin d'une page du site (ex. « /pages/impot ») */
  url: string;
}

export interface Changement {
  id: string;
  /** Date d'effet (AAAA-MM-JJ) : la page d'échéance qui le regroupe */
  dateEffet: string;
  theme: string;
  /** Mot-clé court repris dans le titre de la page d'échéance (ex. « SMIC », « DPE ») */
  motCle: string;
  /** Ordre dans le titre de la page d'échéance (les plus recherchés d'abord) */
  ordreTitre: number;
  titre: string;
  /** Explication en texte brut (échappée à l'affichage) */
  texte: string;
  statut: StatutChangement;
  liens: LienInterne[];
  sources: SourceProjet[];
  maj: string;
}

export interface EntreeFil {
  /** Date de l'étape (AAAA-MM-JJ) */
  date: string;
  texte: string;
  lien?: LienInterne;
  source: SourceProjet;
}

const LEGIFRANCE_DECRET_MUTUELLE = "https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000055194799";
const SP_PLAFOND = "https://www.service-public.gouv.fr/particuliers/actualites/A15386";
const SP_DPE = "https://www.service-public.gouv.fr/particuliers/actualites/A18446";
const SP_SMIC = "https://www.service-public.gouv.fr/particuliers/vosdroits/F2300";
const AN_PLF = "https://www.assemblee-nationale.fr/dyn/17/dossiers/PLF_2027";
const AN_MOTIONS =
  "https://www.assemblee-nationale.fr/dyn/actualites-accueil-hub/depot-de-deux-motions-de-censure-suite-a-l-engagement-de-la-responsabilite-du-gouvernement-49-al.3-sur-le-projet-de-loi-de-finances-pour-2027-en";
const AN_ADOPTION =
  "https://www.assemblee-nationale.fr/dyn/actualites-accueil-hub/adoption-du-plf-2027-apres-le-rejet-de-deux-motions-de-censure-deposees-suite-a-l-engagement-de-la-responsabilite-du-gouvernement-49-al.3-en-lec";

export const CHANGEMENTS: Changement[] = [
  {
    id: "plafond-securite-sociale-2027",
    dateEffet: "2027-01-01",
    theme: "Salaires et cotisations",
    motCle: "plafond de la Sécu",
    ordreTitre: 5,
    titre: "Plafond de la Sécurité sociale : 4 075 € par mois",
    texte:
      "Le plafond de la Sécurité sociale passe à 48 900 € par an, soit 4 075 € par mois et 224 € par jour, contre 48 060 € en 2026 (+ 1,74 %). Il sert de référence pour plusieurs cotisations sociales et pour certains plafonds d'exonération. Il est fixé par l'arrêté du 18 novembre 2026, publié au Journal officiel du 28 novembre 2026.",
    statut: "officiel",
    liens: [{ libelle: "Calculer un salaire net", url: "/pages/salaire-brut-net-calcul-2026" }],
    sources: [
      {
        libelle: "Arrêté du 18 novembre 2026 portant fixation du plafond de la sécurité sociale pour l'année 2027 (Légifrance)",
        url: "https://www.legifrance.gouv.fr/eli/arrete/2026/11/18/CPPS2630731A/jo/texte",
        type: "officiel",
        date: "2026-11-28",
      },
      { libelle: "Service-public.gouv.fr, Sécurité sociale : quel sera le plafond annuel en 2027 ?", url: SP_PLAFOND, type: "officiel", date: "2026-12-02" },
    ],
    maj: "2026-12-17",
  },
  {
    id: "dpe-facteur-electricite-2027",
    dateEffet: "2027-01-01",
    theme: "Logement",
    motCle: "DPE",
    ordreTitre: 4,
    titre: "DPE : l'électricité moins pénalisée (facteur 1,7 au lieu de 1,9)",
    texte:
      "Pour les DPE et audits énergétiques établis à partir du 1er janvier 2027, le facteur de conversion de l'électricité passe de 1,9 à 1,7. Un logement chauffé à l'électricité peut gagner une classe, voire deux dans de rares cas (petits logements), et aucune étiquette ne se dégrade. Les DPE déjà réalisés restent valables 10 ans ; s'il améliore la classe, le nouveau calcul peut être obtenu gratuitement, sans nouvelle visite, sur l'Observatoire DPE-Audit de l'Ademe. Les logements classés G sont interdits à la location depuis le 1er janvier 2025, les F le seront au 1er janvier 2028.",
    statut: "officiel",
    liens: [{ libelle: "DPE et location : ce qui est interdit", url: "/pages/dpe-location" }],
    sources: [
      {
        libelle: "Arrêté du 19 août 2026 modifiant le facteur de conversion de l'énergie finale en énergie primaire de l'électricité (Légifrance)",
        url: "https://www.legifrance.gouv.fr/eli/arrete/2026/8/19/VLOL2617030A/jo/texte",
        type: "officiel",
        date: "2026-08-19",
      },
      { libelle: "Service-public.gouv.fr, recalcul du DPE : votre logement est-il concerné ?", url: SP_DPE, type: "officiel", date: "2026-09-01" },
    ],
    maj: "2026-12-17",
  },
  {
    id: "prime-activite-mutuelle-employeur-2027",
    dateEffet: "2027-01-01",
    theme: "Aides sociales",
    motCle: "prime d'activité",
    ordreTitre: 3,
    titre: "Prime d'activité et RSA : la part employeur de la mutuelle comptée dans les revenus",
    texte:
      "Pour les revenus perçus à partir du 1er janvier 2027, ce que l'employeur paie pour la complémentaire santé et la prévoyance collectives du salarié est ajouté aux revenus professionnels retenus pour la prime d'activité et le RSA (décret n° 2026-1129 du 2 décembre 2026). Le salaire versé ne change pas, mais la prime d'activité baisse d'environ 40 centimes par euro payé par l'employeur.",
    statut: "officiel",
    liens: [
      { libelle: "Simuler l'effet sur votre prime d'activité", url: "/pages/projets/prime-activite-mutuelle-employeur-2027" },
      { libelle: "Simulateur de prime d'activité", url: "/pages/prime-activite" },
      { libelle: "Simulateur de RSA", url: "/pages/rsa" },
    ],
    sources: [
      {
        libelle: "Décret n° 2026-1129 du 2 décembre 2026 (Légifrance)",
        url: LEGIFRANCE_DECRET_MUTUELLE,
        type: "officiel",
        date: "2026-12-05",
      },
    ],
    maj: "2026-12-17",
  },
  {
    id: "bareme-impot-2027",
    dateEffet: "2027-01-01",
    theme: "Impôt sur le revenu",
    motCle: "impôt",
    ordreTitre: 2,
    titre: "Barème de l'impôt sur le revenu : relèvement des tranches voté, en attente de publication",
    texte:
      "Le projet de loi de finances pour 2027 relève les tranches du barème de l'impôt sur le revenu pour tenir compte de l'inflation (+ 2,1 % dans le texte transmis au Sénat). Le 18 décembre 2026, les deux motions de censure ont été rejetées : le budget est considéré comme adopté en lecture définitive par l'Assemblée nationale. Il n'est pas encore publié au Journal officiel, et les montants ne seront certains qu'à cette publication.",
    statut: "en_attente",
    liens: [
      { libelle: "Simuler le barème 2027", url: "/pages/projets/bareme-impot-2027" },
      { libelle: "Simulateur d'impôt sur le revenu", url: "/pages/impot" },
    ],
    sources: [
      { libelle: "Assemblée nationale, adoption du projet de loi de finances pour 2027 en lecture définitive", url: AN_ADOPTION, type: "officiel", date: "2026-12-18" },
      { libelle: "Assemblée nationale, dossier législatif du projet de loi de finances pour 2027", url: AN_PLF, type: "officiel", date: "2026-12-20" },
      { libelle: "Assemblée nationale, motions de censure sur le projet de loi de finances pour 2027 en lecture définitive", url: AN_MOTIONS, type: "officiel", date: "2026-12-16" },
    ],
    maj: "2026-12-20",
  },
  {
    id: "smic-janvier-2027",
    dateEffet: "2027-01-01",
    theme: "Salaires et cotisations",
    motCle: "SMIC",
    ordreTitre: 1,
    titre: "SMIC : 12,51 € brut de l'heure depuis le 1er décembre 2026",
    texte:
      "Le SMIC a été revalorisé par anticipation le 1er décembre 2026 : 12,51 € brut de l'heure, soit 1 897,35 € brut par mois pour 35 heures (décret n° 2026-1082 du 25 novembre 2026). À la date de vérification, aucun texte officiel ne fixe de nouveau montant au 1er janvier 2027. Cette page sera mise à jour dès la publication d'un décret.",
    statut: "en_attente",
    liens: [{ libelle: "Calculer un salaire net", url: "/pages/salaire-brut-net-calcul-2026" }],
    sources: [{ libelle: "Service-public.gouv.fr, Smic (fiche F2300)", url: SP_SMIC, type: "officiel", date: "2026-12-11" }],
    maj: "2026-12-17",
  },
];

/** Fil des changements, du plus récent au plus ancien */
export const FIL: EntreeFil[] = [
  {
    date: "2026-12-18",
    texte: "Budget 2027 : les deux motions de censure sont rejetées, la loi de finances est considérée comme adoptée en lecture définitive. Elle doit encore être publiée au Journal officiel avant de s'appliquer.",
    lien: { libelle: "Barème de l'impôt 2027", url: "/pages/projets/bareme-impot-2027" },
    source: { libelle: "Assemblée nationale", url: AN_ADOPTION, type: "officiel", date: "2026-12-18" },
  },
  {
    date: "2026-12-16",
    texte: "Budget 2027 : le gouvernement engage sa responsabilité (49.3) en lecture définitive à l'Assemblée nationale. Les motions de censure sont examinées le 18 décembre à 16 h.",
    lien: { libelle: "Barème de l'impôt 2027", url: "/pages/projets/bareme-impot-2027" },
    source: { libelle: "Assemblée nationale", url: AN_MOTIONS, type: "officiel", date: "2026-12-16" },
  },
  {
    date: "2026-12-05",
    texte: "Décret n° 2026-1129 publié au Journal officiel : la part employeur de la mutuelle et de la prévoyance comptera dans les revenus pour la prime d'activité et le RSA, à partir des revenus de janvier 2027.",
    lien: { libelle: "Simuler l'effet sur la prime d'activité", url: "/pages/projets/prime-activite-mutuelle-employeur-2027" },
    source: { libelle: "Légifrance", url: LEGIFRANCE_DECRET_MUTUELLE, type: "officiel", date: "2026-12-05" },
  },
  {
    date: "2026-12-01",
    texte: "Le SMIC passe à 12,51 € brut de l'heure (1 897,35 € brut par mois pour 35 heures).",
    lien: { libelle: "Calculer un salaire net", url: "/pages/salaire-brut-net-calcul-2026" },
    source: { libelle: "Service-public.gouv.fr", url: SP_SMIC, type: "officiel", date: "2026-12-11" },
  },
  {
    date: "2026-11-28",
    texte: "Plafond de la Sécurité sociale 2027 publié au Journal officiel : 48 900 € par an, 4 075 € par mois.",
    source: { libelle: "Service-public.gouv.fr", url: SP_PLAFOND, type: "officiel", date: "2026-12-02" },
  },
  {
    date: "2026-09-01",
    texte: "DPE : l'arrêté du 19 août 2026 abaisse le facteur de conversion de l'électricité de 1,9 à 1,7 au 1er janvier 2027.",
    lien: { libelle: "DPE et location", url: "/pages/dpe-location" },
    source: { libelle: "Service-public.gouv.fr", url: SP_DPE, type: "officiel", date: "2026-09-01" },
  },
];
