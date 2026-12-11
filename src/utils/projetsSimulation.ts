/**
 * Simulation « règles actuelles / projet » d'une mesure du registre src/data/projets.ts.
 * Le moteur reçoit les paramètres du projet en argument : les barèmes en vigueur ne sont jamais modifiés.
 */
import { calculerIR, type IRResult } from "./irCalculEngine";
import type { Projet } from "../data/projets";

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
  const { actuel, projet } = p.parametres;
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
