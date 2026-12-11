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

export type ParametresProjet = ParametresProjetIR;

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
    titre: "Barème de l'impôt 2027 (projet, non en vigueur) : simulez la hausse des tranches",
    titreCourt: "Barème de l'impôt sur le revenu 2027 (+ 2,1 %)",
    resume:
      "Le projet de loi de finances pour 2027 relève de 2,1 % les tranches du barème de l'impôt sur le revenu, le plafond du quotient familial et la décote. Les taux (0, 11, 30, 41 et 45 %) ne changent pas.",
    calculateur: "/pages/impot",
    libelleCalculateur: "Simulateur d'impôt sur le revenu",
    stade: "projet",
    dateEffetPrevue: "2027-01-01",
    application: "impôt payé en 2027 sur les revenus de 2026, si la loi de finances est adoptée en l'état",
    maj: "2026-12-11",
    sources: [
      {
        libelle: "Sénat, projet de loi de finances pour 2027 transmis par l'Assemblée nationale (texte n° 155), article 2",
        url: "https://www.senat.fr/leg/pjl26-155.html",
        type: "officiel",
        date: "2026-11-19",
      },
      {
        libelle: "Sénat, dossier législatif du projet de loi de finances pour 2027",
        url: "https://www.senat.fr/dossier-legislatif/pjlf2027.html",
        type: "officiel",
        date: "2026-12-11",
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
    ],
    parametres: {
      simulateur: "ir",
      actuel: { bareme: baremeIR2026, parametres: PARAMETRES_IR_2026 },
      projet: {
        // Art. 197, I-1 du CGI modifié par l'article 2 du projet
        bareme: [
          { plafond: 11844, taux: 0 },
          { plafond: 30200, taux: 0.11 },
          { plafond: 86353, taux: 0.3 },
          { plafond: 185737, taux: 0.41 },
          { plafond: Number.POSITIVE_INFINITY, taux: 0.45 },
        ],
        parametres: {
          plafondDemiPart: 1845,
          plafondParentIsolePremierEnfant: 4352,
          decote: decote(915, 1513),
          // Art. 1657 du CGI, non modifié par le projet
          seuilRecouvrement: PARAMETRES_IR_2026.seuilRecouvrement,
        },
      },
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
