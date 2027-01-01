import { PROJETS, LIBELLES_STADE, encadreActif, estNoindex, type ParametresProjetIR, type Projet, type StadeProjet } from "../src/data/projets";
import { baremeIR2026, calculerIR, PARAMETRES_IR_2026 } from "../src/utils/irCalculEngine";
import { calculerPrimeActivite, REGLES_PRIME_ACTIVITE_EN_VIGUEUR, type PrimeActiviteCalculData } from "../src/utils/primeActiviteCalculEngine";
import { socialBaremes } from "../src/data/social-baremes";
import { comparerIR, comparerPrimeActivite, comparerPTZAncien, partsFiscales, verdictPTZ } from "../src/utils/projetsSimulation";
import { REGLES_PTZ_ANCIEN_EN_VIGUEUR, verifierEligibilitePTZ, verifierZonePTZAncien, type ZonePTZ } from "../src/utils/ptzEligibiliteCalculEngine";
import { bandeauProjet, encadreCalculateur, indexProjets, pageProjet, CAS_TYPES_PRIME_ACTIVITE, CAS_TYPES_PTZ_ANCIEN, MARQUEURS_ENCADRE_PROJETS } from "../src/utils/questions/pagesProjets";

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
    const parametres = projetIR.parametres as ParametresProjetIR;
    expect(parametres.actuel.bareme).toBe(baremeIR2026);
    expect(parametres.actuel.parametres).toBe(PARAMETRES_IR_2026);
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
  it("célibataire, 35 000 € : 3 604 € aujourd'hui, 3 452 € avec le projet (+ 2,2 %)", () => {
    const r = comparerIR(projetIR, { revenu: 35000, couple: false, enfants: 0 });
    expect(r.actuel.impotNet).toBe(3604);
    expect(r.projet.impotNet).toBe(3452);
    expect(r.ecart).toBe(-152);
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
    expect(html).toContain(projetIR.sources.find((s) => s.type === "officiel")!.url);
  });

  it("jaune et « PAS en vigueur » tant que la mesure est en discussion", () => {
    for (const stade of ["annonce", "projet", "vote"] as StadeProjet[]) {
      const html = bandeauProjet(avecStade(stade, { maj: "2026-12-20" }));
      expect(html).toContain("bg-yellow-50");
      expect(html).toContain("ces montants ne sont PAS en vigueur");
      expect(html).toContain("Dernière vérification : 20 décembre 2026");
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
    const html = indexProjets([avecStade("projet"), avecStade("abandonne", { id: "x", slug: "projets/x" })]);
    expect(html).toContain("<h2 class=\"text-2xl font-bold text-gray-900 mb-3\">Projet de loi en discussion</h2>");
    expect(html).toContain(">Abandonné</h2>");
    expect(html).not.toContain(">En vigueur</h2>");
  });
});

describe("prime d'activité : part employeur des garanties collectives (décret n° 2026-1129)", () => {
  const projetPA = PROJETS.find((p) => p.id === "prime-activite-part-employeur-2027")!;
  const avecStadePA = (stade: StadeProjet, extra: Partial<Projet> = {}): Projet => ({ ...projetPA, stade, ...extra });
  const entrees: PrimeActiviteCalculData[] = [
    { situation: "seul", enfants: 0, revenusProf: 900, autresRevenus: 0, logement: "loue", typeActivite: "salarie" },
    { situation: "seul", enfants: 0, revenusProf: 1200, autresRevenus: 0, logement: "aide-logement", typeActivite: "salarie" },
    { situation: "monoparental", enfants: 1, revenusProf: 1300, autresRevenus: 0, logement: "loue", typeActivite: "salarie", majorationIsolement: true },
    { situation: "couple", enfants: 2, revenusProf: 1500, revenusProfConjoint: 1000, autresRevenus: 0, logement: "loue", typeActivite: "salarie" },
  ];

  it("les règles « actuelles » de la mesure sont celles du moteur en vigueur", () => {
    expect(projetPA.parametres.simulateur).toBe("prime-activite");
    if (projetPA.parametres.simulateur !== "prime-activite") return;
    expect(projetPA.parametres.actuel.regles).toBe(REGLES_PRIME_ACTIVITE_EN_VIGUEUR);
    expect(REGLES_PRIME_ACTIVITE_EN_VIGUEUR.partEmployeurGarantiesComptee).toBe(false);
  });

  it("le calcul actuel est identique : règles par défaut, part employeur ignorée, barème intact", () => {
    const avant = JSON.stringify(socialBaremes.primeActivite);
    const references = entrees.map((e) => calculerPrimeActivite(e));
    for (const c of CAS_TYPES_PRIME_ACTIVITE) comparerPrimeActivite(projetPA, c.situation);
    entrees.forEach((e, i) => {
      expect(calculerPrimeActivite(e, REGLES_PRIME_ACTIVITE_EN_VIGUEUR)).toEqual(references[i]);
      expect(calculerPrimeActivite({ ...e, partEmployeurGaranties: 40, partEmployeurGarantiesConjoint: 30 })).toEqual(references[i]);
    });
    expect(JSON.stringify(socialBaremes.primeActivite)).toBe(avant);
  });

  it("au-delà de la zone de bonification, la prime baisse de (1 − 59,85 %) par euro payé par l'employeur", () => {
    const r = comparerPrimeActivite(projetPA, { revenus: 1800, partEmployeur: 40, couple: false, enfants: 0, aideLogement: false });
    const taux = socialBaremes.primeActivite.revenusProfessionnelsPrisEnCompte;
    expect(r.ecart).toBeCloseTo(-40 * (1 - taux), 2);
    expect(r.actuel.montantEstime).toBe(calculerPrimeActivite({ situation: "seul", enfants: 0, revenusProf: 1800, revenusProfConjoint: 0, autresRevenus: 0, logement: "loue", typeActivite: "salarie" }).montantEstime);
  });

  it("dans la zone de bonification la baisse est plus faible ; sans part employeur rien ne change", () => {
    const r = comparerPrimeActivite(projetPA, { revenus: 1200, partEmployeur: 40, couple: false, enfants: 0, aideLogement: false });
    expect(r.ecart).toBeLessThan(0);
    expect(r.ecart).toBeGreaterThan(-40 * (1 - socialBaremes.primeActivite.revenusProfessionnelsPrisEnCompte));
    const zero = comparerPrimeActivite(projetPA, { revenus: 1200, partEmployeur: 0, couple: true, enfants: 1, revenusConjoint: 800, aideLogement: true });
    expect(zero.ecart).toBe(0);
  });

  it.each(STADES)("le bandeau s'affiche pour le stade %s", (stade) => {
    const html = bandeauProjet(avecStadePA(stade, { dateStade: "2027-01-01" }));
    expect(html).toContain('role="note"');
    expect(html).toContain(`data-stade="${stade}"`);
    expect(html).toContain("https://www.legifrance.gouv.fr/");
  });

  it("publié : bandeau vert avec la date d'application, encadré sur le simulateur de prime d'activité", () => {
    expect(bandeauProjet(projetPA)).toContain("Adopté et publié au Journal officiel : s'applique à partir du 1er janvier 2027");
    expect(encadreCalculateur("/pages/prime-activite")).toContain('href="/pages/projets/prime-activite-mutuelle-employeur-2027"');
    expect(encadreCalculateur("/pages/impot")).not.toContain("prime-activite-mutuelle-employeur-2027");
  });

  it("la page contient le formulaire et des montants calculés", () => {
    const html = pageProjet(projetPA, "2026-12-14");
    expect(html).toContain('data-projet="prime-activite-part-employeur-2027"');
    expect(html).toContain('name="partEmployeur"');
    expect(html).not.toMatch(/NaN|undefined/);
    expect(html).toContain("non en vigueur");
  });
});

describe("PTZ dans l'ancien : condition de zone levée pour les moins de 35 ans (loi de finances 2027)", () => {
  const projetPTZ = PROJETS.find((p) => p.id === "ptz-ancien-moins-35-ans-2027")!;
  const avecStadePTZ = (stade: StadeProjet, extra: Partial<Projet> = {}): Projet => ({ ...projetPTZ, stade, ...extra });
  const ZONES: ZonePTZ[] = ["A", "B1", "B2", "C"];

  it("les règles « actuelles » de la mesure sont celles du moteur en vigueur (zones B2 et C, sans dérogation)", () => {
    expect(projetPTZ.parametres.simulateur).toBe("ptz-ancien");
    if (projetPTZ.parametres.simulateur !== "ptz-ancien") return;
    expect(projetPTZ.parametres.actuel.regles).toBe(REGLES_PTZ_ANCIEN_EN_VIGUEUR);
    expect([...REGLES_PTZ_ANCIEN_EN_VIGUEUR.zonesAncienTravaux]).toEqual(["B2", "C"]);
    expect(REGLES_PTZ_ANCIEN_EN_VIGUEUR.ageSansConditionDeZone).toBeNull();
    expect(projetPTZ.parametres.projet.regles.ageSansConditionDeZone).toBe(35);
  });

  it("le calcul actuel est identique : règles par défaut, plafonds de ressources intacts", () => {
    const avant = JSON.stringify(REGLES_PTZ_ANCIEN_EN_VIGUEUR);
    const plafonds = ZONES.map((zone) => [1, 2, 4, 8].map((n) => verifierEligibilitePTZ({ zone, nombrePersonnes: n, revenuFiscalReference: 40000 })));
    for (const c of CAS_TYPES_PTZ_ANCIEN) comparerPTZAncien(projetPTZ, c.situation);
    for (const zone of ZONES) {
      for (const ages of [[25], [30, 34], [40]]) {
        expect(verifierZonePTZAncien(zone, ages)).toEqual(verifierZonePTZAncien(zone, ages, REGLES_PTZ_ANCIEN_EN_VIGUEUR));
        expect(verifierZonePTZAncien(zone, ages).zoneAcceptee).toBe(zone === "B2" || zone === "C");
      }
    }
    expect(ZONES.map((zone) => [1, 2, 4, 8].map((n) => verifierEligibilitePTZ({ zone, nombrePersonnes: n, revenuFiscalReference: 40000 })))).toEqual(plafonds);
    expect(JSON.stringify(REGLES_PTZ_ANCIEN_EN_VIGUEUR)).toBe(avant);
  });

  it("zone A, couple de 29 et 31 ans : exclu aujourd'hui, ouvert avec le projet", () => {
    const r = comparerPTZAncien(projetPTZ, { zone: "A", ages: [29, 31], nombrePersonnes: 2, revenuFiscalReference: 52000 });
    expect(r.actuel.eligible).toBe(false);
    expect(verdictPTZ(r.actuel)).toBe("Non : zone exclue");
    expect(r.projet.eligible).toBe(true);
    expect(r.projet.zone.parDerogationAge).toBe(true);
    expect(r.ouvreLeDroit).toBe(true);
  });

  it("un seul emprunteur de 35 ans ou plus suffit à garder la règle actuelle", () => {
    expect(comparerPTZAncien(projetPTZ, { zone: "A", ages: [33, 36], nombrePersonnes: 2, revenuFiscalReference: 52000 }).projet.eligible).toBe(false);
    expect(comparerPTZAncien(projetPTZ, { zone: "B1", ages: [35], nombrePersonnes: 1, revenuFiscalReference: 20000 }).projet.eligible).toBe(false);
    expect(comparerPTZAncien(projetPTZ, { zone: "B1", ages: [34], nombrePersonnes: 1, revenuFiscalReference: 20000 }).projet.eligible).toBe(true);
  });

  it("zones B2 et C inchangées ; le plafond de ressources s'applique toujours", () => {
    const b2 = comparerPTZAncien(projetPTZ, { zone: "B2", ages: [40], nombrePersonnes: 1, revenuFiscalReference: 26000 });
    expect(b2.actuel.eligible && b2.projet.eligible && !b2.ouvreLeDroit).toBe(true);
    const riche = comparerPTZAncien(projetPTZ, { zone: "A", ages: [30, 30], nombrePersonnes: 3, revenuFiscalReference: 95000 });
    expect(riche.projet.eligible).toBe(false);
    expect(verdictPTZ(riche.projet)).toBe("Non : revenus au-dessus du plafond");
  });

  it.each(STADES)("le bandeau s'affiche pour le stade %s", (stade) => {
    const html = bandeauProjet(avecStadePTZ(stade, { dateStade: "2027-04-01" }));
    expect(html).toContain('role="note"');
    expect(html).toContain(`data-stade="${stade}"`);
    expect(html).toContain(projetPTZ.sources.find((s) => s.type === "officiel")!.url);
  });

  it("voté : bandeau jaune « PAS en vigueur »", () => {
    expect(bandeauProjet(avecStadePTZ("vote"))).toContain("ces montants ne sont PAS en vigueur");
  });

  it("publié : bandeau vert avec la date d'application, encadré sur le simulateur de PTZ, page complète", () => {
    expect(bandeauProjet(projetPTZ)).toContain("Adopté et publié au Journal officiel : s'applique à partir du 1er avril 2027");
    expect(encadreCalculateur("/pages/ptz")).toContain('href="/pages/projets/ptz-ancien-moins-35-ans-2027"');
    expect(encadreCalculateur("/pages/impot")).not.toContain("ptz-ancien");
    const html = pageProjet(projetPTZ, "2026-12-25");
    expect(html).toContain('data-projet="ptz-ancien-moins-35-ans-2027"');
    expect(html).toContain('name="age1"');
    expect(html).toContain("Oui (moins de 35 ans)");
    expect(html).not.toMatch(/NaN|undefined/);
    expect(html).toContain("loi publiée, non en vigueur");
  });
});
