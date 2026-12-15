import { socialBaremes } from "../src/data/social-baremes";
import { baremes } from "../src/data/baremes";
import {
  DATES_BAREMES,
  PAGES_DATES_PROPRES,
  baremesDePage,
  dateFr,
  dateModifieePage,
  ligneDate,
  retirerDatesManuelles,
  texteLigneDate,
} from "../src/utils/datesPages";

const texte = (html: string | null) => (html ?? "").replace(/<[^>]+>/g, "");

describe("barèmes de chaque page", () => {
  it.each([
    ["apl.html", ["apl"]],
    ["apl/apl-smic-seul/index.html", ["apl"]],
    ["rsa-apl-combines.html", ["rsa", "apl"]],
    ["rsa/rsa-interim.html", ["rsa"]],
    ["prime-activite/prime-activite-1500-euros.html", ["primeActivite"]],
    ["scenarios/prime-activite/vie-en-couple-1000-euros.html", ["primeActivite"]],
    ["salaire/salaire-brut-net-2000.html", ["smic"]],
    ["salaire-net-apres-impot.html", ["smic", "impot"]],
    ["impot/indemnites-kilometriques-calcul/index.html", ["ik"]],
    ["impot/tranches-d-impot-2026.html", ["impot"]],
    ["blog/departements/frais-notaire-33.html", ["notaire"]],
    ["aides/combien-touche-mere-celibataire-2-enfants/index.html", ["rsa", "primeActivite", "apl", "allocationsFamiliales"]],
    ["projets/bareme-impot-2027/index.html", []],
    ["outils/fusionner-pdf.html", []],
  ])("%s → %j", (chemin, cles) => {
    expect(baremesDePage(chemin)).toEqual(cles);
  });

  it("« are » ne capte pas « aah » ni « asf », « rsa » ne capte pas « rsa-vs-smic »", () => {
    expect(baremesDePage("aah.html")).toEqual(["aah"]);
    expect(baremesDePage("asf/asf-sans-pension-et-apl/index.html")).toEqual(["asf"]);
    expect(baremesDePage("rsa-vs-smic.html")).toEqual(["rsa", "smic"]);
    expect(baremesDePage("are/are-interim.html")).toEqual(["are"]);
  });

  it("les dates d'effet sont lues dans les barèmes en vigueur", () => {
    expect(DATES_BAREMES.apl.dateEffet).toBe(socialBaremes.apl.dateEffet);
    expect(DATES_BAREMES.rsa.dateEffet).toBe(socialBaremes.rsa.dateEffet);
    expect(DATES_BAREMES.primeActivite.dateEffet).toBe(socialBaremes.primeActivite.dateEffet);
    expect(DATES_BAREMES.are.dateEffet).toBe(socialBaremes.are.dateEffet);
    expect(DATES_BAREMES.smic.dateEffet).toBe(baremes.smic.dateEffet);
  });

  it("chaque date est au format AAAA-MM-JJ et chaque barème a une date d'effet ou un intitulé", () => {
    for (const b of Object.values(DATES_BAREMES)) {
      expect(b.dateEffet ?? b.periode).toBeTruthy();
      for (const d of [b.dateEffet, b.verifieLe].filter(Boolean)) expect(d).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});

describe("ligne de date", () => {
  it("un barème : date d'effet et date de vérification", () => {
    expect(texte(texteLigneDate(["apl"]))).toBe(
      `📅 Barème APL en vigueur depuis le ${dateFr(socialBaremes.apl.dateEffet)} · vérifié le 18 octobre 2026 · Historique`,
    );
    expect(texteLigneDate(["smic"])).toContain(`<time datetime="${baremes.smic.dateEffet}">`);
    expect(texte(texteLigneDate(["apl"], { historique: false }))).not.toContain("Historique");
  });

  it("plusieurs barèmes : chacun avec sa date, vérification commune ou intervalle", () => {
    expect(texte(texteLigneDate(["rsa", "apl"]))).toBe(
      `📅 Barèmes : RSA au ${dateFr(socialBaremes.rsa.dateEffet)}, APL au ${dateFr(socialBaremes.apl.dateEffet)} · vérifiés le 18 octobre 2026 · Historique`,
    );
    expect(texte(texteLigneDate(["rsa", "smic"]))).toContain("vérifiés entre le 18 octobre 2026 et le 11 décembre 2026");
  });

  it("barème sans date d'effet ni vérification connue : intitulé seul", () => {
    expect(texte(texteLigneDate(["ptz"]))).toBe("📅 Plafonds du PTZ 2026 · Historique");
    expect(texte(texteLigneDate(["smic", "impot"]))).toContain("barème de l'impôt 2026 (revenus 2025)");
  });

  it("pas de ligne sans barème ; dateModified = vérification la plus récente", () => {
    expect(ligneDate([])).toBeNull();
    expect(ligneDate(["apl"])).toContain("data-lc-maj");
    expect(dateModifieePage(["rsa", "smic"])).toBe("2026-12-11");
    expect(dateModifieePage(["ptz"])).toBeNull();
  });

  it("textes juridiques, historique et projets gardent leurs propres dates", () => {
    for (const p of ["mentions-legales.html", "politique-cookies.html", "historique-mises-a-jour.html", "projets/index.html", "projets/bareme-impot-2027/index.html"]) {
      expect(PAGES_DATES_PROPRES.test(p)).toBe(true);
    }
    expect(PAGES_DATES_PROPRES.test("apl.html")).toBe(false);
  });
});

describe("retrait des dates écrites à la main", () => {
  it.each([
    ['<p class="mt-4 text-sm text-slate-600">Dernière modification : 12-10-2026</p>', ""],
    ['<p class="x">Derni&egrave;re modification : 12-10-2026</p>', ""],
    ["<p><strong>Dernière mise à jour :</strong> 12 octobre 2026 (sources officielles)</p>", ""],
    ['<p class="text-sm">Dernière mise à jour : <span class="text-white">12 octobre 2026</span></p>', ""],
    ["<p><strong>Dernière mise à jour :</strong> 12 octobre 2026 |<strong>Prochaine révision :</strong> Février 2026</p>", ""],
    ['<a href="/pages/historique-mises-a-jour">🔄 Mise à jour 12/10</a>', '<a href="/pages/historique-mises-a-jour">🔄 Mises à jour</a>'],
    ['<span class="mr-1">✓</span>Vérifié le 12 octobre 2026 — Barèmes officiels CAF', '<span class="mr-1">✓</span>Barèmes officiels CAF'],
    ["<em>Données en vigueur au 1er octobre 2026, vérifiées le 12 octobre 2026</em>", "<em>Données en vigueur au 1er octobre 2026</em>"],
    ['<p class="text-gray-400 text-sm mt-2">Article mis à jour le 12 octobre 2026</p>', ""],
    ["<strong>⚠️ Estimation indicative.</strong> Vérifié le 12 octobre 2026.", "<strong>⚠️ Estimation indicative.</strong> "],
  ])("%s", (avant, apres) => {
    expect(retirerDatesManuelles(avant)).toBe(apres);
  });

  it("garde les dates de contenu (dates d'effet, échéances)", () => {
    const contenu =
      "<p>Montants en vigueur au 1er octobre 2026. Revalorisation le 1er avril 2027. Interdiction des logements G depuis le 1er janvier 2025.</p>";
    expect(retirerDatesManuelles(contenu)).toBe(contenu);
  });

  it("ne vide pas les éléments utilisés par les scripts", () => {
    const html = '<span id="resultat"></span><p data-sortie="x"></p><span class="h-2 w-2 rounded-full bg-green-500"></span>';
    expect(retirerDatesManuelles(html)).toBe(html);
  });
});
