/**
 * Date affichée en haut de chaque page : celle du barème que la page utilise.
 *
 * Une seule ligne par page, injectée au build (plugin lc-last-updated de vite.config.ts) :
 *   « 📅 Barème APL en vigueur depuis le 1er octobre 2026 · vérifié le 18 octobre 2026 · Historique »
 * Toutes les autres dates écrites à la main dans les pages (« Dernière modification », « Vérifié le »,
 * « Mise à jour 12/10 »…) sont retirées au build : la ligne du haut est la seule date de la page.
 *
 * Pour dater une vérification : mettre à jour `verifieLe` du barème ci-dessous (AAAA-MM-JJ), seulement
 * après avoir contrôlé les montants sur la source officielle. Sans date connue, `verifieLe` vaut null et
 * la ligne n'affiche que la date d'effet du barème.
 */
import { socialBaremes } from "../data/social-baremes";
import { baremes } from "../data/baremes";

export type CleBareme =
  | "apl"
  | "rsa"
  | "primeActivite"
  | "aah"
  | "asf"
  | "allocationsFamiliales"
  | "are"
  | "smic"
  | "impot"
  | "notaire"
  | "taxeFonciere"
  | "ik"
  | "ptz"
  | "retraite";

export interface DateBareme {
  /** Nom court (« APL », « RSA », « de l'impôt »…) */
  libelle: string;
  /** Date d'effet des montants (AAAA-MM-JJ), lue dans le barème quand il la porte */
  dateEffet?: string;
  /** À défaut de date d'effet : intitulé complet du barème (« Barème de l'impôt 2026 (revenus 2025) ») */
  periode?: string;
  /** Dernière vérification des montants sur la source officielle (AAAA-MM-JJ), null si inconnue */
  verifieLe: string | null;
}

/** Audit de contrôle du 18 octobre 2026 (src/data/site-update.json) : APL, RSA, prime d'activité, AAH, ASF, allocations familiales, impôt, DMTO, chômage */
const AUDIT_18_OCTOBRE_2026 = "2026-10-18";

export const DATES_BAREMES: Record<CleBareme, DateBareme> = {
  apl: { libelle: "APL", dateEffet: socialBaremes.apl.dateEffet, verifieLe: AUDIT_18_OCTOBRE_2026 },
  rsa: { libelle: "RSA", dateEffet: socialBaremes.rsa.dateEffet, verifieLe: AUDIT_18_OCTOBRE_2026 },
  primeActivite: { libelle: "prime d'activité", dateEffet: socialBaremes.primeActivite.dateEffet, verifieLe: AUDIT_18_OCTOBRE_2026 },
  // Décret n° 2026-229 du 30 mars 2026 : allocations dues au titre d'avril 2026 (aahCalculEngine.ts)
  aah: { libelle: "AAH", dateEffet: "2026-04-01", verifieLe: AUDIT_18_OCTOBRE_2026 },
  asf: { libelle: "ASF", dateEffet: socialBaremes.asf.dateEffet, verifieLe: AUDIT_18_OCTOBRE_2026 },
  allocationsFamiliales: { libelle: "allocations familiales", dateEffet: socialBaremes.allocationsFamiliales.dateEffet, verifieLe: AUDIT_18_OCTOBRE_2026 },
  are: { libelle: "chômage (ARE)", dateEffet: socialBaremes.are.dateEffet, verifieLe: AUDIT_18_OCTOBRE_2026 },
  // baremes.ts : « Verifie le 11/12/2026 » (revalorisation du 1er décembre 2026)
  smic: { libelle: "SMIC", dateEffet: baremes.smic.dateEffet, verifieLe: "2026-12-11" },
  impot: { libelle: "de l'impôt", periode: "Barème de l'impôt 2026 (revenus 2025)", verifieLe: AUDIT_18_OCTOBRE_2026 },
  // notaire.baremes.2026.js : relèvement des DMTO au 1er juin 2026
  notaire: { libelle: "des frais de notaire", dateEffet: "2026-06-01", verifieLe: AUDIT_18_OCTOBRE_2026 },
  // taxeFonciereCalculEngine.ts : règles vérifiées les 13 et 15 octobre 2026 (on retient la plus ancienne)
  taxeFonciere: { libelle: "de la taxe foncière", periode: "Règles de la taxe foncière 2026", verifieLe: "2026-10-13" },
  ik: { libelle: "kilométrique", periode: "Barème kilométrique 2026", verifieLe: null },
  ptz: { libelle: "du PTZ", periode: "Plafonds du PTZ 2026", verifieLe: null },
  // retraiteCalculEngine.ts : suspension de la réforme de 2023 (LFSS 2026), effet au 1er septembre 2026
  retraite: { libelle: "retraite", dateEffet: "2026-09-01", verifieLe: null },
};

/**
 * Pages → barèmes, par préfixe de chemin sous src/pages (ou public/ pour /scenarios).
 * Le premier préfixe qui correspond l'emporte : les plus précis d'abord.
 */
const PAGES_BAREMES: [string, CleBareme[]][] = [
  ["projets", []],
  ["aides/combien-touche", ["rsa", "primeActivite", "apl", "allocationsFamiliales"]],
  ["aides/cumul-aides-rsa-apl-prime-activite", ["rsa", "primeActivite", "apl"]],
  ["aide/allocation-logement-simulation", ["apl"]],
  ["aide/aide-logement-proprietaire", ["apl"]],
  ["aide/aides-etudiants", ["apl"]],
  ["aide/aides-retraites", ["retraite"]],
  ["aide", ["rsa", "primeActivite", "apl", "allocationsFamiliales"]],
  ["simulateurs/aides-apres-perte-emploi", ["are", "rsa", "apl"]],
  ["simulateurs/quelles-aides-fin-de-droits-chomage", ["are", "rsa", "apl"]],
  ["simulateurs/quelles-aides-sans-revenu", ["rsa", "apl"]],
  ["simulateurs/quelles-aides-couple-sans-revenu", ["rsa", "apl"]],
  ["simulateurs/quelle-aide-selon-mon-profil", ["rsa", "primeActivite", "apl"]],
  ["rsa-apl-combines", ["rsa", "apl"]],
  ["rsa-vs-smic", ["rsa", "smic"]],
  ["perte-emploi-are-rsa", ["are", "rsa"]],
  ["combien-apl-loyer", ["apl"]],
  ["guides/comment-calculer-son-rsa", ["rsa"]],
  ["apl", ["apl"]],
  ["rsa", ["rsa"]],
  ["prime-activite", ["primeActivite"]],
  ["scenarios", ["primeActivite"]],
  ["actualites/prime-activite", ["primeActivite"]],
  ["aah", ["aah"]],
  ["asf", ["asf"]],
  ["allocation-familiale", ["allocationsFamiliales"]],
  ["are", ["are"]],
  ["fin-de-droits-chomage", ["are"]],
  ["rupture-conventionnelle", ["are"]],
  ["salaire-net-apres-impot", ["smic", "impot"]],
  ["salaire", ["smic"]],
  ["blog/revalorisation-smic", ["smic"]],
  ["impot/indemnites-kilometriques-calcul", ["ik"]],
  ["impot", ["impot"]],
  ["guide-complet-impot-revenu", ["impot"]],
  ["ik", ["ik"]],
  ["notaire", ["notaire"]],
  ["comment-calculer-frais-notaire", ["notaire"]],
  ["blog/departements/frais-notaire", ["notaire"]],
  ["blog/frais-notaire", ["notaire"]],
  ["taxe", ["taxeFonciere"]],
  ["ptz", ["ptz"]],
  ["retraite", ["retraite"]],
];

/** Barèmes d'une page, d'après son chemin relatif (« apl/apl-smic-seul/index.html », « scenarios/… ») */
export function baremesDePage(chemin: string): CleBareme[] {
  const rel = chemin.replace(/\\/g, "/").replace(/^\/+/, "").replace(/^(?:pages\/)/, "");
  for (const [prefixe, cles] of PAGES_BAREMES) {
    if (rel === prefixe || new RegExp(`^${prefixe.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:[./-]|$)`).test(rel)) return cles;
  }
  return [];
}

const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
/** « 1er octobre 2026 » */
export function dateFr(iso: string): string {
  const [a, m, j] = iso.split("-").map(Number);
  return `${j === 1 ? "1er" : j} ${MOIS[m - 1]} ${a}`;
}

/** Date de vérification la plus récente des barèmes de la page (dateModified du JSON-LD), null si aucune */
export function dateModifieePage(cles: CleBareme[]): string | null {
  const dates = cles.map((c) => DATES_BAREMES[c].verifieLe).filter((d): d is string => !!d);
  return dates.length ? dates.sort().pop()! : null;
}

const HISTORIQUE = '<a href="/pages/historique-mises-a-jour" style="color:#1d4ed8;text-decoration:underline">Historique</a>';
const time = (iso: string) => `<time datetime="${iso}">${dateFr(iso)}</time>`;

/**
 * Texte de la ligne (HTML), sans conteneur ; null si la page n'a pas de barème daté.
 * `historique: false` quand la barre qui l'accueille a déjà son lien vers l'historique.
 */
export function texteLigneDate(cles: CleBareme[], { historique = true } = {}): string | null {
  if (!cles.length) return null;
  const b = cles.map((c) => DATES_BAREMES[c]);
  let bareme: string;
  if (b.length === 1) {
    const x = b[0];
    bareme = x.dateEffet ? `Barème ${x.libelle} en vigueur depuis le ${time(x.dateEffet)}` : `${x.periode}`;
  } else {
    const minuscule = (t = "") => t.charAt(0).toLowerCase() + t.slice(1);
    bareme = `Barèmes : ${b.map((x) => (x.dateEffet ? `${x.libelle} au ${time(x.dateEffet)}` : minuscule(x.periode))).join(", ")}`;
  }
  const verifs = [...new Set(b.map((x) => x.verifieLe).filter((d): d is string => !!d))].sort();
  const toutesConnues = b.every((x) => x.verifieLe);
  let verif = "";
  if (verifs.length === 1 && toutesConnues) verif = ` · vérifié${b.length > 1 ? "s" : ""} le ${time(verifs[0])}`;
  else if (verifs.length > 1 && toutesConnues) verif = ` · vérifiés entre le ${time(verifs[0])} et le ${time(verifs[verifs.length - 1])}`;
  return `📅 ${bareme}${verif}${historique ? ` · ${HISTORIQUE}` : ""}`;
}

/** Ligne autonome placée sous <body> */
export function ligneDate(cles: CleBareme[]): string | null {
  const texte = texteLigneDate(cles);
  if (!texte) return null;
  return `<div class="lc-maj" data-lc-maj style="background:#eef6ff;border-bottom:1px solid #cfe3ff;color:#1e3a5f;font-size:13px;line-height:1.4;padding:6px 16px;text-align:center">${texte}</div>`;
}

const MOIS_RX =
  "janvier|f(?:é|&eacute;|&#233;)vrier|mars|avril|mai|juin|juillet|ao(?:û|&ucirc;|&#251;)t|septembre|octobre|novembre|d(?:é|&eacute;|&#233;)cembre";
const DATE_RX = `(?:\\d{1,2}(?:er)?\\s+(?:${MOIS_RX})\\s+20\\d{2}|\\d{2}[-/]\\d{2}[-/]20\\d{2})`;
const E = "(?:é|&eacute;|&#233;)";
const EG = "(?:è|&egrave;|&#232;)";
const A = "(?:à|&agrave;|&#224;)";
const SEP = "(?:\\s*(?:[—–-]|&mdash;|&ndash;|\\|))?";

/**
 * Retire les dates de mise à jour écrites à la main ou par les générateurs : la ligne du haut est la
 * seule date de la page. Les dates de contenu (« en vigueur au 1er octobre 2026 », dates d'effet,
 * échéances) ne sont pas touchées.
 */
export function retirerDatesManuelles(html: string): string {
  return (
    html
      // « Dernière modification : 12-10-2026 » des pages générées (paragraphe entier)
      .replace(new RegExp(`<p\\b[^>]*>\\s*Derni${EG}re modification\\s*(?::|</p>\\s*<p[^>]*>)\\s*${DATE_RX}\\s*</p>`, "g"), "")
      .replace(new RegExp(`${SEP}\\s*Derni${EG}re modification\\s*:?\\s*${DATE_RX}`, "g"), "")
      // « Dernière mise à jour : 12 octobre 2026 (…) » et « Prochaine révision : … »
      .replace(new RegExp(`<p\\b[^>]*>\\s*Derni${EG}re mise ${A} jour\\s*:?\\s*(?:<span[^>]*>)?\\s*${DATE_RX}\\s*(?:</span>)?\\s*</p>`, "g"), "")
      .replace(
        new RegExp(`\\|?\\s*<(strong|em|b)>\\s*Derni${EG}re mise ${A} jour\\s*:?\\s*(?:</\\1>)?\\s*${DATE_RX}(?:\\s*\\([^)<]*\\))?\\s*(?:</\\1>)?`, "g"),
        "",
      )
      .replace(new RegExp(`\\|?\\s*<strong>\\s*Prochaine r${E}vision\\s*:?\\s*</strong>\\s*[^<|]*`, "g"), "")
      .replace(new RegExp(`${SEP}\\s*Derni${EG}re mise ${A} jour\\s*:?\\s*${DATE_RX}(?:\\s*\\([^)<]*\\))?`, "g"), "")
      // Lien de menu « 🔄 Mise à jour 12/10 »
      .replace(new RegExp(`(Mise ${A} jour)\\s+\\d{2}/\\d{2}(?!/)`, "g"), "Mises à jour")
      // « ✓ Vérifié le 12 octobre 2026 — », « Données vérifiées le … », « Article mis à jour le … »
      .replace(
        new RegExp(
          `(?:,\\s*)?(?:[✓✅]\\s*)?(?:(?:Donn${E}es|Page|Article|Liens|Bar${EG}mes|Montants|Chiffres)\\s+)?(?:[Vv]${E}rifi${E}e?s?|[Mm]ise? ${A} jour|[Aa]ctualis${E}e?s?)\\s+le\\s+${DATE_RX}(?:\\s*(?:[—–-]|&mdash;|&ndash;)\\s*|\\s*[.:](?!\\d))?`,
          "g",
        ),
        "",
      )
      // Conteneurs vidés par les retraits ci-dessus (sans identifiant ni attribut data-)
      .replace(/<(p|em|small)\b(?![^>]*\b(?:id|data-[\w-]+)=)[^>]*>(?:\s|&nbsp;)*<\/\1>/g, "")
  );
}

/** Pages qui gardent leurs propres dates : textes juridiques, historique, simulations de projets */
export const PAGES_DATES_PROPRES = /(mentions-legales|politique-|contact|404|historique-mises-a-jour|(?:^|\/)projets(?:\/|\.|$))/;
