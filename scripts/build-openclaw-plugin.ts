#!/usr/bin/env bun
/**
 * Builds output/openclaw/, the package that goes to ClawHub as `visual-sandbox`.
 *
 *   bun run scripts/build-claude-plugin.ts     # first: the folder this copies
 *   bun run scripts/build-openclaw-plugin.ts   # writes output/openclaw/
 *
 * ClawHub scans every file of a package. The repository root also holds the
 * CLI guide and the CLI-only packs, such as vsb-download, which uses browser
 * cookies, so a publish of the root got the scan mark "suspicious". This
 * package holds only what the OpenClaw plugin declares: the claude-plugin/
 * folder (the MCP-only skills, the Claude bundle manifest, the icon and the
 * LICENSE), openclaw.plugin.json and a package.json with no scripts and no
 * entry. `.github/workflows/clawhub.yml` publishes it at each release.
 */
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { SHIPPED } from "./shipped-skills";

const ROOT = join(import.meta.dir, "..");
const FROM = join(ROOT, "claude-plugin");
const OUT = join(ROOT, "output", "openclaw");

const json = (path: string) => JSON.parse(readFileSync(join(ROOT, path), "utf-8"));
const root = json("package.json");
const manifest = json("openclaw.plugin.json");
// ClawHub shows the package.json description as the summary of the package.
const SUMMARY: string = manifest.description;

const declared = manifest.skills.map((path: string) => path.replace(/^skills\//, ""));
if (declared.join() !== SHIPPED.join()) {
  throw new Error("openclaw.plugin.json `skills` must list scripts/shipped-skills.ts in the same order");
}
for (const name of SHIPPED) {
  if (!existsSync(join(FROM, "skills", name, "SKILL.md"))) {
    throw new Error(`claude-plugin/skills/${name} is missing. Run: bun run claude:build`);
  }
}

rmSync(OUT, { recursive: true, force: true });
cpSync(FROM, OUT, { recursive: true });
writeFileSync(join(OUT, "openclaw.plugin.json"), JSON.stringify(manifest, null, 2) + "\n");
// The Claude manifest says "teach Claude". OpenClaw reads it for the bundle.
const bundle = JSON.parse(readFileSync(join(OUT, ".claude-plugin", "plugin.json"), "utf-8"));
writeFileSync(join(OUT, ".claude-plugin", "plugin.json"), JSON.stringify({ ...bundle, description: SUMMARY }, null, 2) + "\n");
writeFileSync(
  join(OUT, "package.json"),
  JSON.stringify(
    {
      name: root.name,
      version: root.version,
      description: SUMMARY,
      license: root.license,
      homepage: "https://visualsandbox.com",
      repository: "https://github.com/visualsandbox/skills",
    },
    null,
    2,
  ) + "\n",
);
writeFileSync(
  join(OUT, "README.md"),
  `# Visual Sandbox

${SUMMARY}

- Connects the hosted MCP server at \`https://visualsandbox.com/mcp\`. You sign in once in the browser (OAuth).
- Adds ${SHIPPED.length} skills, such as a product photo shoot, a video ad, a talking avatar and a short film.
- Runs nothing on your computer: no scripts, no hooks, no local server.
- Each generation is charged to your Visual Sandbox account at the price on the model page.

https://visualsandbox.com · [Privacy](https://visualsandbox.com/privacy/) · [Terms](https://visualsandbox.com/terms/) · hello@visualsandbox.com
`,
);
console.log(`Wrote output/openclaw/ (${SHIPPED.length} skills, v${root.version}).`);
