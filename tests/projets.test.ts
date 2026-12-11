import { PROJETS, LIBELLES_STADE, encadreActif, estNoindex, type Projet, type StadeProjet } from "../src/data/projets";
import { baremeIR2026, calculerIR, PARAMETRES_IR_2026 } from "../src/utils/irCalculEngine";
import { comparerIR, partsFiscales } from "../src/utils/projetsSimulation";
import { bandeauProjet, encadreCalculateur, indexProjets, pageProjet, MARQUEURS_ENCADRE_PROJETS } from "../src/utils/questions/pagesProjets";

const projetIR = PROJETS.find((p) => p.id === "ir-bareme-2027")!;
const STADES = Object.keys(LIBELLES_STADE) as StadeProjet[];
const avecStade = (stade: StadeProjet, extra: Partial<Projet> = {}): Projet => ({ ...projetIR, stade, ...extra });

describe("registre des projets", () => {
  it("chaque mesure a un identifiant et un slug uniques et au moins une source officielle", () => {
    expect(new Set(PROJETS.map((p) => p.id)).size).toBe(PROJETS.length);
    expect(new Set(PROJETS.map((p) => p.slug)).size).toBe(PROJETS.length);
    for (const p of PROJETS) {
      expect(p.slug.startsWith("projets/")).toBe(true);
      expect(p.sources.some((s) => s.type === "officiel" && /^https:\/\//.test(s.url))).toBe(true);
      expect(STADES).toContain(p.stade);
      expect(p.maj).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      if (encadreActif(p) && p.stade !== "publie") expect(p.titre).toContain("projet, non en vigueur");
    }
  });

  it("les valeurs actuelles d'un projet sont celles des barèmes en vigueur", () => {
    expect(projetIR.parametres.actuel.bareme).toBe(baremeIR2026);
    expect(projetIR.parametres.actuel.parametres).toBe(PARAMETRES_IR_2026);
  });
});

describe("les paramètres d'un projet ne changent pas les calculs actuels", () => {
  const avant = JSON.stringify({ baremeIR2026, PARAMETRES_IR_2026 });
  const entrees = [
    { revenu: 20000, parts: 1 },
    { revenu: 35000, parts: 1 },
    { revenu: 45000, parts: 2 },
    { revenu: 70000, parts: 3 },
    { revenu: 40000, parts: 2, couple: false, parentIsole: true },
  ];
  const references = entrees.map((e) => calculerIR(e));

  it("simuler le projet ne modifie ni le barème ni les paramètres 2026", () => {
    for (const e of entrees) comparerIR(projetIR, { revenu: e.revenu, couple: e.parts >= 2 && e.couple !== false, enfants: 0 });
    expect(JSON.stringify({ baremeIR2026, PARAMETRES_IR_2026 })).toBe(avant);
    entrees.forEach((e, i) => expect(calculerIR(e)).toEqual(references[i]));
  });

  it("le calcul par défaut est identique au calcul avec les paramètres 2026 explicites", () => {
    entrees.forEach((e, i) => expect(calculerIR(e, baremeIR2026, PARAMETRES_IR_2026)).toEqual(references[i]));
  });

  it("le volet « actuel » de la comparaison est le calcul en vigueur", () => {
    const r = comparerIR(projetIR, { revenu: 35000, couple: false, enfants: 0 });
    expect(r.actuel).toEqual(calculerIR({ revenu: 35000, parts: 1, couple: false, parentIsole: false }));
  });
});

describe("simulation du barème 2027", () => {
  it("célibataire, 35 000 € : 3 604 € aujourd'hui, 3 459 € avec le projet", () => {
    const r = comparerIR(projetIR, { revenu: 35000, couple: false, enfants: 0 });
    expect(r.actuel.impotNet).toBe(3604);
    expect(r.projet.impotNet).toBe(3459);
    expect(r.ecart).toBe(-145);
  });

  it("parts du foyer", () => {
    expect(partsFiscales({ revenu: 0, couple: false, enfants: 0 })).toBe(1);
    expect(partsFiscales({ revenu: 0, couple: true, enfants: 2 })).toBe(3);
    expect(partsFiscales({ revenu: 0, couple: true, enfants: 3 })).toBe(4);
    expect(partsFiscales({ revenu: 0, couple: false, enfants: 1, parentIsole: true })).toBe(2);
    expect(partsFiscales({ revenu: 0, couple: true, enfants: 1, parentIsole: true })).toBe(2.5);
  });
});

describe("bandeau du stade", () => {
  it.each(STADES)("s'affiche pour le stade %s", (stade) => {
    const html = bandeauProjet(avecStade(stade, { dateStade: "2027-01-15" }));
    expect(html).toContain('role="note"');
    expect(html).toContain(`data-stade="${stade}"`);
    expect(html).toContain("https://www.senat.fr/");
  });

  it("jaune et « PAS en vigueur » tant que la mesure est en discussion", () => {
    for (const stade of ["annonce", "projet", "vote"] as StadeProjet[]) {
      const html = bandeauProjet(avecStade(stade));
      expect(html).toContain("bg-yellow-50");
      expect(html).toContain("ces montants ne sont PAS en vigueur");
      expect(html).toContain("Vérifié le 11 décembre 2026");
    }
  });

  it("vert une fois publiée, gris si abandonnée", () => {
    expect(bandeauProjet(avecStade("publie"))).toContain("Adopté et publié au Journal officiel : s'applique à partir du 1er janvier 2027");
    expect(bandeauProjet(avecStade("en_vigueur", { dateStade: "2027-01-01" }))).toContain("En vigueur depuis le 1er janvier 2027");
    const abandon = bandeauProjet(avecStade("abandonne", { dateStade: "2027-01-15" }));
    expect(abandon).toContain("bg-gray-100");
    expect(abandon).toContain("Mesure abandonnée le 15 janvier 2027 : ces montants ne s'appliqueront pas");
  });
});

describe("encadré du simulateur et fin de vie", () => {
  const [debut, fin] = MARQUEURS_ENCADRE_PROJETS;

  it("affiche le lien vers la simulation tant que la mesure n'est ni en vigueur ni abandonnée", () => {
    for (const stade of STADES) {
      const html = encadreCalculateur("/pages/impot", [avecStade(stade)]);
      expect(html.startsWith(debut) && html.endsWith(fin)).toBe(true);
      expect(html.includes("Simulez le projet")).toBe(stade !== "en_vigueur" && stade !== "abandonne");
    }
  });

  it("une mesure abandonnée passe en noindex au-delà de 30 jours", () => {
    const p = avecStade("abandonne", { dateStade: "2027-01-15" });
    expect(estNoindex(p, "2027-02-14")).toBe(false);
    expect(estNoindex(p, "2027-02-15")).toBe(true);
    expect(pageProjet(p, "2027-02-15")).toContain('<meta name="robots" content="noindex" />');
    expect(pageProjet(projetIR, "2027-02-15")).not.toContain("noindex");
  });

  it("le sommaire regroupe les mesures par stade", () => {
    const html = indexProjets([projetIR, avecStade("abandonne", { id: "x", slug: "projets/x" })]);
    expect(html).toContain("<h2 class=\"text-2xl font-bold text-gray-900 mb-3\">Projet de loi en discussion</h2>");
    expect(html).toContain(">Abandonné</h2>");
    expect(html).not.toContain(">En vigueur</h2>");
  });
});
