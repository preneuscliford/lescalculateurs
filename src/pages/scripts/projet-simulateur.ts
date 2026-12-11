/**
 * Simulateur « règles actuelles / projet » des pages /pages/projets/<slug>.
 * Le formulaire porte l'identifiant de la mesure (data-projet) ; le calcul passe les paramètres
 * du projet au moteur, sans toucher aux barèmes en vigueur.
 */
import { PROJETS } from "../../data/projets";
import { comparerIR } from "../../utils/projetsSimulation";

const euros = (n: number) => `${Math.round(n).toLocaleString("fr-FR")} €`;

function initialiser(): void {
  const form = document.getElementById("form-projet") as HTMLFormElement | null;
  if (!form) return;
  const projet = PROJETS.find((p) => p.id === form.dataset.projet);
  if (!projet || projet.parametres.simulateur !== "ir") return;
  const sortie = (nom: string) => document.querySelector<HTMLElement>(`[data-sortie="${nom}"]`);
  const caseT = form.elements.namedItem("parentIsole") as HTMLInputElement;

  const calculer = () => {
    const donnees = new FormData(form);
    const revenu = Math.max(0, Number(donnees.get("revenu")) || 0);
    const couple = donnees.get("situation") === "couple";
    const enfants = Math.max(0, Math.min(10, Math.floor(Number(donnees.get("enfants")) || 0)));
    caseT.disabled = couple || enfants === 0;
    const r = comparerIR(projet, { revenu, couple, enfants, parentIsole: !caseT.disabled && caseT.checked });
    sortie("actuel")!.textContent = euros(r.actuel.impotNet);
    sortie("projet")!.textContent = euros(r.projet.impotNet);
    const ecart = Math.round(r.ecart);
    sortie("ecart")!.textContent = ecart === 0 ? "0 €" : `${ecart < 0 ? "−" : "+"} ${euros(Math.abs(ecart))}`;
    sortie("parts")!.textContent = `${r.parts.toLocaleString("fr-FR")} part${r.parts > 1 ? "s" : ""} de quotient familial.`;
  };

  form.addEventListener("input", calculer);
  form.addEventListener("change", calculer);
  form.addEventListener("submit", (e) => e.preventDefault());
  calculer();
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initialiser);
else initialiser();
