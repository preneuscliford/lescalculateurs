/**
 * PTZ (pret a taux zero) - verification rapide d'eligibilite au plafond de
 * ressources uniquement. Ne calcule PAS le montant du pret (quotite de
 * financement, plafond de cout d'operation) : cette partie depend aussi du
 * type de logement (collectif/individuel) et n'est pas couverte ici par
 * prudence. Renvoyer vers le simulateur officiel pour le montant exact.
 *
 * Source des plafonds : bareme PTZ 2026 (inchange vs 2025), zone A regroupe
 * A bis et A.
 */

export type ZonePTZ = "A" | "B1" | "B2" | "C";

const PLAFONDS_RESSOURCES: Record<ZonePTZ, number[]> = {
  // index 0 = 1 personne, ..., index 6 = 7 personnes, index 7 = 8 personnes et plus
  A: [49000, 73500, 88200, 102900, 117600, 132300, 147000, 161700],
  B1: [34500, 51750, 62100, 72450, 82800, 93150, 103500, 113850],
  B2: [31500, 47250, 56700, 66150, 75600, 85050, 94500, 103950],
  C: [28500, 42750, 51300, 59850, 68400, 76950, 85500, 94050],
};

export interface PTZEligibiliteData {
  zone: ZonePTZ;
  nombrePersonnes: number;
  revenuFiscalReference: number;
}

export interface PTZEligibiliteResult {
  eligible: boolean;
  plafondApplicable: number;
  ecart: number;
}

export function verifierEligibilitePTZ(data: PTZEligibiliteData): PTZEligibiliteResult {
  const { zone, nombrePersonnes, revenuFiscalReference } = data;
  const index = Math.min(Math.max(1, Math.round(nombrePersonnes)), 8) - 1;
  const plafondApplicable = PLAFONDS_RESSOURCES[zone][index];
  const rfr = Number.isFinite(revenuFiscalReference) ? Math.max(0, revenuFiscalReference) : 0;

  return {
    eligible: rfr <= plafondApplicable,
    plafondApplicable,
    ecart: Math.round((plafondApplicable - rfr) * 100) / 100,
  };
}

/**
 * Condition de localisation du PTZ pour l'achat d'un logement ancien avec travaux
 * (art. L. 31-10-2 du code de la construction et de l'habitation).
 * Règles en vigueur : communes des zones B2 et C, travaux d'au moins 25 % du coût total de
 * l'opération (service-public.gouv.fr, fiche F34966, vérifiée le 15 septembre 2026).
 */
export interface ReglesZonePTZAncien {
  /** Zones où l'achat d'un logement ancien avec travaux ouvre droit au PTZ */
  zonesAncienTravaux: readonly ZonePTZ[];
  /** La condition de zone ne s'applique pas si chacun des emprunteurs a moins de cet âge (null : jamais) */
  ageSansConditionDeZone: number | null;
}

export const REGLES_PTZ_ANCIEN_EN_VIGUEUR: Readonly<ReglesZonePTZAncien> = Object.freeze({
  zonesAncienTravaux: Object.freeze(["B2", "C"] as ZonePTZ[]),
  ageSansConditionDeZone: null,
});

export interface ZonePTZAncienResult {
  /** La commune du logement remplit la condition de localisation */
  zoneAcceptee: boolean;
  /** La condition de zone est écartée par l'âge de tous les emprunteurs */
  parDerogationAge: boolean;
}

/**
 * Condition de localisation d'un achat ancien avec travaux. `ages` : âge de chaque emprunteur
 * à la date d'émission de l'offre de prêt. Les autres conditions (travaux, DPE, première
 * accession, ressources) ne sont pas vérifiées ici.
 */
export function verifierZonePTZAncien(
  zone: ZonePTZ,
  ages: number[],
  regles: Readonly<ReglesZonePTZAncien> = REGLES_PTZ_ANCIEN_EN_VIGUEUR,
): ZonePTZAncienResult {
  const dansLesZones = regles.zonesAncienTravaux.includes(zone);
  const seuil = regles.ageSansConditionDeZone;
  const tousSousLeSeuil = seuil !== null && ages.length > 0 && ages.every((a) => Number.isFinite(a) && a < seuil);
  return { zoneAcceptee: dansLesZones || tousSousLeSeuil, parDerogationAge: !dansLesZones && tousSousLeSeuil };
}

export function formatEuro(value: number): string {
  return Math.round(value).toLocaleString("fr-FR") + " €";
}

export function formatPTZEligibiliteResult(result: PTZEligibiliteResult): {
  statutDisplay: string;
  explicationDisplay: string;
  detailsDisplay: string;
} {
  const statutDisplay = result.eligible ? "Potentiellement éligible" : "Plafond dépassé";

  const explicationDisplay = result.eligible
    ? `Votre revenu fiscal de référence est inférieur au plafond de ${formatEuro(result.plafondApplicable)} pour votre zone et la taille de votre foyer. Vous passez cette première condition du PTZ — le montant exact dépend ensuite du type de logement et du coût de l'opération.`
    : `Votre revenu fiscal de référence dépasse le plafond de ${formatEuro(result.plafondApplicable)} pour votre zone et la taille de votre foyer. Le PTZ n'est a priori pas accessible sur ce critère de ressources.`;

  const detailsDisplay = [
    `• Plafond de ressources applicable : ${formatEuro(result.plafondApplicable)}`,
    `• ${result.eligible ? "Marge sous le plafond" : "Dépassement du plafond"} : ${formatEuro(Math.abs(result.ecart))}`,
  ].join("\n");

  return { statutDisplay, explicationDisplay, detailsDisplay };
}
