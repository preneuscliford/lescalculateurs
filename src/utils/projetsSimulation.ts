/**
 * Simulation « règles actuelles / projet » d'une mesure du registre src/data/projets.ts.
 * Le moteur reçoit les paramètres du projet en argument : les barèmes en vigueur ne sont jamais modifiés.
 */
import { calculerIR, type IRResult } from "./irCalculEngine";
import { calculerPrimeActivite, type PrimeActiviteResult } from "./primeActiviteCalculEngine";
import type { ParametresProjet, Projet } from "../data/projets";

/** Paramètres d'un projet pour un simulateur donné (erreur si la mesure concerne un autre simulateur) */
function parametresDe<S extends ParametresProjet["simulateur"]>(p: Projet, simulateur: S): Extract<ParametresProjet, { simulateur: S }> {
  if (p.parametres.simulateur !== simulateur) throw new Error(`La mesure ${p.id} ne concerne pas le simulateur ${simulateur}`);
  return p.parametres as Extract<ParametresProjet, { simulateur: S }>;
}

export interface SituationIR {
  /** Revenu net imposable du foyer (après l'abattement de 10 % sur les salaires) */
  revenu: number;
  couple: boolean;
  enfants: number;
  /** Parent qui vit seul avec ses enfants (case T) */
  parentIsole?: boolean;
}

/** Parts du foyer : 1 ou 2, + 0,5 pour chacun des deux premiers enfants, + 1 à partir du troisième, + 0,5 (case T) */
export function partsFiscales(s: SituationIR): number {
  const enfants = Math.max(0, Math.floor(s.enfants));
  const base = s.couple ? 2 : 1;
  const pourEnfants = Math.min(enfants, 2) * 0.5 + Math.max(0, enfants - 2);
  const caseT = !s.couple && s.parentIsole === true && enfants > 0 ? 0.5 : 0;
  return base + pourEnfants + caseT;
}

export interface ComparaisonIR {
  parts: number;
  actuel: IRResult;
  projet: IRResult;
  /** Projet − actuel (négatif : l'impôt baisse) */
  ecart: number;
}

export function comparerIR(p: Projet, s: SituationIR): ComparaisonIR {
  const { actuel, projet } = parametresDe(p, "ir");
  const entree = {
    revenu: s.revenu,
    parts: partsFiscales(s),
    couple: s.couple,
    parentIsole: !s.couple && s.parentIsole === true && s.enfants > 0,
  };
  const a = calculerIR(entree, actuel.bareme, actuel.parametres);
  const b = calculerIR(entree, projet.bareme, projet.parametres);
  return { parts: entree.parts, actuel: a, projet: b, ecart: b.impotNet - a.impotNet };
}

export interface SituationPrimeActivite {
  /** Salaire net mensuel du demandeur */
  revenus: number;
  /** Part payée chaque mois par l'employeur du demandeur pour la mutuelle et la prévoyance collectives */
  partEmployeur: number;
  couple: boolean;
  enfants: number;
  /** Salaire net mensuel du conjoint et part de son employeur (couple) */
  revenusConjoint?: number;
  partEmployeurConjoint?: number;
  /** Locataire avec aide au logement (forfait logement déduit) ou sans */
  aideLogement: boolean;
}

export interface ComparaisonPrimeActivite {
  actuel: PrimeActiviteResult;
  projet: PrimeActiviteResult;
  /** Projet − actuel, par mois (négatif : la prime baisse) */
  ecart: number;
}

export function comparerPrimeActivite(p: Projet, s: SituationPrimeActivite): ComparaisonPrimeActivite {
  const { actuel, projet } = parametresDe(p, "prime-activite");
  const donnees = {
    situation: s.couple ? "couple" : s.enfants > 0 ? "monoparental" : "seul",
    enfants: Math.max(0, Math.floor(s.enfants)),
    revenusProf: Math.max(0, s.revenus),
    revenusProfConjoint: s.couple ? Math.max(0, s.revenusConjoint ?? 0) : 0,
    autresRevenus: 0,
    logement: s.aideLogement ? "aide-logement" : "loue",
    typeActivite: "salarie",
    partEmployeurGaranties: Math.max(0, s.partEmployeur),
    partEmployeurGarantiesConjoint: s.couple ? Math.max(0, s.partEmployeurConjoint ?? 0) : 0,
  };
  const a = calculerPrimeActivite(donnees, actuel.regles);
  const b = calculerPrimeActivite(donnees, projet.regles);
  return { actuel: a, projet: b, ecart: Math.round((b.montantEstime - a.montantEstime) * 100) / 100 };
}
