import fs from "fs";
import path from "path";
import { CHANGEMENTS, FIL, LIBELLES_STATUT, type Changement } from "../src/data/changements";
import { SLUG_INDEX_CHANGEMENTS, datesEcheances, indexChangements, pageEcheance, pagesSitemapChangements, slugEcheance, titreEcheance } from "../src/utils/questions/pagesChangements";

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const racine = path.resolve(__dirname, "..");

/** Une page du site existe pour ce chemin (/pages/x → src/pages/x.html ou src/pages/x/index.html) */
function pageExiste(url: string): boolean {
  const rel = url.replace(/^\/pages\//, "");
  return fs.existsSync(path.join(racine, "src/pages", `${rel}.html`)) || fs.existsSync(path.join(racine, "src/pages", rel, "index.html"));
}

describe("registre « Ce qui change »", () => {
  it("chaque changement a un identifiant unique, des dates valides et au moins une source officielle", () => {
    const ids = CHANGEMENTS.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const c of CHANGEMENTS) {
      expect(c.dateEffet).toMatch(ISO);
      expect(c.maj).toMatch(ISO);
      expect(c.sources.some((s) => s.type === "officiel")).toBe(true);
      for (const s of c.sources) {
        expect(s.date).toMatch(ISO);
        expect(s.url).toMatch(/^https:\/\//);
      }
    }
  });

  it("les liens internes des changements et du fil mènent à des pages existantes", () => {
    const liens = [...CHANGEMENTS.flatMap((c) => c.liens), ...FIL.flatMap((e) => (e.lien ? [e.lien] : []))];
    for (const l of liens) expect([l.url, pageExiste(l.url)]).toEqual([l.url, true]);
  });

  it("le fil est daté, sourcé officiellement et trié du plus récent au plus ancien", () => {
    const dates = FIL.map((e) => e.date);
    for (const d of dates) expect(d).toMatch(ISO);
    expect(dates).toEqual([...dates].sort().reverse());
    for (const e of FIL) expect(e.source.type).toBe("officiel");
  });
});

describe("pages « Ce qui change »", () => {
  const exemple: Changement = {
    id: "x",
    dateEffet: "2027-07-01",
    theme: "Test",
    motCle: "test",
    ordreTitre: 1,
    titre: "Mesure X : détail",
    texte: "Texte <b>échappé</b>",
    statut: "en_discussion",
    liens: [],
    sources: [{ libelle: "Source", url: "https://example.gouv.fr", type: "officiel", date: "2027-01-02" }],
    maj: "2027-01-03",
  };

  it("slug et titre d'une échéance", () => {
    expect(slugEcheance("2027-01-01")).toBe("ce-qui-change-au-1er-janvier-2027");
    expect(slugEcheance("2027-08-15")).toBe("ce-qui-change-au-15-aout-2027");
    expect(titreEcheance("2027-07-01", [exemple])).toBe("Ce qui change au 1er juillet 2027 : test");
  });

  it("la page d'échéance liste chaque mesure avec son statut et échappe le texte", () => {
    const html = pageEcheance("2027-07-01", [exemple]);
    expect(html).toContain('id="x"');
    expect(html).toContain(LIBELLES_STATUT.en_discussion);
    expect(html).toContain("Texte &lt;b&gt;échappé&lt;/b&gt;");
    expect(html).toContain('<link rel="canonical" href="https://www.lescalculateurs.fr/pages/ce-qui-change-au-1er-juillet-2027" />');
    expect(html).not.toContain("noindex");
  });

  it("chaque page d'échéance du registre contient tous ses changements", () => {
    for (const iso of datesEcheances()) {
      const html = pageEcheance(iso);
      for (const c of CHANGEMENTS.filter((x) => x.dateEffet === iso)) expect(html).toContain(`id="${c.id}"`);
    }
  });

  it("le hub liste les échéances et le fil du plus récent au plus ancien", () => {
    const html = indexChangements([exemple], [
      { date: "2027-01-01", texte: "Ancien", source: exemple.sources[0] },
      { date: "2027-02-01", texte: "Récent", source: exemple.sources[0] },
    ]);
    expect(html).toContain('href="/pages/ce-qui-change-au-1er-juillet-2027"');
    expect(html.indexOf("Récent")).toBeLessThan(html.indexOf("Ancien"));
  });

  it("sitemap : le hub prend la date la plus récente (fil ou vérification)", () => {
    const dates = pagesSitemapChangements([exemple], [{ date: "2027-02-01", texte: "t", source: exemple.sources[0] }]);
    expect(dates).toEqual({ "ce-qui-change-en-2027": "2027-02-01", "ce-qui-change-au-1er-juillet-2027": "2027-01-03" });
  });

  it("les pages générées sont à jour", () => {
    const lire = (rel: string) => fs.readFileSync(path.join(racine, "src/pages", rel, "index.html"), "utf8").replace(/\r\n/g, "\n");
    expect(lire(SLUG_INDEX_CHANGEMENTS)).toBe(indexChangements());
    for (const iso of datesEcheances()) expect(lire(slugEcheance(iso))).toBe(pageEcheance(iso));
  });
});
