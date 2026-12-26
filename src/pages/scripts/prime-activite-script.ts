import { calculerPrimeActivite } from "../../utils/primeActiviteCalculEngine";

/**
 * Calculateur de la prime d'activité (/pages/prime-activite) : calcul en direct.
 * Paramètres d'URL acceptés (liens des autres pages) : prime-situation, prime-enfants,
 * prime-revenus-pro, prime-autres-revenus, prime-logement, prime-type-activite.
 */

const form = document.getElementById("prime-form") as HTMLFormElement | null;
const champ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T | null;

const situationSelect = champ<HTMLSelectElement>("prime-situation");
const enfantsInput = champ<HTMLInputElement>("prime-enfants");
const revenusProInput = champ<HTMLInputElement>("prime-revenus-pro");
const revenusConjointInput = champ<HTMLInputElement>("prime-revenus-conjoint");
const isolementInput = champ<HTMLInputElement>("prime-majoration-isolement");
const autresRevenusInput = champ<HTMLInputElement>("prime-autres-revenus");
const logementSelect = champ<HTMLSelectElement>("prime-logement");
const typeActiviteSelect = champ<HTMLSelectElement>("prime-type-activite");

const montantDisplay = champ<HTMLElement>("prime-montant");
const annuelDisplay = champ<HTMLElement>("prime-annuel");
const explDisplay = champ<HTMLElement>("prime-explication");
const detailsContent = champ<HTMLElement>("prime-details-content");

const euros = (n: number, decimales = 0) =>
  `${n.toLocaleString("fr-FR", { minimumFractionDigits: decimales, maximumFractionDigits: decimales })} €`;
const entier = (el: HTMLInputElement | null) => Math.max(0, parseInt(el?.value || "0", 10) || 0);

function initFromURL(): void {
  const params = new URLSearchParams(window.location.search);
  [
    "prime-situation",
    "prime-enfants",
    "prime-revenus-pro",
    "prime-autres-revenus",
    "prime-logement",
    "prime-type-activite",
  ].forEach((id) => {
    const value = params.get(id);
    const input = champ<HTMLInputElement | HTMLSelectElement>(id);
    if (value !== null && input) input.value = value;
  });
}

/** Revenus du conjoint (couple) et majoration pour isolement (parent isolé) */
function majChampsSituation(): void {
  const situation = situationSelect?.value;
  champ("prime-conjoint-bloc")?.classList.toggle("hidden", situation !== "couple");
  champ("prime-isolement-bloc")?.classList.toggle("hidden", situation !== "monoparental");
}

function calculer(): void {
  if (!situationSelect || !logementSelect || !typeActiviteSelect) return;
  majChampsSituation();
  const situation = situationSelect.value;
  const result = calculerPrimeActivite({
    situation,
    enfants: entier(enfantsInput),
    revenusProf: entier(revenusProInput),
    revenusProfConjoint: situation === "couple" ? entier(revenusConjointInput) : 0,
    majorationIsolement: situation === "monoparental" && isolementInput?.checked === true,
    autresRevenus: entier(autresRevenusInput),
    logement: logementSelect.value,
    typeActivite: typeActiviteSelect.value,
  });
  if (!result.success || !montantDisplay || !explDisplay || !detailsContent) return;

  const d = result.details;
  const montant = result.montantEstime;
  montantDisplay.textContent = montant > 0 ? `${euros(montant)} par mois` : "0 €";
  if (annuelDisplay) annuelDisplay.textContent = montant > 0 ? `soit environ ${euros(montant * 12)} par an` : "";

  if (montant > 0) {
    explDisplay.textContent =
      "Montant estimé pour un trimestre de revenus stables. La CAF le fixe pour 3 mois à partir de votre déclaration trimestrielle.";
  } else if (d.montantFinal > 0) {
    explDisplay.textContent = `Le droit calculé (${euros(d.montantFinal, 2)}) est inférieur à 15 € : la prime n'est pas versée.`;
  } else if (entier(revenusProInput) + (situation === "couple" ? entier(revenusConjointInput) : 0) === 0) {
    explDisplay.textContent = "La prime d'activité suppose des revenus d'activité : indiquez votre salaire net.";
  } else {
    explDisplay.textContent =
      "Avec ces revenus, les ressources du foyer dépassent le montant garanti : pas de prime d'activité.";
  }

  const ressources = Math.max(d.montantBase, d.totalRevenusComptabilises);
  const lignes = [
    `Montant forfaitaire du foyer : ${euros(d.montantBase, 2)}`,
    `+ 59,85 % des revenus d'activité : ${euros(d.revenusProfsComptabilises, 2)}`,
    `+ bonification : ${euros(d.bonification, 2)}`,
    `− ressources du foyer : ${euros(ressources, 2)}`,
  ];
  if (d.allocationsFamiliales > 0) lignes.push(`dont allocations familiales : ${euros(d.allocationsFamiliales, 2)}`);
  if (d.forfaitLogement > 0) lignes.push(`dont forfait logement : ${euros(d.forfaitLogement, 2)}`);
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
