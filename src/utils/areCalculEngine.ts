import { socialBaremes } from "../data/social-baremes";
import { TAUX_SALARIAL } from "./salaireCalculEngine";

const TAUX_COTISATIONS_NON_CADRE = TAUX_SALARIAL.non_cadre;

export interface AREData {
  situation: "seul" | "couple" | "parent";
  ancienneteEmploi: number;
  salaireReferent: number;
  personnesCharge: number;
  agePersonne: number;
  /** Fin de contrat par rupture conventionnelle (durées réduites depuis le 01/09/2026) */
  ruptureConventionnelle?: boolean;
  /** Date de fin du contrat : détermine le régime applicable à la rupture conventionnelle */
  dateFinContrat?: Date;
}

export interface AREResult {
  eligible: boolean;
  montantEstime: number;
  durationMax: number;
  explication: string;
  details: {
    tauxRemplacement: number;
    montantMinimum: number;
    montantMaximum: number;
  };
}

const areBaremes = socialBaremes.are;

function getReferenceWindow(agePersonne: number): number {
  return agePersonne >= 55
    ? areBaremes.reglesEligibilite.fenetreReference55AnsEtPlusMois
    : areBaremes.reglesEligibilite.fenetreReferenceMoins55AnsMois;
}

function isRuptureConventionnelleReduite(data: AREData): boolean {
  if (!data.ruptureConventionnelle) return false;
  const dateEffet = new Date(`${areBaremes.ruptureConventionnelle.dateEffet}T00:00:00Z`);
  return !data.dateFinContrat || data.dateFinContrat >= dateEffet;
}

function getDurationCapDays(data: { agePersonne: number; ruptureConventionnelle?: boolean; dateFinContrat?: Date }): number {
  const durees = isRuptureConventionnelleReduite(data as AREData)
    ? areBaremes.ruptureConventionnelle.dureeMaximaleJours
    : areBaremes.dureeMaximaleJours;
  if (data.agePersonne >= 57) return durees.aPartirDe57Ans;
  if (data.agePersonne >= 55) return durees.de55a56Ans;
  return durees.moinsDe55Ans;
}

export interface DureeIndemnisationData {
  /** Jours calendaires du 1er jour du 1er contrat de la période de référence à la fin du contrat */
  joursCalendaires: number;
  /** Jours sans contrat compris dans cette période (retenus dans la limite de 70 % des jours travaillés) */
  joursNonTravailles?: number;
  agePersonne: number;
  ruptureConventionnelle?: boolean;
  dateFinContrat?: Date;
}

export interface DureeIndemnisationResult {
  jours: number;
  joursAvantCoefficient: number;
  coefficientApplique: boolean;
  plancherApplique: boolean;
  plafondJours: number;
  plafondApplique: boolean;
}

/**
 * Durée d'indemnisation en jours (Unédic, fiche « Durée d'indemnisation ») : jours calendaires
 * de la période de référence, jours non travaillés limités à 70 % des jours travaillés,
 * coefficient 0,75 (fins de contrat depuis le 01/02/2023), minimum 182 jours, plafond selon
 * l'âge à la fin du contrat (et rupture conventionnelle depuis le 01/09/2026). Métropole
 * uniquement : le coefficient ne s'applique pas outre-mer.
 */
export function calculerDureeIndemnisation(data: DureeIndemnisationData): DureeIndemnisationResult {
  const D = areBaremes.dureeIndemnisation;
  const calendaires = Math.max(0, Math.floor(data.joursCalendaires || 0));
  const nonTravailles = Math.min(calendaires, Math.max(0, Math.floor(data.joursNonTravailles || 0)));
  const travailles = calendaires - nonTravailles;
  // (arrondi préalable au millième : 330 × 0,7 vaut 230,999… en virgule flottante)
  const maxNonTravailles = Math.floor(Math.round(travailles * D.ratioJoursNonTravaillesMax * 1000) / 1000);
  const joursAvantCoefficient = travailles + Math.min(nonTravailles, maxNonTravailles);
  const coefficientApplique =
    !data.dateFinContrat || data.dateFinContrat >= new Date(`${D.dateEffetCoefficient}T00:00:00Z`);
  const apresCoefficient = coefficientApplique ? Math.round(joursAvantCoefficient * D.coefficient) : joursAvantCoefficient;
  const plafondJours = getDurationCapDays(data);
  const plancherApplique = apresCoefficient < D.dureeMinimaleJours;
  const plafondApplique = apresCoefficient > plafondJours;
  const jours = Math.min(plafondJours, Math.max(D.dureeMinimaleJours, apresCoefficient));
  return { jours, joursAvantCoefficient, coefficientApplique, plancherApplique, plafondJours, plafondApplique };
}

/** Allocation journalière brute (formule France Travail), avant dégressivité */
export function calculerAllocationJournaliere(salaireMensuelBrut: number): { sjr: number; allocationJournaliere: number } {
  const salaireMensuel = Math.max(0, salaireMensuelBrut || 0);
  const sjr = (salaireMensuel * 12) / 365;
  const C = areBaremes.calculJournalier;
  const formule = Math.max(sjr * C.tauxOption1 + C.partFixe, sjr * C.tauxOption2);
  const allocationJournaliere = Math.min(Math.max(formule, C.minimumJournalier), sjr * C.plafondPourcentageSjr);
  return { sjr, allocationJournaliere };
}

const centimes = (n: number) => Math.round(n * 100) / 100;

export interface RetenuesARE {
  retraiteComplementaire: number;
  csg: number;
  crds: number;
  allocationJournaliereNette: number;
}

/**
 * Allocation journalière nette (Unédic, « Retenues sociales sur les allocations ») : 3 % du SJR
 * pour la retraite complémentaire sans descendre sous 32,13 €, puis CSG 6,2 % et CRDS 0,5 % sur
 * 98,25 % du montant restant, à partir de 61 € brut et sans descendre sous ce seuil.
 * CSG au taux plein (personne imposable), métropole hors Alsace-Moselle.
 */
export function calculerRetenuesARE(allocationJournaliere: number, sjr: number): RetenuesARE {
  const R = areBaremes.retenues;
  const brute = centimes(allocationJournaliere);
  const retraiteComplementaire = centimes(Math.min(sjr * R.tauxRetraiteComplementaireSjr, Math.max(0, brute - R.seuilRetraiteComplementaire)));
  let reste = centimes(brute - retraiteComplementaire);
  let csg = 0;
  let crds = 0;
  if (brute >= R.seuilCsgCrds) {
    const assiette = centimes(reste * R.assietteCsgCrds);
    csg = centimes(Math.min(assiette * R.tauxCsg, Math.max(0, reste - R.seuilCsgCrds)));
    reste = centimes(reste - csg);
    crds = centimes(Math.min(assiette * R.tauxCrds, Math.max(0, reste - R.seuilCsgCrds)));
    reste = centimes(reste - crds);
  }
  return { retraiteComplementaire, csg, crds, allocationJournaliereNette: reste };
}

export interface ChomageSelonSalaireData {
  /** Salaire mensuel net avant impôt (salarié non cadre, temps plein ou partiel, sans interruption) */
  salaireNet: number;
}

export interface ChomageSelonSalaireResult {
  salaireBrut: number;
  sjr: number;
  allocationJournaliereBrute: number;
  retraiteComplementaire: number;
  csg: number;
  crds: number;
  allocationJournaliereNette: number;
  /** Mois moyen de 30,42 jours */
  mensuelBrut: number;
  mensuelNet: number;
  /** Allocation nette ÷ salaire net, en % */
  tauxRemplacementNet: number;
}

/**
 * ARE brute et nette pour un salaire mensuel net constant sur toute la période de référence :
 * brut = net ÷ (1 − 20,84 %) (cotisations salariales non cadre, comme le simulateur de salaire),
 * SJR = brut × 12 ÷ 365, formule France Travail puis retenues sociales.
 */
export function calculerChomageSelonSalaire(data: ChomageSelonSalaireData): ChomageSelonSalaireResult {
  const salaireNet = Math.max(0, Number(data.salaireNet) || 0);
  const salaireBrut = centimes(salaireNet / (1 - TAUX_COTISATIONS_NON_CADRE));
  const { sjr, allocationJournaliere } = calculerAllocationJournaliere(salaireBrut);
  const brute = centimes(allocationJournaliere);
  const r = calculerRetenuesARE(brute, sjr);
  const mois = areBaremes.calculJournalier.coefficientMensuel;
  const mensuelNet = centimes(r.allocationJournaliereNette * mois);
  return {
    salaireBrut,
    sjr: centimes(sjr),
    allocationJournaliereBrute: brute,
    ...r,
    mensuelBrut: centimes(brute * mois),
    mensuelNet,
    tauxRemplacementNet: salaireNet > 0 ? Math.round((mensuelNet / salaireNet) * 1000) / 10 : 0,
  };
}

/** Salaire mensuel brut au-delà duquel l'allocation est soumise à la dégressivité (moins de 55 ans) */
export function salaireBrutSeuilDegressivite(): number {
  const C = areBaremes.calculJournalier;
  return (areBaremes.degressivite.seuilAllocationJournaliere / C.tauxOption2) * (365 / 12);
}

export function calculerARE(data: AREData): AREResult {
  const minAnciennete = areBaremes.reglesEligibilite.dureeAffiliationMois;
  const referenceWindow = getReferenceWindow(data.agePersonne);

  if (data.ancienneteEmploi < minAnciennete) {
    return {
      eligible: false,
      montantEstime: 0,
      durationMax: 0,
      explication: `Pour ouvrir des droits a l'ARE, il faut avoir travaille au moins ${minAnciennete} mois sur les ${referenceWindow} derniers mois.`,
      details: {
        tauxRemplacement: 0,
        montantMinimum: 0,
        montantMaximum: 0,
      },
    };
  }

  const { sjr, allocationJournaliere } = calculerAllocationJournaliere(data.salaireReferent);

  const montantMensuelBrut =
    Math.round(allocationJournaliere * areBaremes.calculJournalier.coefficientMensuel * 100) / 100;

  // Durée : ancienneté (en mois) limitée à la période de référence (24 mois, 36 mois à partir de
  // 55 ans), convertie en jours calendaires, sans jour non travaillé
  const moisRetenus = Math.min(Math.max(0, data.ancienneteEmploi), referenceWindow);
  const duree = calculerDureeIndemnisation({
    joursCalendaires: Math.round(moisRetenus * 30.42),
    agePersonne: data.agePersonne,
    ruptureConventionnelle: data.ruptureConventionnelle,
    dateFinContrat: data.dateFinContrat,
  });
  // Arrondi au demi-mois (ex. 685 jours = 22,5 mois, 624 jours = 20,5 mois)
  const durationMax = Math.max(1, Math.round((duree.jours / 30.42) * 2) / 2);

  return {
    eligible: true,
    montantEstime: montantMensuelBrut,
    durationMax,
    explication: `Cette estimation applique la formule officielle France Travail sur votre salaire journalier de reference, avec une duree maximale d'environ ${durationMax} mois selon votre anciennete et votre age.`,
    details: {
      tauxRemplacement: Math.round((allocationJournaliere / Math.max(sjr, 1)) * 10000) / 10000,
      montantMinimum: Math.round(
        areBaremes.calculJournalier.minimumJournalier *
          areBaremes.calculJournalier.coefficientMensuel,
      ),
      montantMaximum: Math.round(
        sjr *
          areBaremes.calculJournalier.plafondPourcentageSjr *
          areBaremes.calculJournalier.coefficientMensuel,
      ),
    },
  };
}

export function formatAREResult(result: AREResult): {
  montantDisplay: string;
  explDisplay: string;
  detailsDisplay: string;
} {
  const formatMonnaie = (montant: number) => {
    return (
      montant.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) +
      " EUR"
    );
  };

  const montantDisplay =
    result.eligible && result.montantEstime > 0
      ? `${formatMonnaie(result.montantEstime)} / mois`
      : "Non eligible";

  const detailsDisplay = `
    • Taux de remplacement : ${(result.details.tauxRemplacement * 100).toFixed(1)}%
    • Durée maximum : ${result.durationMax} mois
    • = Montant mensuel estimé : ${formatMonnaie(result.montantEstime)}
  `
    .trim()
    .split("\n")
    .filter((l) => l.trim())
    .join("\n");

  return {
    montantDisplay,
    explDisplay: result.explication,
    detailsDisplay,
  };
}
