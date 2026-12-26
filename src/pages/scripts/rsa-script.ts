import { calculerRSA } from "../../utils/rsaCalculEngine";
import { getAllocationsFamiliales } from "../../utils/primeActiviteCalculEngine";

/**
 * Calculateur du RSA (/pages/rsa) : calcul en direct.
 * Paramètres d'URL acceptés (liens des autres pages) : rsa-situation, rsa-enfants, rsa-revenus,
 * rsa-logement, rsa-activite.
 */

const form = document.getElementById("rsa-form") as HTMLFormElement | null;
const champ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T | null;

const situationSelect = champ<HTMLSelectElement>("rsa-situation");
const enfantsInput = champ<HTMLInputElement>("rsa-enfants");
const revenusInput = champ<HTMLInputElement>("rsa-revenus");
const isolementInput = champ<HTMLInputElement>("rsa-majoration-isolement");
const logementSelect = champ<HTMLSelectElement>("rsa-logement");
const activiteSelect = champ<HTMLSelectElement>("rsa-activite");

const montantDisplay = champ<HTMLElement>("rsa-montant");
const explDisplay = champ<HTMLElement>("rsa-explication");
const detailsContent = champ<HTMLElement>("rsa-details-content");

const euros = (n: number) => `${n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
const entier = (el: HTMLInputElement | null) => Math.max(0, parseInt(el?.value || "0", 10) || 0);

function initFromURL(): void {
  const params = new URLSearchParams(window.location.search);
  ["rsa-situation", "rsa-enfants", "rsa-revenus", "rsa-logement", "rsa-activite"].forEach((id) => {
    const value = params.get(id);
    const input = champ<HTMLInputElement | HTMLSelectElement>(id);
    if (value !== null && input) input.value = value;
  });
}

function calculer(): void {
  if (!situationSelect || !logementSelect || !activiteSelect) return;
  const situation = situationSelect.value;
  const enfants = entier(enfantsInput);
  champ("rsa-isolement-bloc")?.classList.toggle("hidden", situation !== "monoparental");

  // Les allocations familiales (à partir de 2 enfants) comptent dans les ressources du RSA
  const allocationsFamiliales = getAllocationsFamiliales(enfants);
  const result = calculerRSA({
    situation,
    enfants,
    revenus: entier(revenusInput),
    logement: logementSelect.value,
    activite: activiteSelect.value,
    majorationIsolement: situation === "monoparental" && isolementInput?.checked === true,
    prestationsFamiliales: allocationsFamiliales,
  });
  if (!result.success || !montantDisplay || !explDisplay || !detailsContent) return;

  const d = result.details;
  montantDisplay.textContent = result.montantEstime > 0 ? `${euros(result.montantEstime)} par mois` : "0 €";

  if (result.montantEstime > 0) {
    explDisplay.textContent =
      "Montant estimé pour 3 mois de ressources stables. La CAF le fixe pour 3 mois à partir de votre déclaration trimestrielle.";
  } else if (d.montantFinal === 0 && d.montantBase - d.revenusPris - allocationsFamiliales - d.forfaitLogement > 0) {
    explDisplay.textContent = "Le montant calculé est trop faible pour être versé.";
  } else {
    explDisplay.textContent = "Avec ces ressources, le foyer dépasse le montant forfaitaire : pas de RSA.";
  }

  const lignes = [`Montant forfaitaire du foyer : ${euros(d.montantBase)}`];
  if (d.revenusPris > 0) lignes.push(`− revenus du foyer : ${euros(d.revenusPris)}`);
  if (allocationsFamiliales > 0) lignes.push(`− allocations familiales : ${euros(allocationsFamiliales)}`);
  if (d.forfaitLogement > 0) lignes.push(`− forfait logement : ${euros(d.forfaitLogement)}`);
  detailsContent.innerHTML = lignes.map((l) => `<div>${l}</div>`).join("");
}

form?.addEventListener("submit", (e) => {
  e.preventDefault();
  calculer();
});
form?.addEventListener("input", calculer);
form?.addEventListener("change", calculer);

document.querySelectorAll<HTMLElement>(".quick-value-btn").forEach((btn) => {
  btn.addEventListener("click", (e) => {
    e.preventDefault();
    const input = champ<HTMLInputElement>(btn.dataset.fieldId || "");
    if (input && btn.dataset.value !== undefined) {
      input.value = btn.dataset.value;
      calculer();
    }
  });
});

initFromURL();
calculer();
