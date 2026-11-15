import fs from "fs";
import path from "path";
import { calculerChomageSelonSalaire, calculerRetenuesARE } from "../src/utils/areCalculEngine";
import {
  PAGES_CHOMAGE_SALAIRE,
  REDIRECTIONS_CHOMAGE_SALAIRE,
  SLUGS_CHOMAGE_SALAIRE,
  SOMMAIRE_CHOMAGE_SALAIRE,
  salaireNet,
} from "../src/utils/questions/pagesChomageSalaire";
import { urlPage } from "../src/utils/questions/pagesQuestions";
import { baremes } from "../src/data/baremes";

const racine = path.resolve(__dirname, "..");
const page = (slug: string) => fs.readFileSync(path.join(racine, "src/pages", slug, "index.html"), "utf8");
const lire = (rel: string) => fs.readFileSync(path.join(racine, rel), "utf8");

describe("ARE nette : retenues sociales (Unédic, « Retenues sociales sur les allocations »)", () => {
  test("exemple Unédic SJR 70 €, ARE 39,90 € : retraite 2,10 €, pas de CSG, net 37,80 €", () => {
    expect(calculerRetenuesARE(39.9, 70)).toEqual({ retraiteComplementaire: 2.1, csg: 0, crds: 0, allocationJournaliereNette: 37.8 });
  });

  test("exemple Unédic SJR 120 €, ARE 70,40 € : net 62,41 € à un centime près (la fiche tronque la CSG)", () => {
    const r = calculerRetenuesARE(70.4, 120);
    expect(r.retraiteComplementaire).toBe(3.6);
    expect(r.crds).toBe(0.33);
    expect(Math.abs(r.allocationJournaliereNette - 62.41)).toBeLessThanOrEqual(0.01);
  });

  test("la retraite complémentaire ne fait pas descendre l'allocation sous 32,13 €", () => {
    const r = calculerChomageSelonSalaire({ salaireNet: 1200 });
    expect(r.allocationJournaliereBrute).toBeGreaterThan(32.13);
    expect(r.allocationJournaliereNette).toBe(32.13);
  });

  test("CSG et CRDS seulement à partir de 61 € brut par jour, sans descendre sous ce seuil", () => {
    expect(calculerChomageSelonSalaire({ salaireNet: 2500 }).csg).toBe(0);
    const r = calculerChomageSelonSalaire({ salaireNet: 3000 });
    expect(r.allocationJournaliereBrute).toBeGreaterThanOrEqual(61);
    expect(r.csg).toBeGreaterThan(0);
    expect(r.allocationJournaliereNette).toBeGreaterThanOrEqual(61);
    // 64 € − 1,80 € de retraite = 62,20 € : la CSG est limitée à 1,20 €, la CRDS à 0
    expect(calculerRetenuesARE(64, 60)).toEqual({ retraiteComplementaire: 1.8, csg: 1.2, crds: 0, allocationJournaliereNette: 61 });
  });

  test("au SMIC : brut des barèmes retrouvé depuis le net", () => {
    const r = calculerChomageSelonSalaire({ salaireNet: baremes.smic.mensuel_net_35h_estimation });
    expect(Math.abs(r.salaireBrut - baremes.smic.mensuel_brut_35h)).toBeLessThan(1);
  });
});

describe("pages « combien de chômage pour … net »", () => {
  test("chaque page : canonique, fil d'Ariane, montants remplis, FAQ synchronisée", () => {
    for (const p of PAGES_CHOMAGE_SALAIRE) {
      const html = page(p.slug);
      expect(html).toContain(`<link rel="canonical" href="${urlPage(p.slug)}" />`);
      expect(html).toContain('"@type":"BreadcrumbList"');
      expect(html).not.toMatch(/data-params='[^']*'[^>]*><\/span>/);
      const questions = (html.match(/data-faq-q="faq"/g) ?? []).length;
      expect(questions).toBe(salaireNet(p) < baremes.smic.mensuel_net_35h_estimation ? 5 : 4);
      expect((html.match(/"@type":\s*"Question"/g) ?? []).length).toBe(questions);
    }
  });

  test("la description reprend le montant net affiché dans l'introduction", () => {
    for (const p of PAGES_CHOMAGE_SALAIRE) {
      const html = page(p.slug);
      const description = /<meta name="description" content="([^"]*)"/.exec(html)![1];
      const net = /environ ([^€]+?) € net par mois/.exec(description)![1];
      const espaces = (t: string) => t.replace(/[\s  ]+/g, " ");
      const intro = espaces(/<h1[\s\S]*?<\/section>/.exec(html)![0].replace(/<[^>]+>/g, ""));
      expect(intro).toContain(espaces(`${net} € net par mois`));
    }
  });

  test("liens vers des pages qui existent", () => {
    for (const slug of SLUGS_CHOMAGE_SALAIRE) {
      for (const href of page(slug).match(/href="\/pages\/[^"#?]+"/g) ?? []) {
        const cible = href.slice(13, -1);
        const existe = fs.existsSync(path.join(racine, "src/pages", `${cible}.html`)) || fs.existsSync(path.join(racine, "src/pages", cible, "index.html"));
        expect({ page: slug, lien: cible, existe }).toEqual({ page: slug, lien: cible, existe: true });
      }
    }
  });

  test("sommaire : un lien par page ; toutes les pages dans le sitemap et dans le build", () => {
    const html = page(SOMMAIRE_CHOMAGE_SALAIRE!.slug);
    for (const p of PAGES_CHOMAGE_SALAIRE) expect(html).toContain(`href="/pages/${p.slug}"`);
    const sitemap = lire("public/sitemap.xml");
    for (const slug of SLUGS_CHOMAGE_SALAIRE) expect(sitemap).toContain(`<loc>${urlPage(slug)}</loc>`);
  });

  test("simulateur chômage : un lien vers chaque page de salaire et vers le tableau", () => {
    const html = lire("src/pages/are.html");
    for (const slug of SLUGS_CHOMAGE_SALAIRE) expect(html).toContain(`href="/pages/${slug}"`);
  });

  test("anciennes pages are-salaire-* : 301 vers la nouvelle page (aucune règle plus haut ne les capture), supprimées, plus liées", () => {
    const { redirects } = JSON.parse(lire("vercel.json")) as { redirects: { source: string; destination: string }[] };
    const sitemap = lire("public/sitemap.xml");
    const premiere = (chemin: string) => redirects.find((r) => new RegExp(`^${r.source}$`).test(chemin));
    expect(REDIRECTIONS_CHOMAGE_SALAIRE.map((r) => r.de).sort()).toEqual(["are/are-salaire-1500", "are/are-salaire-1800", "are/are-salaire-2000", "are/are-salaire-2500"]);
    for (const r of REDIRECTIONS_CHOMAGE_SALAIRE) {
      expect(premiere(`/pages/${r.de}`)?.destination).toBe(`/pages/${r.vers}`);
      expect(fs.existsSync(path.join(racine, "src/pages", `${r.de}.html`))).toBe(false);
      expect(fs.existsSync(path.join(racine, "src/pages", r.de))).toBe(false);
      expect(sitemap).not.toContain(`/pages/${r.de}<`);
    }
    for (const slug of SLUGS_CHOMAGE_SALAIRE) expect(premiere(`/pages/${slug}`)).toBeUndefined();
    const anciennes = new RegExp(`href="(?:https://www\\.lescalculateurs\\.fr)?/pages/(?:${REDIRECTIONS_CHOMAGE_SALAIRE.map((r) => r.de).join("|")})(?:\\.html)?/?"`);
    const parcourir = (dir: string): string[] =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? parcourir(path.join(dir, e.name)) : e.name.endsWith(".html") ? [path.join(dir, e.name)] : []));
    expect(parcourir(path.join(racine, "src/pages")).filter((f) => anciennes.test(fs.readFileSync(f, "utf8")))).toEqual([]);
  });
});
