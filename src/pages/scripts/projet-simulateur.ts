/**
 * Simulateur « règles actuelles / projet » des pages /pages/projets/<slug>.
 * Le formulaire porte l'identifiant de la mesure (data-projet) ; le calcul passe les paramètres
 * du projet au moteur, sans toucher aux barèmes en vigueur.
 */
import { PROJETS, type Projet } from "../../data/projets";
import { comparerIR, comparerPrimeActivite } from "../../utils/projetsSimulation";

const euros = (n: number) => `${Math.round(n).toLocaleString("fr-FR")} €`;
const eurosCentimes = (n: number) =>
  `${n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
const signe = (n: number, format: (n: number) => string) =>
  Math.round(n * 100) === 0 ? "0 €" : `${n < 0 ? "−" : "+"} ${format(Math.abs(n))}`;
const nombre = (donnees: FormData, nom: string) => Math.max(0, Number(donnees.get(nom)) || 0);
const sortie = (nom: string) => document.querySelector<HTMLElement>(`[data-sortie="${nom}"]`)!;

function calculIR(form: HTMLFormElement, projet: Projet): () => void {
  const caseT = form.elements.namedItem("parentIsole") as HTMLInputElement;
  return () => {
    const donnees = new FormData(form);
    const revenu = nombre(donnees, "revenu");
    const couple = donnees.get("situation") === "couple";
    const enfants = Math.min(10, Math.floor(nombre(donnees, "enfants")));
    caseT.disabled = couple || enfants === 0;
    const r = comparerIR(projet, { revenu, couple, enfants, parentIsole: !caseT.disabled && caseT.checked });
    sortie("actuel").textContent = euros(r.actuel.impotNet);
    sortie("projet").textContent = euros(r.projet.impotNet);
    sortie("ecart").textContent = signe(Math.round(r.ecart), euros);
    sortie("parts").textContent = `${r.parts.toLocaleString("fr-FR")} part${r.parts > 1 ? "s" : ""} de quotient familial.`;
  };
}

function calculPrimeActivite(form: HTMLFormElement, projet: Projet): () => void {
  const champsConjoint = form.querySelectorAll<HTMLElement>("[data-conjoint]");
  return () => {
    const donnees = new FormData(form);
    const couple = donnees.get("situation") === "couple";
    // style.display plutôt que l'attribut hidden : la classe « block » des libellés l'emporterait
    champsConjoint.forEach((c) => (c.style.display = couple ? "" : "none"));
    const r = comparerPrimeActivite(projet, {
      revenus: nombre(donnees, "revenus"),
      partEmployeur: nombre(donnees, "partEmployeur"),
      couple,
      enfants: Math.min(10, Math.floor(nombre(donnees, "enfants"))),
      revenusConjoint: nombre(donnees, "revenusConjoint"),
      partEmployeurConjoint: nombre(donnees, "partEmployeurConjoint"),
      aideLogement: donnees.get("aideLogement") === "on",
    });
    sortie("actuel").textContent = `${eurosCentimes(r.actuel.montantEstime)} / mois`;
    sortie("projet").textContent = `${eurosCentimes(r.projet.montantEstime)} / mois`;
    sortie("ecart").textContent = signe(r.ecart, eurosCentimes);
    sortie("parts").textContent = `Sur un an : ${signe(r.ecart * 12, euros)}.`;
  };
}

function initialiser(): void {
  const form = document.getElementById("form-projet") as HTMLFormElement | null;
  if (!form) return;
  const projet = PROJETS.find((p) => p.id === form.dataset.projet);
  if (!projet) return;
  const calculer =
    projet.parametres.simulateur === "ir"
      ? calculIR(form, projet)
      : projet.parametres.simulateur === "prime-activite"
        ? calculPrimeActivite(form, projet)
        : null;
  if (!calculer) return;

  form.addEventListener("input", calculer);
  form.addEventListener("change", calculer);
  form.addEventListener("submit", (e) => e.preventDefault());
  calculer();
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initialiser);
else initialiser();
