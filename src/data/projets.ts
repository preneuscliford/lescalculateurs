/**
 * Registre des changements à venir (projets de loi, annonces, décrets en préparation).
 *
 * Chaque mesure a sa page /pages/projets/<slug> (simulation « règles actuelles / projet »)
 * et, tant qu'elle n'est ni en vigueur ni abandonnée, un encadré jaune sur son simulateur.
 * Pages et encadrés sont générés par scripts/generate-pages-questions.cjs
 * (src/utils/questions/pagesProjets.ts).
 *
 * Règles :
 * - les valeurs du projet sont recopiées du texte officiel (au moins une source « officiel ») ;
 * - les valeurs actuelles sont lues dans les barèmes en vigueur, jamais recopiées ici ;
 * - un projet ne modifie jamais les barèmes officiels : le moteur reçoit ses paramètres en argument ;
 * - `maj` = date de la dernière vérification du stade sur les sources officielles.
 */
import { baremeIR2026, PARAMETRES_IR_2026, type BaremeTranche, type ParametresIR } from "../utils/irCalculEngine";
import { REGLES_PRIME_ACTIVITE_EN_VIGUEUR, type ReglesPrimeActivite } from "../utils/primeActiviteCalculEngine";
import { REGLES_PTZ_ANCIEN_EN_VIGUEUR, type ReglesZonePTZAncien } from "../utils/ptzEligibiliteCalculEngine";

export type StadeProjet = "annonce" | "projet" | "vote" | "publie" | "en_vigueur" | "abandonne";

export const LIBELLES_STADE: Record<StadeProjet, string> = {
  annonce: "Annonce du gouvernement",
  projet: "Projet de loi en discussion",
  vote: "Texte voté, en attente de publication",
  publie: "Publié au Journal officiel",
  en_vigueur: "En vigueur",
  abandonne: "Abandonné",
};

export interface SourceProjet {
  libelle: string;
  url: string;
  type: "officiel" | "media";
  /** Date du document ou de la consultation (AAAA-MM-JJ) */
  date: string;
}

export interface EtapeCalendrier {
  date: string;
  libelle: string;
}

/** Paramètres d'un projet d'impôt sur le revenu : barème et autres paramètres, actuels et projetés */
export interface ParametresProjetIR {
  simulateur: "ir";
  actuel: { bareme: BaremeTranche[]; parametres: ParametresIR };
  projet: { bareme: BaremeTranche[]; parametres: ParametresIR };
}

/** Paramètres d'un projet de prime d'activité : règles de calcul actuelles et projetées */
export interface ParametresProjetPrimeActivite {
  simulateur: "prime-activite";
  actuel: { regles: Readonly<ReglesPrimeActivite> };
  projet: { regles: Readonly<ReglesPrimeActivite> };
}

/** Paramètres d'un projet de PTZ dans l'ancien : condition de localisation actuelle et projetée */
export interface ParametresProjetPTZAncien {
  simulateur: "ptz-ancien";
  actuel: { regles: Readonly<ReglesZonePTZAncien> };
  projet: { regles: Readonly<ReglesZonePTZAncien> };
}

export type ParametresProjet = ParametresProjetIR | ParametresProjetPrimeActivite | ParametresProjetPTZAncien;

export interface Projet {
  id: string;
  /** Chemin sous /pages/ (ex. « projets/bareme-impot-2027 ») */
  slug: string;
  theme: string;
  /** Titre de la page ; il doit dire « projet, non en vigueur » tant que la mesure ne l'est pas */
  titre: string;
  /** Libellé court (index, encadré du simulateur) */
  titreCourt: string;
  resume: string;
  /** Simulateur concerné (chemin) et son libellé */
  calculateur: string;
  libelleCalculateur: string;
  stade: StadeProjet;
  /** Date prévue d'application (AAAA-MM-JJ) et sa formulation pour le lecteur */
  dateEffetPrevue: string;
  application: string;
  /** Date d'abandon (stade « abandonne ») ou d'entrée en vigueur (stade « en_vigueur ») */
  dateStade?: string;
  /** Dernière vérification du stade (AAAA-MM-JJ) */
  maj: string;
  sources: SourceProjet[];
  calendrier: EtapeCalendrier[];
  parametres: ParametresProjet;
}

/** Décote : le seuil d'application est le forfait divisé par le taux (art. 197, I-4-a du CGI) */
const decote = (seul: number, couple: number, taux = PARAMETRES_IR_2026.decote.taux): ParametresIR["decote"] => ({
  seul: { forfait: seul, seuil: seul / taux },
  couple: { forfait: couple, seuil: couple / taux },
  taux,
});

export const PROJETS: Projet[] = [
  {
    id: "ir-bareme-2027",
    slug: "projets/bareme-impot-2027",
    theme: "Impôt sur le revenu",
    titre: "Barème de l'impôt 2027 (loi publiée) : simulez la hausse des tranches sur vos revenus de 2026",
    titreCourt: "Barème de l'impôt sur le revenu 2027 (+ 2,2 %)",
    resume:
      "La loi n° 2026-1330 du 30 décembre 2026 de finances pour 2027, publiée au Journal officiel du 31 décembre 2026, relève de 2,2 % les tranches du barème de l'impôt sur le revenu et les plafonds du quotient familial (2,1 % dans le projet de départ). La décote est relevée de 2 %. Les taux (0, 11, 30, 41 et 45 %) ne changent pas. Le Conseil constitutionnel, dans sa décision du 30 décembre 2026, n'a pas censuré ce relèvement. Le nouveau barème sert au calcul de l'impôt payé en 2027 sur les revenus de 2026, déclarés au printemps 2027 : notre simulateur d'impôt applique encore le barème de l'an dernier (revenus de 2025).",
    calculateur: "/pages/impot",
    libelleCalculateur: "Simulateur d'impôt sur le revenu",
    stade: "publie",
    dateEffetPrevue: "2027-01-01",
    application: "impôt payé en 2027 sur les revenus de 2026 (déclaration au printemps 2027)",
    maj: "2027-01-01",
    sources: [
      {
        libelle: "Sénat, dossier législatif : loi n° 2026-1330 du 30 décembre 2026 de finances pour 2027, parue au Journal officiel n° 305 du 31 décembre 2026",
        url: "https://www.senat.fr/dossier-legislatif/pjlf2027.html",
        type: "officiel",
        date: "2027-01-01",
      },
      {
        libelle: "Economie.gouv.fr, particuliers : ce qui change au 1er janvier 2027 (barème de l'impôt sur les revenus de 2026)",
        url: "https://www.economie.gouv.fr/particuliers/impots-et-fiscalite/particuliers-ce-qui-change-au-1er-janvier-2027",
        type: "officiel",
        date: "2026-12-30",
      },
      {
        libelle: "Conseil constitutionnel, décision n° 2026-919 DC du 30 décembre 2026 sur la loi de finances pour 2027",
        url: "https://www.conseil-constitutionnel.fr/decision/2026/2026919DC.htm",
        type: "officiel",
        date: "2026-12-30",
      },
      {
        libelle: "Conseil constitutionnel, affaire n° 2026-919 DC : saisine de plus de soixante sénateurs sur la loi de finances pour 2027 (reçue le 21 décembre 2026)",
        url: "https://www.conseil-constitutionnel.fr/sites/default/files/2026-12/2026919dc_saisinesen_1.pdf",
        type: "officiel",
        date: "2026-12-21",
      },
      {
        libelle:
          "Assemblée nationale, adoption du projet de loi de finances pour 2027 en lecture définitive après le rejet de deux motions de censure (18 décembre 2026)",
        url: "https://www.assemblee-nationale.fr/dyn/actualites-accueil-hub/adoption-du-plf-2027-apres-le-rejet-de-deux-motions-de-censure-deposees-suite-a-l-engagement-de-la-responsabilite-du-gouvernement-49-al.3-en-lec",
        type: "officiel",
        date: "2026-12-18",
      },
      {
        libelle:
          "Assemblée nationale, projet de loi de finances pour 2027 en nouvelle lecture : texte sur lequel le gouvernement engage sa responsabilité (première partie), article 2",
        url: "https://www.assemblee-nationale.fr/dyn/17/textes/l17b3609-n0_rapport-fond.pdf",
        type: "officiel",
        date: "2026-12-12",
      },
      {
        libelle: "Sénat, rapport n° 284 (2026-2027) sur le projet de loi de finances pour 2027 en nouvelle lecture",
        url: "https://www.senat.fr/rap/r26-284/r26-2841.pdf",
        type: "officiel",
        date: "2026-12-16",
      },
      {
        libelle: "Sénat, projet de loi de finances pour 2027 transmis par l'Assemblée nationale (texte n° 155), article 2",
        url: "https://www.senat.fr/leg/pjl26-155.html",
        type: "officiel",
        date: "2026-11-19",
      },
      {
        libelle: "Assemblée nationale, projet de loi de finances pour 2027 en nouvelle lecture (texte n° 3609)",
        url: "https://www.assemblee-nationale.fr/dyn/17/textes/l17b3609_projet-loi",
        type: "officiel",
        date: "2026-12-09",
      },
    ],
    calendrier: [
      { date: "2026-10-01", libelle: "Dépôt du projet de loi de finances à l'Assemblée nationale" },
      { date: "2026-11-04", libelle: "Première partie rejetée par l'Assemblée nationale : le texte part au Sénat" },
      { date: "2026-12-09", libelle: "Adoption par le Sénat, puis échec de la commission mixte paritaire" },
      { date: "2026-12-11", libelle: "Nouvelle lecture à l'Assemblée nationale : article 49.3 engagé, motions de censure déposées" },
      { date: "2026-12-12", libelle: "Texte retenu par le gouvernement pour le 49.3 : barème relevé de 2,2 % au lieu de 2,1 %" },
      { date: "2026-12-16", libelle: "Texte rejeté par le Sénat en nouvelle lecture ; article 49.3 engagé en lecture définitive à l'Assemblée nationale" },
      { date: "2026-12-18", libelle: "Motions de censure rejetées : le texte est considéré comme adopté en lecture définitive (texte adopté n° 413), en attente de publication au Journal officiel" },
      { date: "2026-12-21", libelle: "Saisine du Conseil constitutionnel (affaire n° 2026-919 DC) : la loi ne peut être publiée qu'après sa décision" },
      { date: "2026-12-30", libelle: "Décision n° 2026-919 DC du Conseil constitutionnel : la loi est validée pour l'essentiel, le relèvement du barème n'est pas censuré" },
      { date: "2026-12-31", libelle: "Publication au Journal officiel de la loi n° 2026-1330 du 30 décembre 2026 de finances pour 2027" },
      { date: "2027-01-01", libelle: "Entrée en vigueur de la loi : le nouveau barème s'applique à l'impôt calculé en 2027 sur les revenus de 2026" },
    ],
    parametres: {
      simulateur: "ir",
      actuel: { bareme: baremeIR2026, parametres: PARAMETRES_IR_2026 },
      projet: {
        // Art. 197, I-1 du CGI modifié par l'article 2 du projet (texte du 49.3, nouvelle lecture : + 2,2 %)
        bareme: [
          { plafond: 11855, taux: 0 },
          { plafond: 30230, taux: 0.11 },
          { plafond: 86438, taux: 0.3 },
          { plafond: 185919, taux: 0.41 },
          { plafond: Number.POSITIVE_INFINITY, taux: 0.45 },
        ],
        parametres: {
          plafondDemiPart: 1847,
          plafondParentIsolePremierEnfant: 4356,
          // Décote : 915 € et 1 513 €, inchangée par rapport au texte de départ
          decote: decote(915, 1513),
          // Art. 1657 du CGI, non modifié par le projet
          seuilRecouvrement: PARAMETRES_IR_2026.seuilRecouvrement,
        },
      },
    },
  },
  {
    id: "prime-activite-part-employeur-2027",
    slug: "projets/prime-activite-mutuelle-employeur-2027",
    theme: "Prime d'activité",
    titre: "Prime d'activité 2027 : la mutuelle payée par l'employeur comptera dans vos revenus (décret publié, non en vigueur)",
    titreCourt: "Prime d'activité : part employeur de la mutuelle comptée dans les revenus (2027)",
    resume:
      "Un décret du 2 décembre 2026 ajoute aux revenus professionnels retenus pour la prime d'activité (et le RSA) ce que l'employeur paie pour la complémentaire santé et la prévoyance collectives du salarié. Le salaire versé ne change pas, mais la prime calculée baisse un peu.",
    calculateur: "/pages/prime-activite",
    libelleCalculateur: "Simulateur de prime d'activité",
    stade: "publie",
    dateEffetPrevue: "2027-01-01",
    application: "revenus perçus à partir du 1er janvier 2027, pris en compte au fil des déclarations trimestrielles de 2027",
    maj: "2026-12-30",
    sources: [
      {
        libelle:
          "Décret n° 2026-1129 du 2 décembre 2026 incluant la contribution de l'employeur aux garanties complémentaires des salariés dans les revenus professionnels pris en compte pour le RSA et la prime d'activité (Légifrance)",
        url: "https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000055194799",
        type: "officiel",
        date: "2026-12-05",
      },
      {
        libelle: "Article R. 844-1 du code de la sécurité sociale, version en vigueur (Légifrance)",
        url: "https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000048841691",
        type: "officiel",
        date: "2026-12-14",
      },
      {
        libelle: "Service-public.gouv.fr, Prime d'activité : salarié ou fonctionnaire (fiche F2882)",
        url: "https://www.service-public.gouv.fr/particuliers/vosdroits/F2882",
        type: "officiel",
        date: "2026-12-01",
      },
      {
        libelle: "JeChange, prime d'activité et RSA : la mutuelle de l'employeur comptée comme revenu en 2027",
        url: "https://www.jechange.fr/banques/news/prime-activite-rsa-mutuelle-employeur-revenu-janvier-2027-decret",
        type: "media",
        date: "2026-12-06",
      },
    ],
    calendrier: [
      { date: "2026-12-02", libelle: "Signature du décret n° 2026-1129" },
      { date: "2026-12-05", libelle: "Publication au Journal officiel" },
      { date: "2027-01-01", libelle: "Prise en compte de la part employeur dans les revenus perçus à partir de cette date" },
    ],
    parametres: {
      simulateur: "prime-activite",
      // Règles en vigueur : part employeur exclue (art. R. 844-1, II, 1° du code de la sécurité sociale)
      actuel: { regles: REGLES_PRIME_ACTIVITE_EN_VIGUEUR },
      // Décret n° 2026-1129 : part employeur ajoutée aux revenus professionnels
      projet: { regles: { partEmployeurGarantiesComptee: true } },
    },
  },
  {
    id: "ptz-ancien-moins-35-ans-2027",
    slug: "projets/ptz-ancien-moins-35-ans-2027",
    theme: "Immobilier",
    titre: "PTZ 2027 dans l'ancien : toutes les zones pour les moins de 35 ans (loi publiée, non en vigueur)",
    titreCourt: "PTZ dans l'ancien ouvert à toutes les zones pour les moins de 35 ans (avril 2027)",
    resume:
      "La loi n° 2026-1330 du 30 décembre 2026 de finances pour 2027, publiée au Journal officiel du 31 décembre 2026, supprime la condition de zone du prêt à taux zéro pour l'achat d'un logement ancien avec travaux lorsque chacun des emprunteurs a moins de 35 ans à la date de l'offre de prêt. Jusqu'au 31 mars 2027, ce PTZ reste réservé aux communes des zones B2 et C. La nouvelle règle vise les offres de prêt émises à partir du 1er avril 2027. Le Conseil constitutionnel ne l'a pas censurée dans sa décision du 30 décembre 2026.",
    calculateur: "/pages/ptz",
    libelleCalculateur: "Simulateur d'éligibilité au PTZ",
    stade: "publie",
    dateEffetPrevue: "2027-04-01",
    application: "offres de prêt émises à partir du 1er avril 2027",
    maj: "2027-01-01",
    sources: [
      {
        libelle: "Sénat, dossier législatif : loi n° 2026-1330 du 30 décembre 2026 de finances pour 2027, parue au Journal officiel n° 305 du 31 décembre 2026",
        url: "https://www.senat.fr/dossier-legislatif/pjlf2027.html",
        type: "officiel",
        date: "2027-01-01",
      },
      {
        libelle:
          "Assemblée nationale, projet de loi de finances pour 2027 en nouvelle lecture : texte sur lequel le gouvernement engage sa responsabilité, article 7 quater (article L. 31-10-2 du code de la construction et de l'habitation)",
        url: "https://www.assemblee-nationale.fr/dyn/docs/DECLANR5L17B3609-N1.raw",
        type: "officiel",
        date: "2026-12-15",
      },
      {
        libelle: "Assemblée nationale, projet de loi de finances pour 2027 en lecture définitive : texte sur lequel le gouvernement engage sa responsabilité",
        url: "https://www.assemblee-nationale.fr/dyn/docs/DECLANR5L17B3663-N0.raw",
        type: "officiel",
        date: "2026-12-17",
      },
      {
        libelle:
          "Assemblée nationale, adoption du projet de loi de finances pour 2027 en lecture définitive après le rejet de deux motions de censure (18 décembre 2026)",
        url: "https://www.assemblee-nationale.fr/dyn/actualites-accueil-hub/adoption-du-plf-2027-apres-le-rejet-de-deux-motions-de-censure-deposees-suite-a-l-engagement-de-la-responsabilite-du-gouvernement-49-al.3-en-lec",
        type: "officiel",
        date: "2026-12-18",
      },
      {
        libelle: "Conseil constitutionnel, décision n° 2026-919 DC du 30 décembre 2026 sur la loi de finances pour 2027",
        url: "https://www.conseil-constitutionnel.fr/decision/2026/2026919DC.htm",
        type: "officiel",
        date: "2026-12-30",
      },
      {
        libelle: "Conseil constitutionnel, affaire n° 2026-919 DC : saisine de plus de soixante sénateurs sur la loi de finances pour 2027 (reçue le 21 décembre 2026)",
        url: "https://www.conseil-constitutionnel.fr/sites/default/files/2026-12/2026919dc_saisinesen_1.pdf",
        type: "officiel",
        date: "2026-12-21",
      },
      {
        libelle: "Service-public.gouv.fr, Prêt à taux zéro : achat d'un logement ancien (fiche F34966, règles en vigueur)",
        url: "https://www.service-public.gouv.fr/particuliers/vosdroits/F34966/1?idFicheParent=F10871",
        type: "officiel",
        date: "2026-09-15",
      },
      {
        libelle: "JeChange, PTZ 2027 : l'ancien avec travaux ouvert aux moins de 35 ans dans les grandes villes à partir du 1er avril",
        url: "https://www.jechange.fr/credit/news/ptz-2027-moins-35-ans-ancien-travaux-grandes-villes-1er-avril",
        type: "media",
        date: "2026-12-22",
      },
    ],
    calendrier: [
      { date: "2026-10-01", libelle: "Dépôt du projet de loi de finances à l'Assemblée nationale" },
      { date: "2026-12-11", libelle: "Nouvelle lecture à l'Assemblée nationale : article 49.3 engagé ; amendement du gouvernement ouvrant le PTZ ancien à toutes les zones pour les moins de 35 ans" },
      { date: "2026-12-16", libelle: "Texte du 49.3 considéré comme adopté en nouvelle lecture ; article 49.3 engagé en lecture définitive" },
      { date: "2026-12-18", libelle: "Motions de censure rejetées : la loi de finances est considérée comme adoptée en lecture définitive, en attente de publication" },
      { date: "2026-12-21", libelle: "Saisine du Conseil constitutionnel (affaire n° 2026-919 DC) : la loi ne peut être publiée qu'après sa décision" },
      { date: "2026-12-30", libelle: "Décision n° 2026-919 DC du Conseil constitutionnel : la loi est validée pour l'essentiel, la mesure sur le PTZ n'est pas censurée" },
      { date: "2026-12-31", libelle: "Publication au Journal officiel de la loi n° 2026-1330 du 30 décembre 2026 de finances pour 2027" },
      { date: "2027-04-01", libelle: "Application prévue aux offres de prêt émises à partir de cette date" },
    ],
    parametres: {
      simulateur: "ptz-ancien",
      // Règles en vigueur : ancien avec travaux en zones B2 et C seulement (art. L. 31-10-2 du CCH)
      actuel: { regles: REGLES_PTZ_ANCIEN_EN_VIGUEUR },
      // Article 7 quater (texte du 49.3) : « La condition de localisation […] ne s'applique pas lorsque chacun des
      // emprunteurs est âgé de moins de trente-cinq ans à la date d'émission de l'offre de prêt. »
      projet: { regles: { zonesAncienTravaux: REGLES_PTZ_ANCIEN_EN_VIGUEUR.zonesAncienTravaux, ageSansConditionDeZone: 35 } },
    },
  },
];

/** Le simulateur affiche l'encadré « un changement est prévu » */
export const encadreActif = (p: Projet) => p.stade !== "en_vigueur" && p.stade !== "abandonne";

/** Une mesure abandonnée depuis plus de 30 jours passe en noindex (et sort du sitemap) */
export function estNoindex(p: Projet, aujourdhui: string): boolean {
  if (p.stade !== "abandonne" || !p.dateStade) return false;
  const jours = (Date.parse(aujourdhui) - Date.parse(p.dateStade)) / 86_400_000;
  return jours > 30;
}
