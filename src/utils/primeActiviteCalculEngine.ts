import { socialBaremes } from "../data/social-baremes";

export interface PrimeActiviteCalculData {
  situation: string;
  enfants: number;
  /** Revenus professionnels mensuels du demandeur */
  revenusProf: number;
  /** Revenus professionnels mensuels du conjoint (bonification calculée séparément) */
  revenusProfConjoint?: number;
  autresRevenus: number;
  logement: string;
  typeActivite: string;
  /**
   * Majoration pour isolement : 12 mois sur les 18 mois suivant la séparation, la
   * naissance ou la grossesse, ou jusqu'aux 3 ans du plus jeune enfant (F2882).
   */
  majorationIsolement?: boolean;
  /** Ajoute les allocations familiales (taux plein) aux ressources, par défaut oui */
  inclureAllocationsFamiliales?: boolean;
  /**
   * Part payée chaque mois par l'employeur pour les garanties collectives (complémentaire santé,
   * prévoyance) du demandeur et de son conjoint. Ignorée par les règles en vigueur (R. 844-1 du
   * code de la sécurité sociale) ; utilisée seulement par une simulation de projet.
   */
  partEmployeurGaranties?: number;
  partEmployeurGarantiesConjoint?: number;
}

/** Règles de calcul pouvant être changées par un texte à venir (simulation src/data/projets.ts) */
export interface ReglesPrimeActivite {
  /** La part employeur des garanties collectives compte dans les revenus professionnels */
  partEmployeurGarantiesComptee: boolean;
}

/** Règles en vigueur : la part employeur des garanties collectives est exclue (R. 844-1, II, 1°) */
export const REGLES_PRIME_ACTIVITE_EN_VIGUEUR: Readonly<ReglesPrimeActivite> = Object.freeze({
  partEmployeurGarantiesComptee: false,
});

export interface PrimeActiviteResult {
  success: boolean;
  montantEstime: number;
  eligibilite: string;
  explication: string;
  details: {
    montantBase: number;
    bonification: number;
    majorations: number;
    forfaitLogement: number;
    allocationsFamiliales: number;
    revenusProfsComptabilises: number;
    autresRevenusComptabilises: number;
    totalRevenusComptabilises: number;
    montantFinal: number;
  };
}

const primeBaremes = socialBaremes.primeActivite;

function getPrimeForfait(situation: string, enfants: number, majorationIsolement: boolean): number {
  const nbEnfants = Math.max(0, Math.floor(enfants || 0));

  if (situation === "monoparental" && majorationIsolement) {
    if (nbEnfants <= 0) return primeBaremes.montantForfaitaire.nonMajoree.unePersonne;
    if (nbEnfants === 1) return primeBaremes.montantForfaitaire.majoree.isole1Enfant;
    if (nbEnfants === 2) return primeBaremes.montantForfaitaire.majoree.isole2Enfants;
    if (nbEnfants === 3) return primeBaremes.montantForfaitaire.majoree.isole3Enfants;
    return (
      primeBaremes.montantForfaitaire.majoree.isole4Enfants +
      (nbEnfants - 4) * primeBaremes.montantForfaitaire.majoree.personneSupplementaire
    );
  }

  if (situation === "couple") {
    if (nbEnfants <= 0) return primeBaremes.montantForfaitaire.nonMajoree.coupleOuIsole1Enfant;
    if (nbEnfants === 1)
      return primeBaremes.montantForfaitaire.nonMajoree.couple1EnfantOuIsole2Enfants;
    if (nbEnfants === 2) return primeBaremes.montantForfaitaire.nonMajoree.couple2Enfants;
    if (nbEnfants === 3) return primeBaremes.montantForfaitaire.nonMajoree.couple3Enfants;
    return (
      primeBaremes.montantForfaitaire.nonMajoree.couple3Enfants +
      (nbEnfants - 3) * primeBaremes.montantForfaitaire.nonMajoree.personneSupplementaire
    );
  }

  if (nbEnfants <= 0) return primeBaremes.montantForfaitaire.nonMajoree.unePersonne;
  if (nbEnfants === 1) return primeBaremes.montantForfaitaire.nonMajoree.coupleOuIsole1Enfant;
  if (nbEnfants === 2)
    return primeBaremes.montantForfaitaire.nonMajoree.couple1EnfantOuIsole2Enfants;
  if (nbEnfants === 3) return primeBaremes.montantForfaitaire.nonMajoree.isole3Enfants;
  return (
    primeBaremes.montantForfaitaire.nonMajoree.isole3Enfants +
    (nbEnfants - 3) * primeBaremes.montantForfaitaire.nonMajoree.personneSupplementaire
  );
}

/**
 * Forfait logement : déduit pour un foyer qui touche une aide au logement, hébergé gratuitement ou
 * propriétaire sans prêt en cours (code de la sécurité sociale, art. R844-3). Pas de forfait pour un
 * locataire sans aide au logement (« loue ») ni pour un propriétaire qui rembourse un prêt (« proprio »).
 */
function getHousingForfait(logement: string, situation: string, enfants: number): number {
  if (logement === "loue" || logement === "proprio") return 0;

  const foyerSize = (situation === "couple" ? 2 : 1) + Math.max(0, Math.floor(enfants || 0));
  if (foyerSize <= 1) return primeBaremes.forfaitLogement.unePersonne;
  if (foyerSize === 2) return primeBaremes.forfaitLogement.deuxPersonnes;
  return primeBaremes.forfaitLogement.troisPersonnesOuPlus;
}

/** Allocations familiales au taux plein selon le nombre d'enfants (0 avant 2 enfants) */
export function getAllocationsFamiliales(enfants: number): number {
  const n = Math.max(0, Math.floor(enfants || 0));
  const af = socialBaremes.allocationsFamiliales.tauxPlein;
  if (n < 2) return 0;
  if (n === 2) return af.deuxEnfants;
  return Math.round((af.troisEnfants + (n - 3) * af.parEnfantSupplementaire) * 100) / 100;
}

function getBonification(revenusProf: number): number {
  const revenus = Math.max(0, revenusProf || 0);
  const { seuilDebut, seuilMaximum, montantMaximum } = primeBaremes.bonification;

  if (revenus < seuilDebut) return 0;
  if (revenus >= seuilMaximum) return montantMaximum;

  const ratio = (revenus - seuilDebut) / (seuilMaximum - seuilDebut);
  return Math.round(montantMaximum * ratio * 100) / 100;
}

export function calculerPrimeActivite(
  data: PrimeActiviteCalculData,
  regles: Readonly<ReglesPrimeActivite> = REGLES_PRIME_ACTIVITE_EN_VIGUEUR,
): PrimeActiviteResult {
  if (!data.situation || !data.logement || !data.typeActivite) {
    return {
      success: false,
      montantEstime: 0,
      eligibilite: "Donnees incompletes",
      explication: "Veuillez remplir tous les champs obligatoires.",
      details: {
        montantBase: 0,
        bonification: 0,
        majorations: 0,
        forfaitLogement: 0,
        allocationsFamiliales: 0,
        revenusProfsComptabilises: 0,
        autresRevenusComptabilises: 0,
        totalRevenusComptabilises: 0,
        montantFinal: 0,
      },
    };
  }

  if ((data.revenusProf || 0) + (data.situation === "couple" ? data.revenusProfConjoint || 0 : 0) <= 0) {
    return {
      success: true,
      montantEstime: 0,
      eligibilite: "Non eligible",
      explication:
        "La Prime d'activite concerne les personnes qui exercent une activite professionnelle et declarent un revenu d'activite.",
      details: {
        montantBase: 0,
        bonification: 0,
        majorations: 0,
        forfaitLogement: 0,
        allocationsFamiliales: 0,
        revenusProfsComptabilises: 0,
        autresRevenusComptabilises: Math.round(data.autresRevenus * 100) / 100,
        totalRevenusComptabilises: Math.round(data.autresRevenus * 100) / 100,
        montantFinal: 0,
      },
    };
  }

  const montantBase = getPrimeForfait(
    data.situation,
    data.enfants,
    data.majorationIsolement === true,
  );
  const partEmployeur = (montant?: number) =>
    regles.partEmployeurGarantiesComptee ? Math.max(0, montant || 0) : 0;
  const revenusDemandeur = Math.max(0, data.revenusProf || 0) + partEmployeur(data.partEmployeurGaranties);
  const revenusConjoint =
    data.situation === "couple"
      ? Math.max(0, data.revenusProfConjoint || 0) + partEmployeur(data.partEmployeurGarantiesConjoint)
      : 0;
  const revenusProfFoyer = revenusDemandeur + revenusConjoint;
  // Bonification individuelle : une par membre du foyer qui travaille (F2882)
  const bonification =
    Math.round((getBonification(revenusDemandeur) + getBonification(revenusConjoint)) * 100) / 100;
  const forfaitLogement = getHousingForfait(data.logement, data.situation, data.enfants);
  const allocationsFamiliales =
    data.inclureAllocationsFamiliales === false ? 0 : getAllocationsFamiliales(data.enfants);
  const revenusProfsComptabilises = revenusProfFoyer * primeBaremes.revenusProfessionnelsPrisEnCompte;
  const autresRevenusComptabilises = Math.max(0, data.autresRevenus || 0);
  const totalRevenusComptabilises =
    revenusProfFoyer + autresRevenusComptabilises + allocationsFamiliales + forfaitLogement;
  // Les ressources du foyer sont reputees au moins egales au montant forfaitaire
  // (DREES, fiche "La prime d'activite").
  const ressourcesRetenues = Math.max(montantBase, totalRevenusComptabilises);

  let montantFinal =
    montantBase + bonification + revenusProfsComptabilises - ressourcesRetenues;
  montantFinal = Math.max(0, Math.round(montantFinal * 100) / 100);

  let eligibilite = "Probablement eligible";
  let explication =
    "Cette estimation repose sur le forfait foyer 2026, la bonification individuelle et les revenus declares. La CAF confirmera le montant final a partir de votre declaration trimestrielle.";

  if (montantFinal === 0) {
    eligibilite = "Non eligible";
    explication =
      "Avec les revenus renseignes, le droit estime a la Prime d'activite est nul ou trop faible. Le resultat peut evoluer en cas de changement de revenus, de foyer ou de logement.";
  } else if (montantFinal < primeBaremes.montantMinimumVerse) {
    eligibilite = "Montant trop faible pour versement";
    explication = `Le droit theorique existe, mais la Prime d'activite n'est versee qu'a partir de ${primeBaremes.montantMinimumVerse} EUR par mois.`;
    montantFinal = 0;
  }

  return {
    success: true,
    montantEstime: montantFinal,
    eligibilite,
    explication,
    details: {
      montantBase: Math.round(montantBase * 100) / 100,
      bonification,
      majorations: Math.max(
        0,
        Math.round((montantBase - primeBaremes.montantForfaitaire.nonMajoree.unePersonne) * 100) /
          100,
      ),
      forfaitLogement: Math.round(forfaitLogement * 100) / 100,
      allocationsFamiliales,
      revenusProfsComptabilises: Math.round(revenusProfsComptabilises * 100) / 100,
      autresRevenusComptabilises: Math.round(autresRevenusComptabilises * 100) / 100,
      totalRevenusComptabilises: Math.round(totalRevenusComptabilises * 100) / 100,
      montantFinal,
    },
  };
}

export function formatPrimeActiviteResult(result: PrimeActiviteResult): {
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
    result.montantEstime > 0 ? `${formatMonnaie(result.montantEstime)} / mois` : "Non eligible";

  const detailsDisplay = `
    • Montant forfaitaire : ${formatMonnaie(result.details.montantBase)}
    ${result.details.bonification > 0 ? `• Bonification : +${formatMonnaie(result.details.bonification)}` : ""}
    ${result.details.revenusProfsComptabilises > 0 ? `• 59,85 % des revenus d'activité : +${formatMonnaie(result.details.revenusProfsComptabilises)}` : ""}
    • Ressources du foyer retenues : -${formatMonnaie(Math.max(result.details.montantBase, result.details.totalRevenusComptabilises))}
    ${result.details.allocationsFamiliales > 0 ? `  dont allocations familiales (taux plein) : ${formatMonnaie(result.details.allocationsFamiliales)}` : ""}
    ${result.details.forfaitLogement > 0 ? `  dont forfait logement : ${formatMonnaie(result.details.forfaitLogement)}` : ""}
    • = Montant estimé : ${formatMonnaie(result.details.montantFinal)}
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
