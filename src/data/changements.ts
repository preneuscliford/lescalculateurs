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
const AN_TEXTE_493 = "https://www.assemblee-nationale.fr/dyn/17/textes/l17b3609-n0_rapport-fond.pdf";
const SENAT_RAPPORT_NL = "https://www.senat.fr/rap/r26-284/r26-2841.pdf";
const SENAT_SYNTHESE_NL = "https://www.senat.fr/rap/r26-284/r26-284-syn.pdf";
const SP_AAH_ASS = "https://www.service-public.gouv.fr/particuliers/actualites/A19095";
const FT_AAH_ASS =
  "https://www.francetravail.fr/candidat/mes-droits-aux-aides-et-allocati/aides-financieres-et-autres-allo/autres-allocations/lallocation-de-solidarite-specif/fin-du-cumul-de-l-ass-avec-l-aah.html";
const AN_MOTIONS =
  "https://www.assemblee-nationale.fr/dyn/actualites-accueil-hub/depot-de-deux-motions-de-censure-suite-a-l-engagement-de-la-responsabilite-du-gouvernement-49-al.3-sur-le-projet-de-loi-de-finances-pour-2027-en";
const CC_SAISINE_PLF = "https://www.conseil-constitutionnel.fr/sites/default/files/2026-12/2026919dc_saisinesen_1.pdf";
const AN_PLFSS = "https://www.assemblee-nationale.fr/dyn/17/dossiers/PLFSS_2027";
const AN_PLFSS_TEXTE_DEF = "https://www.assemblee-nationale.fr/dyn/static/17/pdf/txtsgvt/plfss2027-lecturedef-txtgvt.pdf";
const SOURCE_AN_PLFSS = {
  libelle: "Assemblée nationale, dossier législatif du projet de loi de financement de la sécurité sociale pour 2027",
  url: AN_PLFSS,
  type: "officiel" as const,
  date: "2026-12-22",
};
const AN_LFSS_TA412 = "https://www.assemblee-nationale.fr/dyn/docs/PRJLANR5L17TAP0412.pdf";
const SP_APL_IMPAYES = "https://www.service-public.gouv.fr/particuliers/actualites/A18832";
const LEGIFRANCE_DECRET_APL_IMPAYES = "https://www.legifrance.gouv.fr/eli/decret/2026/2/12/VLOL2506729D/jo/texte";
const SP_CUMUL_EMPLOI_RETRAITE = "https://www.service-public.gouv.fr/particuliers/actualites/A18914";
const ASSURANCE_RETRAITE_CUMUL =
  "https://www.lassuranceretraite.fr/portail-info/hors-menu/actualites-nationales/actif/2026/cumuler-emploi-et-retraite.html";
const CC_DECISION_LF = "https://www.conseil-constitutionnel.fr/decision/2026/2026919DC.htm";
const SOURCE_CC_DECISION_LF = {
  libelle: "Conseil constitutionnel, décision n° 2026-919 DC du 30 décembre 2026 sur la loi de finances pour 2027",
  url: CC_DECISION_LF,
  type: "officiel" as const,
  date: "2026-12-30",
};
const AN_ADOPTION =
  "https://www.assemblee-nationale.fr/dyn/actualites-accueil-hub/adoption-du-plf-2027-apres-le-rejet-de-deux-motions-de-censure-deposees-suite-a-l-engagement-de-la-responsabilite-du-gouvernement-49-al.3-en-lec";

const SENAT_LF_PUBLIEE = "https://www.senat.fr/dossier-legislatif/pjlf2027.html";
const SOURCE_LF_PUBLIEE = {
  libelle: "Sénat, dossier législatif : loi n° 2026-1330 du 30 décembre 2026 de finances pour 2027, parue au Journal officiel n° 305 du 31 décembre 2026",
  url: SENAT_LF_PUBLIEE,
  type: "officiel" as const,
  date: "2027-01-01",
};
const SENAT_LFSS_PUBLIEE = "https://www.senat.fr/dossier-legislatif/plfss2027.html";
const SOURCE_LFSS_PUBLIEE = {
  libelle:
    "Sénat, dossier législatif : loi n° 2026-1331 du 30 décembre 2026 de financement de la sécurité sociale pour 2027, parue au Journal officiel n° 305 du 31 décembre 2026 (décision n° 2026-918 DC, partiellement conforme)",
  url: SENAT_LFSS_PUBLIEE,
  type: "officiel" as const,
  date: "2027-01-01",
};
const ECO_CE_QUI_CHANGE = "https://www.economie.gouv.fr/particuliers/impots-et-fiscalite/particuliers-ce-qui-change-au-1er-janvier-2027";
const SOURCE_ECO_CE_QUI_CHANGE = {
  libelle: "Economie.gouv.fr, particuliers : ce qui change au 1er janvier 2027",
  url: ECO_CE_QUI_CHANGE,
  type: "officiel" as const,
  date: "2026-12-30",
};
const SP_SMIC_DECEMBRE = "https://www.service-public.gouv.fr/particuliers/actualites/A17008";
const LEGIFRANCE_DECRET_SMIC = "https://www.legifrance.gouv.fr/eli/decret/2026/11/25/TRSX2630843D/jo/texte";
const LEGIFRANCE_DECRET_SMIC_MAYOTTE = "https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000055279332";
const ASSURANCE_RETRAITE_2027 =
  "https://www.lassuranceretraite.fr/portail-info/hors-menu/actualites-nationales/retraite/2026/votre-retraite-en-2027-revaloris.html";

export const CHANGEMENTS: Changement[] = [
  {
    id: "plafond-securite-sociale-2027",
    dateEffet: "2027-01-01",
    theme: "Salaires et cotisations",
    motCle: "plafond de la Sécu",
    ordreTitre: 12,
    titre: "Plafond de la Sécurité sociale : 4 075 € par mois",
    texte:
      "Depuis le 1er janvier 2027, le plafond de la Sécurité sociale est de 48 900 € par an, soit 4 075 € par mois et 224 € par jour, contre 48 060 € en 2026 (+ 1,74 %). Il sert de référence pour plusieurs cotisations sociales et pour certains plafonds d'exonération. Il est fixé par l'arrêté du 18 novembre 2026, publié au Journal officiel du 28 novembre 2026.",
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
    ordreTitre: 11,
    titre: "DPE : l'électricité moins pénalisée (facteur 1,7 au lieu de 1,9)",
    texte:
      "Pour les DPE et audits énergétiques établis depuis le 1er janvier 2027, le facteur de conversion de l'électricité est de 1,7 (1,9 auparavant). Un logement chauffé à l'électricité peut gagner une classe, voire deux dans de rares cas (petits logements), et aucune étiquette ne se dégrade. Les DPE déjà réalisés restent valables 10 ans ; s'il améliore la classe, le nouveau calcul peut être obtenu gratuitement, sans nouvelle visite, sur l'Observatoire DPE-Audit de l'Ademe. Les logements classés G sont interdits à la location depuis le 1er janvier 2025, les F le seront au 1er janvier 2028.",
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
    ordreTitre: 4,
    titre: "Prime d'activité et RSA : la part employeur de la mutuelle comptée dans les revenus",
    texte:
      "Depuis le 1er janvier 2027, ce que l'employeur paie pour la complémentaire santé et la prévoyance collectives du salarié est ajouté aux revenus professionnels retenus pour la prime d'activité et le RSA, pour les revenus perçus à partir de cette date (décret n° 2026-1129 du 2 décembre 2026). Le salaire versé ne change pas, mais la prime d'activité baisse d'environ 40 centimes par euro payé par l'employeur.",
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
    titre: "Barème de l'impôt sur le revenu : tranches relevées de 2,2 %",
    texte:
      "La loi de finances pour 2027 (loi n° 2026-1330 du 30 décembre 2026, publiée au Journal officiel du 31 décembre 2026) relève de 2,2 % les tranches du barème de l'impôt sur le revenu pour tenir compte de l'inflation. Pour l'impôt payé en 2027 sur les revenus de 2026, la tranche à 0 % va jusqu'à 11 855 € par part, la tranche à 11 % jusqu'à 30 230 €, celle à 30 % jusqu'à 86 438 €, celle à 41 % jusqu'à 185 919 €, et la tranche à 45 % commence au-delà. Le plafond de l'avantage par demi-part passe de 1 807 € à 1 847 €. Les taux ne changent pas. Le Conseil constitutionnel n'a pas censuré ce relèvement (décision du 30 décembre 2026). Ces montants serviront à la déclaration du printemps 2027 : notre simulateur applique encore le barème de l'an dernier, la simulation ci-dessous donne le calcul avec le nouveau barème.",
    statut: "officiel",
    liens: [
      { libelle: "Simuler le barème 2027", url: "/pages/projets/bareme-impot-2027" },
      { libelle: "Simulateur d'impôt sur le revenu", url: "/pages/impot" },
    ],
    sources: [
      SOURCE_LF_PUBLIEE,
      SOURCE_ECO_CE_QUI_CHANGE,
      SOURCE_CC_DECISION_LF,
      { libelle: "Assemblée nationale, adoption du projet de loi de finances pour 2027 en lecture définitive", url: AN_ADOPTION, type: "officiel", date: "2026-12-18" },
      {
        libelle: "Assemblée nationale, projet de loi de finances pour 2027 : texte sur lequel le gouvernement engage sa responsabilité en nouvelle lecture, article 2",
        url: AN_TEXTE_493,
        type: "officiel",
        date: "2026-12-12",
      },
      { libelle: "Assemblée nationale, dossier législatif du projet de loi de finances pour 2027", url: AN_PLF, type: "officiel", date: "2026-12-20" },
    ],
    maj: "2027-01-01",
  },
  {
    id: "smic-janvier-2027",
    dateEffet: "2027-01-01",
    theme: "Salaires et cotisations",
    motCle: "SMIC",
    ordreTitre: 1,
    titre: "SMIC : pas de nouvelle hausse au 1er janvier 2027, il reste à 12,51 € brut de l'heure",
    texte:
      "La revalorisation annuelle du SMIC, d'habitude au 1er janvier, a été avancée au 1er décembre 2026 (décret n° 2026-1082 du 25 novembre 2026) : + 1,6 %, soit 12,51 € brut de l'heure et 1 897,35 € brut par mois pour 35 heures (environ 1 501,94 € net). Il n'y a donc pas de nouvelle hausse au 1er janvier 2027 en métropole et dans les autres outre-mer. Seul Mayotte, où le SMIC est plus bas, voit son taux relevé au 1er janvier 2027, à 10,03 € brut de l'heure (décret n° 2026-1196 du 17 décembre 2026, publié au Journal officiel du 18 décembre 2026).",
    statut: "officiel",
    liens: [{ libelle: "Calculer un salaire net", url: "/pages/salaire-brut-net-calcul-2026" }],
    sources: [
      { libelle: "Service-public.gouv.fr, quelle revalorisation pour le Smic à compter du 1er décembre ?", url: SP_SMIC_DECEMBRE, type: "officiel", date: "2026-11-26" },
      { libelle: "Décret n° 2026-1082 du 25 novembre 2026 portant relèvement du salaire minimum de croissance (Légifrance)", url: LEGIFRANCE_DECRET_SMIC, type: "officiel", date: "2026-11-26" },
      { libelle: "Décret n° 2026-1196 du 17 décembre 2026 portant relèvement du salaire minimum de croissance à Mayotte (Légifrance)", url: LEGIFRANCE_DECRET_SMIC_MAYOTTE, type: "officiel", date: "2026-12-18" },
      { libelle: "Service-public.gouv.fr, Smic (fiche F2300)", url: SP_SMIC, type: "officiel", date: "2026-12-11" },
    ],
    maj: "2027-01-01",
  },
  {
    id: "abattement-pensions-retraites-2027",
    dateEffet: "2027-01-01",
    theme: "Impôt sur le revenu",
    motCle: "retraités",
    ordreTitre: 7,
    titre: "Retraités : l'abattement de 10 % sur les pensions plafonné à 1 000 €",
    texte:
      "La loi de finances pour 2027 (loi n° 2026-1330 du 30 décembre 2026, publiée au Journal officiel du 31 décembre 2026) abaisse fortement le plafond de l'abattement de 10 % appliqué aux pensions de retraite pour le calcul de l'impôt : 1 000 € par foyer fiscal, contre 4 439 € pour les revenus de 2025. Le changement s'applique dès l'impôt payé en 2027 sur les pensions de 2026. D'après le texte retenu avec l'article 49.3, l'ancienne règle reste applicable, pour les revenus de 2026, aux foyers dont l'impôt de 2025 était inférieur au seuil de mise en recouvrement, et le gouvernement doit remettre avant le 31 janvier 2027 un rapport sur un retour en arrière possible. Dans sa décision du 30 décembre 2026, le Conseil constitutionnel a jugé conforme à la Constitution ce plafond de 1 000 € (article 7 de la loi).",
    statut: "officiel",
    liens: [
      { libelle: "Simulateur d'impôt sur le revenu", url: "/pages/impot" },
      { libelle: "Simulateur de retraite", url: "/pages/retraite" },
    ],
    sources: [
      SOURCE_LF_PUBLIEE,
      SOURCE_ECO_CE_QUI_CHANGE,
      SOURCE_CC_DECISION_LF,
      { libelle: "Assemblée nationale, adoption du projet de loi de finances pour 2027 en lecture définitive", url: AN_ADOPTION, type: "officiel", date: "2026-12-18" },
      {
        libelle: "Assemblée nationale, projet de loi de finances pour 2027 : texte sur lequel le gouvernement engage sa responsabilité en nouvelle lecture, article 3",
        url: AN_TEXTE_493,
        type: "officiel",
        date: "2026-12-12",
      },
      { libelle: "Sénat, synthèse du rapport n° 284 sur le projet de loi de finances pour 2027 en nouvelle lecture", url: SENAT_SYNTHESE_NL, type: "officiel", date: "2026-12-16" },
    ],
    maj: "2027-01-01",
  },
  {
    id: "indemnites-rupture-impot-2027",
    dateEffet: "2027-01-01",
    theme: "Emploi",
    motCle: "indemnités de licenciement",
    ordreTitre: 8,
    titre: "Indemnités de licenciement et de rupture conventionnelle : exonération d'impôt limitée au plafond de la Sécu",
    texte:
      "La loi de finances pour 2027 (loi n° 2026-1330 du 30 décembre 2026, publiée au Journal officiel du 31 décembre 2026) change l'imposition des indemnités de rupture du contrat de travail (licenciement, rupture conventionnelle, plan social). Seule la part qui dépasse le plafond annuel de la Sécurité sociale en vigueur à la date du versement devient imposable (48 060 € pour 2026, 48 900 € pour 2027) ; jusque-là, l'exonération allait beaucoup plus loin selon le type de rupture. D'après le Sénat, la règle vise aussi des ruptures intervenues avant le dépôt du budget : des indemnités versées en 2026, à déclarer au printemps 2027, peuvent donc être concernées. Un régime de transition est prévu pour les départs liés à une limite d'âge. Le Conseil constitutionnel a jugé cette règle conforme à la Constitution (article 2 de la loi, décision du 30 décembre 2026) et a estimé qu'elle ne remet pas en cause des situations légalement acquises. Côté cotisations, la loi de financement de la Sécurité sociale pour 2027 (loi n° 2026-1331 du 30 décembre 2026), publiée le même jour, prévoit à son article 8 dans le texte adopté de limiter l'exonération de CSG et de cotisations à un plafond annuel de la Sécurité sociale pour les ruptures prenant effet à partir du 1er janvier 2027, toute l'indemnité étant soumise au-delà de 10 plafonds ; les ruptures prévues par un plan social validé ou homologué avant le 31 décembre 2026 gardent les anciennes règles. Le montant de l'indemnité versée par l'employeur ne change pas.",
    statut: "officiel",
    liens: [
      { libelle: "Calculer une indemnité de licenciement", url: "/pages/indemnite-licenciement" },
      { libelle: "Calculer une indemnité de rupture conventionnelle", url: "/pages/rupture-conventionnelle" },
    ],
    sources: [
      SOURCE_LF_PUBLIEE,
      SOURCE_LFSS_PUBLIEE,
      SOURCE_ECO_CE_QUI_CHANGE,
      SOURCE_CC_DECISION_LF,
      {
        libelle: "Assemblée nationale, projet de loi de financement de la sécurité sociale pour 2027 : texte sur lequel le gouvernement engage sa responsabilité en lecture définitive, article 8",
        url: AN_PLFSS_TEXTE_DEF,
        type: "officiel",
        date: "2026-12-16",
      },
      SOURCE_AN_PLFSS,
      { libelle: "Assemblée nationale, adoption du projet de loi de finances pour 2027 en lecture définitive", url: AN_ADOPTION, type: "officiel", date: "2026-12-18" },
      {
        libelle: "Assemblée nationale, projet de loi de finances pour 2027 : texte sur lequel le gouvernement engage sa responsabilité en nouvelle lecture, article 2",
        url: AN_TEXTE_493,
        type: "officiel",
        date: "2026-12-12",
      },
      { libelle: "Sénat, synthèse du rapport n° 284 sur le projet de loi de finances pour 2027 en nouvelle lecture", url: SENAT_SYNTHESE_NL, type: "officiel", date: "2026-12-16" },
    ],
    maj: "2027-01-01",
  },
  {
    id: "csg-allocations-chomage-2027",
    dateEffet: "2027-01-01",
    theme: "Emploi",
    motCle: "chômage",
    ordreTitre: 6,
    titre: "Allocation chômage : la CSG alignée sur celle des salaires, 9,2 % au lieu de 6,2 % (loi publiée, taux à confirmer)",
    texte:
      "Le texte adopté du budget de la Sécurité sociale pour 2027 (article 20) supprime le taux de CSG particulier de 6,2 % appliqué aux allocations chômage, pour les allocations versées à partir du 1er janvier 2027. D'après l'annexe du texte, ces allocations seraient alignées sur le taux de CSG des revenus d'activité, soit 9,2 %. Pour un allocataire qui paie la CSG, l'allocation nette baisserait d'environ 3 % ; l'allocation brute ne change pas. La loi (n° 2026-1331 du 30 décembre 2026) a été publiée au Journal officiel du 31 décembre 2026, après une décision du Conseil constitutionnel qui la déclare partiellement conforme. Cette mesure sera indiquée comme confirmée une fois le nouveau taux vérifié sur le texte publié. D'ici là, le simulateur applique le taux de 6,2 %.",
    statut: "en_attente",
    liens: [{ libelle: "Simulateur d'allocation chômage (ARE)", url: "/pages/are" }],
    sources: [
      {
        libelle: "Assemblée nationale, projet de loi de financement de la sécurité sociale pour 2027 : texte sur lequel le gouvernement engage sa responsabilité en lecture définitive, article 20 et annexe",
        url: AN_PLFSS_TEXTE_DEF,
        type: "officiel",
        date: "2026-12-16",
      },
      SOURCE_LFSS_PUBLIEE,
      SOURCE_AN_PLFSS,
    ],
    maj: "2027-01-01",
  },
  {
    id: "fin-cumul-aah-ass-2027",
    dateEffet: "2027-01-01",
    theme: "Aides sociales",
    motCle: "AAH",
    ordreTitre: 10,
    titre: "AAH et ASS : fin du cumul prévue au 31 décembre 2026, prolongation d'un an annoncée mais pas encore publiée",
    texte:
      "Depuis 2017, l'allocation de solidarité spécifique (ASS) ne se cumule plus avec l'allocation aux adultes handicapés (AAH). Les personnes qui touchaient déjà les deux au 31 décembre 2016 avaient gardé le cumul pour 10 ans au plus : d'après la loi de finances pour 2017, ce régime de transition s'arrête le 31 décembre 2026, et les sites officiels (service-public.gouv.fr, France Travail) annoncent toujours un dernier versement d'ASS début janvier 2027, pour le mois de décembre 2026. Le 17 décembre 2026, la ministre chargée des personnes handicapées a toutefois annoncé à des associations que ce cumul serait prolongé d'un an, à titre dérogatoire ; à la date de vérification, aucun texte officiel ne prévoit encore cette prolongation ni ses modalités. Le droit à l'AAH et son montant ne changent pas. Cette page sera mise à jour dès la publication d'un texte.",
    statut: "en_attente",
    liens: [{ libelle: "Simulateur d'AAH", url: "/pages/aah" }],
    sources: [
      { libelle: "Service-public.gouv.fr, fin du cumul de l'ASS et de l'AAH au 31 décembre 2026", url: SP_AAH_ASS, type: "officiel", date: "2026-11-04" },
      { libelle: "France Travail, fin du cumul de l'ASS avec l'AAH", url: FT_AAH_ASS, type: "officiel", date: "2026-12-25" },
      {
        libelle: "Handicap.fr, cumul AAH-ASS : le gouvernement annonce une prolongation d'un an (réponse du cabinet de la ministre)",
        url: "https://informations.handicap.fr/a-cumul-aah-ass-le-gouvernement-annonce-prolonger-d-1-an-39661.php",
        type: "media",
        date: "2026-12-18",
      },
    ],
    maj: "2027-01-01",
  },
  {
    id: "apl-impayes-loyer-2027",
    dateEffet: "2027-01-01",
    theme: "Logement",
    motCle: "APL",
    ordreTitre: 5,
    titre: "APL et loyers impayés : l'aide est maintenue, un impayé est constaté à partir de 450 € ou après 3 mois",
    texte:
      "Depuis le 1er janvier 2027, une nouvelle procédure s'applique aux locataires qui touchent une aide au logement et ne paient plus tout leur loyer (décret n° 2026-84 du 12 février 2026, publié au Journal officiel du 13 février 2026). L'impayé est constitué dès que la dette de loyer et de charges atteint 450 €, ou trois mois après un premier défaut de paiement, quel que soit son montant (jusqu'au 31 décembre 2026, le seuil était de deux mois de loyer et de charges). Le principe est le maintien de l'aide, y compris si le bail est résilié par le juge ; elle peut être versée directement au propriétaire. La suspension est l'exception : elle passe par une décision de la commission de prévention des expulsions (CCAPEX), sauf mauvaise foi. Les aides suspendues avant 2027 sont rétablies au 1er janvier 2027, sans effet rétroactif. Le montant de l'APL ne change pas.",
    statut: "officiel",
    liens: [{ libelle: "Simulateur d'APL", url: "/pages/apl" }],
    sources: [
      { libelle: "Service-public.gouv.fr, loyers impayés et aides au logement : les règles évoluent", url: SP_APL_IMPAYES, type: "officiel", date: "2026-12-08" },
      { libelle: "Décret n° 2026-84 du 12 février 2026 relatif aux aides personnelles au logement (Légifrance)", url: LEGIFRANCE_DECRET_APL_IMPAYES, type: "officiel", date: "2026-02-13" },
      { libelle: "ANIL, aides personnelles au logement : traitement des impayés (analyse juridique n° 2026-07)", url: "https://www.anil.org/aj-apl-aides-traitement-impayes/", type: "officiel", date: "2026-07-07" },
    ],
    maj: "2026-12-30",
  },
  {
    id: "revalorisation-pensions-janvier-2027",
    dateEffet: "2027-01-01",
    theme: "Retraite",
    motCle: "pensions de retraite",
    ordreTitre: 3,
    titre: "Pensions de retraite de base : + 1,8 % au 1er janvier 2027",
    texte:
      "Les pensions de retraite de base sont revalorisées chaque 1er janvier selon l'inflation (article L. 161-25 du code de la sécurité sociale). Le projet de budget de la Sécurité sociale pour 2027 prévoyait au départ de limiter cette hausse, mais la loi adoptée ne contient plus cette mesure (articles 34 et 35 supprimés) ; elle a été publiée au Journal officiel du 31 décembre 2026 (loi n° 2026-1331 du 30 décembre 2026). L'Assurance retraite confirme une revalorisation de 1,8 % au 1er janvier 2027 (0,9 % en 2026). La hausse apparaît sur la pension de janvier, versée début février 2027. Les retraites complémentaires (Agirc-Arrco) ne sont pas concernées.",
    statut: "officiel",
    liens: [{ libelle: "Simulateur de retraite", url: "/pages/retraite" }],
    sources: [
      { libelle: "L'Assurance retraite, votre retraite en 2027 : revalorisation et prélèvements sociaux", url: ASSURANCE_RETRAITE_2027, type: "officiel", date: "2026-12-29" },
      SOURCE_LFSS_PUBLIEE,
      {
        libelle: "Assemblée nationale, loi de financement de la sécurité sociale pour 2027, texte adopté n° 412 (lecture définitive) : articles 34 et 35 supprimés, annexe (revalorisation des pensions en 2027)",
        url: AN_LFSS_TA412,
        type: "officiel",
        date: "2026-12-18",
      },
      SOURCE_AN_PLFSS,
    ],
    maj: "2027-01-01",
  },
  {
    id: "cumul-emploi-retraite-2027",
    dateEffet: "2027-01-01",
    theme: "Retraite",
    motCle: "cumul emploi-retraite",
    ordreTitre: 9,
    titre: "Cumul emploi-retraite : pension réduite au-delà de 7 000 € de revenus par an avant 67 ans",
    texte:
      "Pour les personnes qui touchent pour la première fois une pension de retraite depuis le 1er janvier 2027, les règles du cumul emploi-retraite ont changé (décrets n° 2026-1016 et n° 2026-1017 du 2 novembre 2026, publiés au Journal officiel du 3 novembre 2026, pris en application de la loi de financement de la Sécurité sociale pour 2026). Avant l'âge légal de départ, les revenus d'activité sont déduits de la pension. Entre l'âge légal et 67 ans, le cumul reste possible tant que les revenus ne dépassent pas 7 000 € brut par an (seuil revalorisé chaque 1er janvier) ; au-delà, la pension est réduite de la moitié du dépassement. À partir de 67 ans, le cumul est libre et le travail ouvre de nouveaux droits à retraite. Les personnes déjà à la retraite avant 2027 gardent les anciennes règles.",
    statut: "officiel",
    liens: [{ libelle: "Simulateur de retraite", url: "/pages/retraite" }],
    sources: [
      { libelle: "Service-public.gouv.fr, de nouvelles règles pour le cumul emploi-retraite à partir de 2027", url: SP_CUMUL_EMPLOI_RETRAITE, type: "officiel", date: "2026-11-10" },
      { libelle: "L'Assurance retraite, cumuler emploi et retraite : les règles changent", url: ASSURANCE_RETRAITE_CUMUL, type: "officiel", date: "2026-11-30" },
    ],
    maj: "2026-12-30",
  },
  {
    id: "gel-prime-activite-apl-2027",
    dateEffet: "2027-04-01",
    theme: "Aides sociales",
    motCle: "prime d'activité",
    ordreTitre: 1,
    titre: "Prime d'activité et APL : pas de revalorisation en 2027",
    texte:
      "La loi de finances pour 2027 (loi n° 2026-1330 du 30 décembre 2026, publiée au Journal officiel du 31 décembre 2026) reporte la revalorisation de la prime d'activité, dont le montant forfaitaire est habituellement relevé chaque 1er avril, et celle des barèmes des aides au logement (APL) : ni l'une ni l'autre n'est revalorisée en 2027. Le Conseil constitutionnel a jugé conforme à la Constitution ce report (premier alinéa de l'article 147 de la loi, décision du 30 décembre 2026). Il a en revanche censuré l'alinéa qui aurait permis au gouvernement de rétablir ces revalorisations par décret, faute de critère fixé par la loi : le gel ne peut donc pas être levé par un simple décret. Les montants actuels des simulateurs restent valables au 1er avril 2027.",
    statut: "officiel",
    liens: [
      { libelle: "Simulateur de prime d'activité", url: "/pages/prime-activite" },
      { libelle: "Simulateur d'APL", url: "/pages/apl" },
    ],
    sources: [
      SOURCE_LF_PUBLIEE,
      SOURCE_CC_DECISION_LF,
      SOURCE_ECO_CE_QUI_CHANGE,
      { libelle: "Assemblée nationale, adoption du projet de loi de finances pour 2027 en lecture définitive", url: AN_ADOPTION, type: "officiel", date: "2026-12-18" },
      { libelle: "Sénat, rapport n° 284 sur le projet de loi de finances pour 2027 en nouvelle lecture, article 74", url: SENAT_RAPPORT_NL, type: "officiel", date: "2026-12-16" },
    ],
    maj: "2027-01-01",
  },
  {
    id: "allocations-familiales-avril-2027",
    dateEffet: "2027-04-01",
    theme: "Aides sociales",
    motCle: "allocations familiales",
    ordreTitre: 2,
    titre: "Allocations familiales : pas de revalorisation prévue au 1er avril 2027 (en attente d'un texte)",
    texte:
      "Les prestations familiales, dont les allocations familiales, sont habituellement revalorisées chaque 1er avril. Le rapport annexé à la loi de financement de la Sécurité sociale pour 2027, considérée comme adoptée en lecture définitive le 18 décembre 2026, prévoit au contraire de les laisser à leur niveau de 2026 au 1er avril 2027 (« stabilisation du barème des prestations familiales »), puis de les revaloriser de nouveau à partir de 2028. Ce rapport n'a pas de valeur obligatoire et aucun article de la loi ne fixe lui-même ce gel. La loi a été publiée au Journal officiel du 31 décembre 2026 (loi n° 2026-1331 du 30 décembre 2026), mais à la date de vérification, aucun texte officiel ne donne encore les montants applicables au 1er avril 2027. En attendant, les montants actuels restent ceux du simulateur.",
    statut: "en_attente",
    liens: [{ libelle: "Simulateur d'allocations familiales", url: "/pages/allocation-familiale" }],
    sources: [
      {
        libelle: "Assemblée nationale, loi de financement de la sécurité sociale pour 2027, texte adopté n° 412 (lecture définitive), rapport annexé",
        url: AN_LFSS_TA412,
        type: "officiel",
        date: "2026-12-18",
      },
      SOURCE_LFSS_PUBLIEE,
      SOURCE_AN_PLFSS,
    ],
    maj: "2027-01-01",
  },
  {
    id: "ptz-ancien-moins-35-ans-2027",
    dateEffet: "2027-04-01",
    theme: "Immobilier",
    motCle: "PTZ",
    ordreTitre: 3,
    titre: "PTZ dans l'ancien : toutes les zones pour les moins de 35 ans",
    texte:
      "La loi de finances pour 2027 (loi n° 2026-1330 du 30 décembre 2026, publiée au Journal officiel du 31 décembre 2026 ; article 7 quater du texte retenu avec l'article 49.3) lève la condition de zone du prêt à taux zéro pour l'achat d'un logement ancien avec travaux lorsque chacun des emprunteurs a moins de 35 ans à la date d'émission de l'offre de prêt. Jusqu'au 31 mars 2027, ce PTZ n'est possible que dans les communes des zones B2 et C. La nouvelle règle vise les offres de prêt émises à partir du 1er avril 2027 ; les travaux (au moins 25 % du coût total) et les plafonds de ressources ne changent pas. Le Conseil constitutionnel ne l'a pas censurée dans sa décision du 30 décembre 2026.",
    statut: "officiel",
    liens: [
      { libelle: "Simuler la règle de 2027", url: "/pages/projets/ptz-ancien-moins-35-ans-2027" },
      { libelle: "Simulateur d'éligibilité au PTZ", url: "/pages/ptz" },
    ],
    sources: [
      SOURCE_LF_PUBLIEE,
      {
        libelle: "Assemblée nationale, projet de loi de finances pour 2027 : texte sur lequel le gouvernement engage sa responsabilité en nouvelle lecture, article 7 quater",
        url: "https://www.assemblee-nationale.fr/dyn/docs/DECLANR5L17B3609-N1.raw",
        type: "officiel",
        date: "2026-12-15",
      },
      { libelle: "Assemblée nationale, adoption du projet de loi de finances pour 2027 en lecture définitive", url: AN_ADOPTION, type: "officiel", date: "2026-12-18" },
      SOURCE_CC_DECISION_LF,
      {
        libelle: "Service-public.gouv.fr, Prêt à taux zéro : achat d'un logement ancien (règles en vigueur)",
        url: "https://www.service-public.gouv.fr/particuliers/vosdroits/F34966/1?idFicheParent=F10871",
        type: "officiel",
        date: "2026-09-15",
      },
    ],
    maj: "2027-01-01",
  },
];

/** Fil des changements, du plus récent au plus ancien */
export const FIL: EntreeFil[] = [
  {
    date: "2027-01-01",
    texte: "Entrée en vigueur : les pensions de retraite de base sont revalorisées de 1,8 %, une hausse visible sur la pension de janvier versée en février.",
    lien: { libelle: "Simulateur de retraite", url: "/pages/retraite" },
    source: { libelle: "L'Assurance retraite", url: ASSURANCE_RETRAITE_2027, type: "officiel", date: "2026-12-29" },
  },
  {
    date: "2027-01-01",
    texte: "Pas de nouvelle hausse du SMIC ce 1er janvier : la revalorisation annuelle a été avancée au 1er décembre 2026 (12,51 € brut de l'heure). Seul Mayotte passe à 10,03 € brut de l'heure.",
    lien: { libelle: "Calculer un salaire net", url: "/pages/salaire-brut-net-calcul-2026" },
    source: { libelle: "Légifrance", url: LEGIFRANCE_DECRET_SMIC_MAYOTTE, type: "officiel", date: "2026-12-18" },
  },
  {
    date: "2027-01-01",
    texte: "Entrée en vigueur : le plafond de la Sécurité sociale est de 48 900 € par an, soit 4 075 € par mois.",
    lien: { libelle: "Calculer un salaire net", url: "/pages/salaire-brut-net-calcul-2026" },
    source: { libelle: "Service-public.gouv.fr", url: SP_PLAFOND, type: "officiel", date: "2026-12-02" },
  },
  {
    date: "2027-01-01",
    texte: "Entrée en vigueur : la part de la mutuelle et de la prévoyance payée par l'employeur compte dans les revenus retenus pour la prime d'activité et le RSA, pour les revenus perçus à partir de ce jour.",
    lien: { libelle: "Simulateur de prime d'activité", url: "/pages/prime-activite" },
    source: { libelle: "Légifrance", url: LEGIFRANCE_DECRET_MUTUELLE, type: "officiel", date: "2026-12-05" },
  },
  {
    date: "2027-01-01",
    texte: "Entrée en vigueur : pour les locataires qui touchent une aide au logement, un impayé est constaté dès 450 € de dette ou après trois mois, et l'aide est en principe maintenue.",
    lien: { libelle: "Simulateur d'APL", url: "/pages/apl" },
    source: { libelle: "Service-public.gouv.fr", url: SP_APL_IMPAYES, type: "officiel", date: "2026-12-08" },
  },
  {
    date: "2027-01-01",
    texte: "Entrée en vigueur : nouvelles règles du cumul emploi-retraite pour les pensions qui commencent à partir de ce jour, avec un seuil de 7 000 € brut par an entre l'âge légal et 67 ans.",
    lien: { libelle: "Simulateur de retraite", url: "/pages/retraite" },
    source: { libelle: "Service-public.gouv.fr", url: SP_CUMUL_EMPLOI_RETRAITE, type: "officiel", date: "2026-11-10" },
  },
  {
    date: "2027-01-01",
    texte: "Entrée en vigueur : les DPE et audits énergétiques établis à partir de ce jour retiennent un facteur de conversion de l'électricité de 1,7 au lieu de 1,9.",
    lien: { libelle: "DPE et location", url: "/pages/dpe-location" },
    source: { libelle: "Service-public.gouv.fr", url: SP_DPE, type: "officiel", date: "2026-09-01" },
  },
  {
    date: "2026-12-31",
    texte: "La loi de finances pour 2027 est publiée au Journal officiel (loi n° 2026-1330 du 30 décembre 2026) : barème de l'impôt relevé de 2,2 %, abattement des retraités plafonné à 1 000 €, indemnités de rupture imposables au-delà du plafond de la Sécu, pas de revalorisation de la prime d'activité et des APL en 2027, PTZ ancien ouvert à toutes les zones pour les moins de 35 ans à partir du 1er avril 2027.",
    lien: { libelle: "Barème de l'impôt 2027", url: "/pages/projets/bareme-impot-2027" },
    source: { libelle: "Sénat", url: SENAT_LF_PUBLIEE, type: "officiel", date: "2027-01-01" },
  },
  {
    date: "2026-12-31",
    texte: "La loi de financement de la Sécurité sociale pour 2027 est publiée au Journal officiel (loi n° 2026-1331 du 30 décembre 2026), après la décision n° 2026-918 DC du Conseil constitutionnel qui la déclare partiellement conforme.",
    lien: { libelle: "Simulateur de retraite", url: "/pages/retraite" },
    source: { libelle: "Sénat", url: SENAT_LFSS_PUBLIEE, type: "officiel", date: "2027-01-01" },
  },
  {
    date: "2026-12-30",
    texte: "Le Conseil constitutionnel rend sa décision sur la loi de finances pour 2027 : il valide l'essentiel du texte, juge conformes le plafond de 1 000 € pour l'abattement des retraités et l'imposition des indemnités de rupture au-delà du plafond de la Sécu, et ne censure pas le barème de l'impôt relevé de 2,2 %. Il censure l'alinéa qui aurait permis de rétablir par décret la revalorisation de la prime d'activité et des APL en 2027.",
    lien: { libelle: "Simulateur de prime d'activité", url: "/pages/prime-activite" },
    source: { libelle: "Conseil constitutionnel", url: CC_DECISION_LF, type: "officiel", date: "2026-12-30" },
  },
  {
    date: "2026-12-21",
    texte: "Le Conseil constitutionnel est saisi de la loi de finances pour 2027 (affaire n° 2026-919 DC), notamment par plus de soixante sénateurs. Le barème de l'impôt relevé de 2,2 % et les autres mesures du budget ne pourront s'appliquer qu'après sa décision et la publication de la loi.",
    lien: { libelle: "Barème de l'impôt 2027", url: "/pages/projets/bareme-impot-2027" },
    source: { libelle: "Conseil constitutionnel", url: CC_SAISINE_PLF, type: "officiel", date: "2026-12-21" },
  },
  {
    date: "2026-12-21",
    texte: "Le Conseil constitutionnel est aussi saisi par des députés de la loi de financement de la sécurité sociale pour 2027.",
    lien: { libelle: "Simulateur d'allocation chômage", url: "/pages/are" },
    source: { libelle: "Assemblée nationale", url: AN_PLFSS, type: "officiel", date: "2026-12-22" },
  },
  {
    date: "2026-12-18",
    texte: "Budget de la Sécurité sociale 2027 : après le rejet de la motion de censure, le texte est considéré comme adopté en lecture définitive (texte adopté n° 412). Il aligne la CSG des allocations chômage sur celle des salaires et limite l'exonération sociale des indemnités de rupture à un plafond de la Sécu, à partir du 1er janvier 2027.",
    lien: { libelle: "Calculer une indemnité de licenciement", url: "/pages/indemnite-licenciement" },
    source: { libelle: "Assemblée nationale", url: AN_PLFSS, type: "officiel", date: "2026-12-22" },
  },
  {
    date: "2026-12-18",
    texte: "Budget 2027 : les deux motions de censure sont rejetées, la loi de finances est considérée comme adoptée en lecture définitive (texte adopté n° 413), avec un barème de l'impôt relevé de 2,2 %. Elle doit encore être publiée au Journal officiel avant de s'appliquer.",
    lien: { libelle: "Barème de l'impôt 2027", url: "/pages/projets/bareme-impot-2027" },
    source: { libelle: "Assemblée nationale", url: AN_ADOPTION, type: "officiel", date: "2026-12-18" },
  },
  {
    date: "2026-12-16",
    texte: "Budget 2027 : le texte du 49.3 est considéré comme adopté en nouvelle lecture. Il relève le barème de l'impôt de 2,2 % (au lieu de 2,1 %), plafonne à 1 000 € l'abattement de 10 % des retraités et limite au plafond de la Sécu l'exonération des indemnités de rupture.",
    lien: { libelle: "Barème de l'impôt 2027", url: "/pages/projets/bareme-impot-2027" },
    source: { libelle: "Assemblée nationale", url: AN_TEXTE_493, type: "officiel", date: "2026-12-12" },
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
    date: "2026-11-03",
    texte: "Cumul emploi-retraite : deux décrets du 2 novembre 2026 publiés au Journal officiel fixent les nouvelles règles pour les pensions prenant effet à partir du 1er janvier 2027, dont le seuil de 7 000 € brut par an entre l'âge légal et 67 ans.",
    lien: { libelle: "Simulateur de retraite", url: "/pages/retraite" },
    source: { libelle: "Service-public.gouv.fr", url: SP_CUMUL_EMPLOI_RETRAITE, type: "officiel", date: "2026-11-10" },
  },
  {
    date: "2026-09-01",
    texte: "DPE : l'arrêté du 19 août 2026 abaisse le facteur de conversion de l'électricité de 1,9 à 1,7 au 1er janvier 2027.",
    lien: { libelle: "DPE et location", url: "/pages/dpe-location" },
    source: { libelle: "Service-public.gouv.fr", url: SP_DPE, type: "officiel", date: "2026-09-01" },
  },
  {
    date: "2026-02-13",
    texte: "Aides au logement : le décret n° 2026-84 du 12 février 2026 est publié au Journal officiel. À partir du 1er janvier 2027, l'impayé de loyer est constaté dès 450 € de dette ou après trois mois, et l'aide est en principe maintenue.",
    lien: { libelle: "Simulateur d'APL", url: "/pages/apl" },
    source: { libelle: "Service-public.gouv.fr", url: SP_APL_IMPAYES, type: "officiel", date: "2026-12-08" },
  },
];
