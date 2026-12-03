#!/usr/bin/env bun
/**
 * Builds `claude-plugin/`, the folder that Anthropic's plugin directory
 * reads (claude.ai/directory/manage, Plugin path `claude-plugin`).
 *
 *   bun run scripts/build-claude-plugin.ts          # writes claude-plugin/
 *   bun run scripts/build-claude-plugin.ts --check  # fails if it is stale
 *
 * The repository root is also a plugin, but an organization that is not
 * Verified may not submit it: the directory refuses `index.mjs`, the
 * `scripts` field of `package.json` and any frontmatter key outside its list.
 * This folder holds only what it accepts: the MCP-only skills, the manifest,
 * the icon, a README and the LICENSE. The plugin signs in to the hosted
 * server with OAuth, so it reads no key from the user's machine.
 *
 * The folder is built, never edited by hand. The "Regen index.json" workflow
 * runs this script on each push that changes a skill and commits the result.
 */
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { SHIPPED, unlinkUnshipped } from "./shipped-skills";

const ROOT = join(import.meta.dir, "..");
const OUT = join(ROOT, "claude-plugin");
const CHECK_ONLY = process.argv.includes("--check");
const MCP_URL = "https://visualsandbox.com/mcp";
// The directory takes these frontmatter keys from an organization that is
// not Verified. `renamed_from` is for the CLI, so it stays in the source.
const FRONTMATTER_KEYS = new Set(["name", "description", "license"]);

const base = JSON.parse(readFileSync(join(ROOT, ".claude-plugin", "plugin.json"), "utf-8"));

// No `version`: the directory then versions the plugin by its commit, so a
// skill change needs no bump to reach people.
const manifest = {
  name: base.name,
  description:
    "Make images, video and audio with AI models through Visual Sandbox, plus SVG vectors, 3D models and designs. " +
    "Adds the hosted Visual Sandbox MCP server and the skills that teach Claude to prompt each model family.",
  author: { name: "Visual Sandbox", email: "hello@visualsandbox.com", url: "https://visualsandbox.com" },
  homepage: base.homepage,
  privacyPolicyUrl: base.privacyPolicyUrl,
  repository: base.repository,
  license: base.license,
  keywords: base.keywords,
  mcpServers: { "visual-sandbox": { type: "http", url: MCP_URL } },
};

const README = `# Visual Sandbox

Visual Sandbox makes images, video and audio with AI models, from Claude. It
also makes SVG vectors, 3D models and web designs. Image models include Nano
Banana, GPT Image and FLUX. Video models include Seedance, Veo, Kling and
P-Video. Audio models include ElevenLabs for voice, music and sound effects.

## What this plugin adds

- The hosted MCP server at \`${MCP_URL}\`. It runs every model on Visual
  Sandbox's servers.
- ${SHIPPED.length} skills that tell Claude how to prompt each model family and
  how to do common jobs, such as a product photo shoot, a video ad, a talking
  avatar or a short film.

## What it sends and where

- The plugin runs nothing on your computer. It has no hooks, no scripts and no
  local server.
- Your prompts and the files that you attach go to visualsandbox.com, which
  runs the model and returns the result.
- The first tool call opens a Visual Sandbox sign-in in your browser (OAuth).
  The plugin reads no key or token from your computer.

## Cost

Each generation is charged to your Visual Sandbox account at the price that
the model page shows. A larger run asks before it starts, if Review mode is on.

## Links

- Website: https://visualsandbox.com
- Privacy policy: https://visualsandbox.com/privacy/
- Terms of service: https://visualsandbox.com/terms/
- Support: hello@visualsandbox.com
`;

function cleanFrontmatter(text: string, file: string): string {
  if (!text.startsWith("---\n")) throw new Error(`${file} has no frontmatter`);
  const end = text.indexOf("\n---\n", 4);
  if (end < 0) throw new Error(`${file} has no end to its frontmatter`);
  const kept: string[] = [];
  let keep = true;
  for (const line of text.slice(4, end).split("\n")) {
    const key = /^([A-Za-z_][\w-]*):/.exec(line)?.[1];
    if (key) keep = FRONTMATTER_KEYS.has(key);
    if (keep) kept.push(line);
  }
  return `---\n${kept.join("\n")}${text.slice(end)}`;
}

function build(dir: string) {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(join(dir, ".claude-plugin"), { recursive: true });
  writeFileSync(join(dir, ".claude-plugin", "plugin.json"), JSON.stringify(manifest, null, 2) + "\n");
  cpSync(join(ROOT, ".claude-plugin", "icon.png"), join(dir, ".claude-plugin", "icon.png"));
  cpSync(join(ROOT, "LICENSE"), join(dir, "LICENSE"));
  writeFileSync(join(dir, "README.md"), README);
  for (const name of SHIPPED) {
    const from = join(ROOT, "skills", name);
    for (const rel of readdirSync(from, { recursive: true }) as string[]) {
      const src = join(from, rel);
      if (!rel.includes(".")) continue; // a folder
      // The directory holds any other kind of file for a reviewer.
      if (!rel.endsWith(".md")) throw new Error(`skills/${name}/${rel}: only Markdown goes into the Claude plugin`);
      let text = unlinkUnshipped(readFileSync(src, "utf-8"));
      if (rel === "SKILL.md") text = cleanFrontmatter(text, `skills/${name}/SKILL.md`);
      const to = join(dir, "skills", name, rel);
      mkdirSync(join(to, ".."), { recursive: true });
      writeFileSync(to, text);
    }
  }
}

function files(dir: string): Map<string, Buffer> {
  const out = new Map<string, Buffer>();
  if (!existsSync(dir)) return out;
  for (const rel of readdirSync(dir, { recursive: true }) as string[]) {
    const path = join(dir, rel);
    try {
      out.set(relative(dir, path), readFileSync(path));
    } catch {
      // a folder
    }
  }
  return out;
}

if (CHECK_ONLY) {
  const fresh = join(mkdtempSync(join(tmpdir(), "visual-sandbox-claude-")), "claude-plugin");
  build(fresh);
  const want = files(fresh);
  const have = files(OUT);
  const stale = [...new Set([...want.keys(), ...have.keys()])].filter((f) => !want.get(f)?.equals(have.get(f) ?? Buffer.alloc(0)) || !have.has(f));
  rmSync(join(fresh, ".."), { recursive: true, force: true });
  if (stale.length) {
    console.error(`claude-plugin/ is stale (${stale.length} files). Run: bun run claude:build\n${stale.slice(0, 10).join("\n")}`);
    process.exit(1);
  }
  console.log(`claude-plugin/ is up to date (${SHIPPED.length} skills).`);
} else {
  build(OUT);
  console.log(`Wrote claude-plugin/ (${SHIPPED.length} skills).`);
}
