# Visual Sandbox Skills and Claude plugin

Everything an AI agent needs to generate media with
[Visual Sandbox](https://visualsandbox.com): the knowledge packs that teach it
how to prompt each model, and the plugin that gives it the tools to run them.

This repository is two things at once.

**A Claude Code plugin.** `.claude-plugin/` + `.mcp.json` at the root ship the
skills, four slash commands, and the hosted MCP server as one install:

```bash
claude plugin marketplace add visualsandbox/skills
claude plugin install visual-sandbox@visual-sandbox
```

That adds the `visual-sandbox` MCP server at `https://visualsandbox.com/mcp`.
The first tool call opens a browser, you press Approve, and it is connected.
No token to copy. Then `/image a red bicycle in the rain` works straight away.

**A skill library for the `visual` CLI.** Each skill is a single `SKILL.md` (plus
optional `references/`) with YAML frontmatter the agent runtime reads to decide
when the skill applies. The CLI embeds them in its binary and `visual setup`
writes them to `~/.claude/skills/`.

Both surfaces do the same work. The `visual` trunk skill opens with
[Two ways to run](skills/vsb/SKILL.md#two-ways-to-run-mcp-tools-or-the-cli),
which sends an agent holding MCP tools to
[the MCP reference](skills/vsb/references/mcp.md) and everyone else to the CLI.

## Commands the plugin adds

| Command | What it does |
|---------|--------------|
| `/image <what to show>` | Pick a model, write the prompt well, generate, show the picture |
| `/video <what happens>` | Price it first, wait for a yes, then generate |
| `/models [filter]` | The catalogue with prices, cheapest first |
| `/balance` | Credit left, and what the last ten runs cost |

## The MCP tools

`list_models`, `get_model`, `estimate_cost`, `generate`, `get_job`,
`list_jobs`, `list_voices`, `upload_media`, `list_sandbox_items`, `get_selection`,
`read_sandbox_docs`, `write_sandbox_doc`, `organize`, `create_design`, `get_design`,
`update_design`, `move_layer`, `export_design`, `list_presets`, `get_preset`,
`get_balance`, `top_up`, `list_skills`, `get_skill`, the video edit tools,
the asset library and brand themes (`search_assets`, `update_asset`,
`list_themes`, `get_theme`, `update_theme`, `extract_theme`), film projects
(`create_film_project`, `get_film_project`, `update_film_project`,
`list_film_projects`, `assemble_film`), `render_html_video`,
`render_html_image` and `submit_feedback` — one for each `visual` command. Add the
server on its own, without the plugin:

```bash
claude mcp add --transport http visual-sandbox https://visualsandbox.com/mcp
```

Every generation is charged to the connected account. Nothing is free.

## Skills

| Skill | Purpose |
|-------|---------|
| [`vsb`](skills/vsb/) | Top-level guide to the `visual` CLI — auth, run, status, presets, agent rules |
| [`vsb-image`](skills/vsb-image/) | Pick the right image model and prompt it well |
| [`vsb-video`](skills/vsb-video/) | Generate / edit video — async + status polling |
| [`vsb-audio`](skills/vsb-audio/) | Generate sound effects, ambient audio, speech |
| [`vsb-3d`](skills/vsb-3d/) | Make a 3D model from a prompt or a photo |
| [`vsb-vector`](skills/vsb-vector/) | Make SVGs — Quiver for icons, raster-then-Recraft-vectorize for detailed art, colour count asked first |
| [`vsb-design`](skills/vsb-design/) | Design pages, screens and code drawings on the canvas in named layers — export as HTML, React, SVG or PNG, free |
| [`vsb-presets`](skills/vsb-presets/) | Run, save, override, and share reproducible model configurations |
| [`vsb-nano-banana`](skills/vsb-nano-banana/) | Prompt the Nano Banana family well — edit-mode rules, text rendering, multi-reference blending |
| [`vsb-image-prompting`](skills/vsb-image-prompting/) | Canonical prompt-craft trunk for every image model — anatomy, reference keep/ignore rules |
| [`vsb-image-iteration`](skills/vsb-image-iteration/) | Edit an image more than once without generation loss — prompt stacking, contact sheet, crop-and-composite |
| [`vsb-ugc-people`](skills/vsb-ugc-people/) | UGC-style single-person ad photos — selfie POV + talking-head formats for 9:16 TikTok/Reels |
| [`vsb-setup`](skills/vsb-setup/) | Onboarding over MCP — connection check, first image, first video |
| [`vsb-ugc-ad`](skills/vsb-ugc-ad/) | Creator-style 9:16 video ad — script, approved first frame, then speech |
| [`vsb-product-photoshoot`](skills/vsb-product-photoshoot/) | A set of product photos from one photo, product kept identical |
| [`vsb-ad-variations`](skills/vsb-ad-variations/) | 3 to 6 versions of one ad, one change each, for an A/B test |
| [`vsb-seedance`](skills/vsb-seedance/) | Run the Seedance family — tiers, reference lists, locked aspect and duration per task, price jumps |
| [`vsb-seedance-prompting`](skills/vsb-seedance-prompting/) | Prompt craft for Seedance — asset bindings, shot lists, timestamps, edits, extensions, templates |
| [`vsb-p-video`](skills/vsb-p-video/) | Run P-Video, the cheapest video model — draft toggle, pricing, async + poll |
| [`vsb-p-video-prompting`](skills/vsb-p-video-prompting/) | Prompt craft for P-Video — Pruna's slot formula, talking-avatar narration |
| [`vsb-crop`](skills/vsb-crop/) | Trim a clip or change its shape — local ffmpeg, free |
| [`vsb-cut`](skills/vsb-cut/) | Join clips with one of 23 named film transitions — local ffmpeg, free |
| [`vsb-speed`](skills/vsb-speed/) | Slow motion, reverse, boomerang, freeze frame, seamless loop — local ffmpeg, free |
| [`vsb-timeline`](skills/vsb-timeline/) | Build a longer edit — shots end to end, sound under, titles over, one render |
| [`vsb-subtitles`](skills/vsb-subtitles/) | Burn TikTok-style word-by-word captions into a video |
| [`vsb-download`](skills/vsb-download/) | Download a TikTok/IG/YouTube video and read it with frame grids |
| [`vsb-film`](skills/vsb-film/) | Make a short film end to end — script, shot list, one cast across shots, sound, edit, captions |
| [`vsb-edit-video`](skills/vsb-edit-video/) | Edit video on the server over MCP — join, voiceover, music, captions, trim to 9:16, logo |
| [`vsb-characters`](skills/vsb-characters/) | Keep one person, mascot or product the same in every shot with saved characters |
| [`vsb-animate-photo`](skills/vsb-animate-photo/) | One photo to a 5-second clip over MCP, subject kept unchanged |
| [`vsb-short-film`](skills/vsb-short-film/) | A short film inside a chat over MCP: shot list, one total price, approved stills, then clips joined |
| [`vsb-talking-avatar`](skills/vsb-talking-avatar/) | A photo and a script to a talking video over MCP, in a stock, ElevenLabs or cloned voice |
| [`vsb-clone-voice`](skills/vsb-clone-voice/) | Clone a voice over MCP with consent, then read any script in it |
| [`vsb-video-to-reels`](skills/vsb-video-to-reels/) | A long video or a video link to 9:16 reels with captions over MCP: transcript, picked passages, one cut |
| [`vsb-html-video`](skills/vsb-html-video/) | HTML rendered to a video or a picture: motion graphics, kinetic type, title and social cards (free) |
| [`vsb-social-post`](skills/vsb-social-post/) | A social post: one generated photo with the words set on top as HTML layers, every size from the same photo (type free) |
| [`vsb-library-themes`](skills/vsb-library-themes/) | A brand theme read from a website, applied to every prompt; saved media found, named and tagged |
| [`vsb-swap-motion`](skills/vsb-swap-motion/) | A new person in a video, a motion copied onto a photo, or a video restyled, consent first |
| [`vsb-feedback`](skills/vsb-feedback/) | A bug, a weak result, a missing feature or praise sent to the Visual Sandbox team |

## Install

```bash
# One-shot install of the binary + default skill bundle + auth
curl -fsSL https://visualsandbox.com/install.sh | sh
visual setup
```

`visual setup` writes the default bundle (`visual`, `vsb-presets`, `vsb-image`, `vsb-image-prompting`, `vsb-video`, `vsb-audio`) into `~/.claude/skills/` so Claude Code finds them in every project. Pass `--project` to install into `./.claude/skills/` instead (committable, per-project, shared via git).

```bash
# Skills only — skip auth (re-run after editing locally)
visual setup --skills-only

# Pick individual skills
visual skills install nano-banana
visual skills install ugc-people --project

# Refresh installed skills to the latest version baked into the binary
visual skills update
```

Agents working with `visual` should follow [`cli-install.md`](cli-install.md) for the full install playbook — covers PATH issues, token recovery, and the first-run verify.

### Other agents

The same repository installs in other agents. Each one reads its own file at
the root, and every file names the one server, `https://visualsandbox.com/mcp`.

| Agent | Install | Its file |
|-------|---------|----------|
| Any agent with the open skills CLI | `npx skills add visualsandbox/skills` | `skills/<name>/SKILL.md` |
| Cursor, Grok Bot | Add the marketplace `visualsandbox/skills` | `.cursor-plugin/` |
| Hermes and other Agent Plugins hosts | Point the host at this repository | `plugin.json`, `mcp.json` |
| OpenClaw | `openclaw plugins install @visualsandbox/visual-sandbox` from ClawHub, or install this repository. Each CLI release publishes it to ClawHub (`.github/workflows/clawhub.yml`) | `openclaw.plugin.json`, built by `scripts/build-openclaw-plugin.ts` |
| Glama | The server listing reads it | `glama.json` |
| ChatGPT and Codex | The OpenAI plugin directory | `openai/` (see its README) |

### Planned: the film pyramid

Every skill above answers one question: how do I run this model well? None of
them answers what comes first — what am I making, and what should the shot be?

[`docs/film-pyramid.md`](docs/film-pyramid.md) plans six skills that sit above
the model, from an idea down to a finished cut, and says how they hand work to
each other. The first one, [`vsb-film`](skills/vsb-film/), is built as one
skill that holds the whole flow. The split into tiers is still a plan.

## Layout

```
skills/
├── <name>/
│   ├── SKILL.md          # frontmatter + body
│   └── references/        # optional supporting docs
├── index.json             # sha256 + bytes per file (generated)
```

## How the CLI consumes this

`visual` embeds these skills directly into the binary at build time — every
release ships a snapshot of `skills/`, sha256-verified against `index.json`.
`visual setup` / `visual skills install` write from the embedded bundle with
zero network calls.

Power users can opt into the live registry instead of the embedded copy:

```bash
visual skills install nano-banana --remote
# or for the whole session:
VISUAL_SKILLS_REMOTE=1 visual setup --skills-only
```

Remote mode pulls from `https://raw.githubusercontent.com/visualsandbox/skills/main/skills/`,
caches in `~/.visual/skills-cache/`, and verifies sha256 against the live `index.json`.
Pin to a tag, branch, or sha with `VISUAL_SKILLS_REF=v0.3 visual setup --skills-only`.

## Contributing

Edits land in `skills/<name>/SKILL.md`. After editing locally:

```bash
bun run gen
```

That regenerates `skills/index.json` with fresh sha256s. The CI workflow
in `.github/workflows/index.yml` also regenerates the index on every
push to `main`, so manual runs are mainly for previewing the diff
before opening a PR.

## License

Proprietary. You may install the skills into your own agents and use them with
Visual Sandbox. See [LICENSE](LICENSE) for the full terms.
