import path from "path";
import { execFileSync } from "child_process";

const racine = path.resolve(__dirname, "..");

describe("sitemap : lastmod = date réelle de modification de chaque page", () => {
  test("chaque <lastmod> correspond au dernier commit du fichier source de la page (npm run sitemap:lastmod)", () => {
    expect(() =>
      execFileSync("node", ["scripts/sitemap-lastmod.cjs", "--check"], {
        cwd: racine,
        stdio: "pipe",
      }),
    ).not.toThrow();
  });
});
