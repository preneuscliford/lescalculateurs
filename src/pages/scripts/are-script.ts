/**
 * Simulateur ARE (/pages/are) : allocation brute et nette par mois, durée maximale et
 * dégressivité, recalculées à chaque saisie avec le moteur src/utils/areCalculEngine.ts.
 * Paramètres d'URL acceptés (liens des pages de situations) : are-salaire, are-anciennete, are-age.
 */
import { calculerARE, calculerAllocationJournaliere, calculerRetenuesARE } from "../../utils/areCalculEngine";
import { socialBaremes } from "../../data/social-baremes";

const B = socialBaremes.are;
const MOIS = B.calculJournalier.coefficientMensuel;

const form = document.getElementById("are-form") as HTMLFormElement | null;

const euros = (n: number) => `${Math.round(n).toLocaleString("fr-FR")} €`;
const eurosCentimes = (n: number) =>
  `${n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
const moisLisibles = (m: number) => `${m.toLocaleString("fr-FR")} mois`;

function nombre(id: string): number {
  const champ = document.getElementById(id) as HTMLInputElement | null;
  const valeur = Number(String(champ?.value ?? "").replace(",", "."));
  return Number.isFinite(valeur) ? valeur : 0;
}

function ecrire(id: string, texte: string): void {
  const el = document.getElementById(id);
  if (el) el.textContent = texte;
}

function calculer(): void {
  const salaire = Math.max(0, nombre("are-salaire"));
  const mois = Math.max(0, Math.floor(nombre("are-anciennete")));
  const age = Math.min(75, Math.max(16, Math.floor(nombre("are-age")) || 35));
  const rupture = (document.getElementById("are-rupture") as HTMLInputElement | null)?.checked ?? false;
  const degressivite = document.getElementById("are-degressivite");
  degressivite?.classList.add("hidden");

  if (salaire <= 0) {
    ["are-net", "are-montant", "are-duree"].forEach((id) => ecrire(id, "—"));
    ecrire("are-explication", "Indiquez votre salaire mensuel brut moyen.");
    return;
  }

  const r = calculerARE({
    situation: "seul",
    ancienneteEmploi: mois,
    salaireReferent: salaire,
    personnesCharge: 0,
    agePersonne: age,
    ruptureConventionnelle: rupture,
  });

  if (!r.eligible) {
    ["are-net", "are-montant", "are-duree"].forEach((id) => ecrire(id, "—"));
    const fenetre = age >= 55 ? B.reglesEligibilite.fenetreReference55AnsEtPlusMois : B.reglesEligibilite.fenetreReferenceMoins55AnsMois;
    ecrire(
      "are-explication",
      `Pas de droits à l'ARE : il faut avoir travaillé au moins ${B.reglesEligibilite.dureeAffiliationMois} mois au cours des ${fenetre} derniers mois.`,
    );
    return;
  }

  const { sjr, allocationJournaliere } = calculerAllocationJournaliere(salaire);
  const brute = Math.round(allocationJournaliere * 100) / 100;
  const nette = calculerRetenuesARE(brute, sjr).allocationJournaliereNette;

  ecrire("are-net", euros(nette * MOIS));
  ecrire("are-montant", euros(brute * MOIS));
  ecrire("are-duree", moisLisibles(r.durationMax));
  ecrire(
    "are-explication",
    `Salaire journalier de référence : ${eurosCentimes(sjr)}. Allocation : ${eurosCentimes(brute)} brut et ${eurosCentimes(nette)} net par jour, soit ${(Math.round((brute / Math.max(sjr, 0.01)) * 1000) / 10).toLocaleString("fr-FR")} % du SJR.`,
  );

  const D = B.degressivite;
  if (age < D.ageExemption && brute > D.seuilAllocationJournaliere && r.durationMax >= D.moisDebut) {
    const reduite = Math.max(D.plancherAllocationJournaliere, Math.round(brute * (1 - D.coefficientReduction) * 100) / 100);
    const netteReduite = calculerRetenuesARE(reduite, sjr).allocationJournaliereNette;
    if (degressivite) {
      degressivite.textContent = `Dégressivité : à partir du ${D.moisDebut}e mois, l'allocation passe à environ ${euros(netteReduite * MOIS)} net (${euros(reduite * MOIS)} brut) par mois.`;
      degressivite.classList.remove("hidden");
    }
  }
}

function initialiserDepuisUrl(): void {
  const params = new URLSearchParams(window.location.search);
  for (const id of ["are-salaire", "are-anciennete", "are-age"]) {
    const valeur = params.get(id);
    const champ = document.getElementById(id) as HTMLInputElement | null;
    if (valeur !== null && champ) champ.value = valeur;
  }
}

if (form) {
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    calculer();
  });
  form.addEventListener("input", calculer);
  form.addEventListener("change", calculer);

  document.querySelectorAll<HTMLElement>(".quick-value-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const champ = document.getElementById(btn.dataset.fieldId ?? "") as HTMLInputElement | null;
      if (champ && btn.dataset.value !== undefined) {
        champ.value = btn.dataset.value;
        calculer();
      }
    });
  });

  initialiserDepuisUrl();
  calculer();
}
