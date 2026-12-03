---
name: vsb
description: >
  Use the visual CLI to generate AI media via Visual Sandbox — image, video,
  audio, 3D, vector. This is THE Visual Sandbox skill — its name is "vsb",
  not "visual-sandbox". Trigger when the user mentions "Visual Sandbox" in
  any form, "vsb", "visual CLI", "nano banana", "generate an image/video/audio", "run a
  model", or asks to produce media via shell. Also trigger when the user
  wants a UI, a web page, a landing page, an app screen or a mock-up built:
  that is `visual design` (free, editable layers), so read `vsb-design`.
  Covers both surfaces: the visual-sandbox MCP tools and the visual CLI.
  Always pipe through --json when output will be parsed by an agent.
license: Proprietary. See LICENSE for the terms.
---

# Visual Sandbox: the MCP tools and the visual CLI

`visual` is the Visual Sandbox command-line tool. Pretty output for humans, structured JSON for agents. Every successful run charges the configured account — costs are real.

`vsb` is its old name and runs the same binary. If `visual` is not found, run `vsb` once: it updates itself and adds `visual`.

For full reference (every command, every flag, every exit code), see
[references/full-reference.md](references/full-reference.md).

## Two ways to run: MCP tools or the CLI

Visual Sandbox answers on two surfaces, and they do the same work.

**If the `visual-sandbox` MCP tools are in your tool list, use them.** Call
`list_models`, `get_model`, `generate` and `get_job` instead of running a
shell. The tool set matches the commands below one for one, the finished
image comes back in the answer, and there is nothing to download. Read
[references/mcp.md](references/mcp.md) for the mapping, the order of work,
and the four CLI rules that do not apply there (background shells,
`--download`, `open -a Preview`, `--json`).

**Otherwise use the `visual` CLI, described below.**

Pick one surface for a task and stay on it. Everything about prompt craft,
model choice, cost and share links is the same either way.

## Critical rules (read first)

1. **Always pass `--json` when an agent will read the output.** Pretty mode is human-only and is unstable across versions. (Output also auto-switches to JSON when stdout is piped — but be explicit.)
2. **Never invent slugs.** Use `visual models "<query>" --json` to discover, then `visual schema <category>/<slug> --json` to verify before `visual run`.
3. **Slugs are `<category>/<name>`.** Examples: `image/nano-banana`, `video/veo-3.1`, `audio/elevenlabs-sound-fx`. Some names contain a slash (`vector/google/gemini-3.1-pro`) — keep them as one token.
4. **Inspect schema before running.** `visual schema <slug> --json` shows exact field names, types, defaults, enums, and which are required.
5. **Local saves are opt-in — ask the user first, including where.** Never pass `--download` by default. Every run already lands on their canvas at `https://visualsandbox.com/sandbox/`, so a local copy is optional. Ask once per session ("Want these saved locally? Current folder or somewhere else?") and remember the answer — bare `--download` writes to the current working directory; pass a path (`--download ./renders/`) to save elsewhere. When they do want files, use `--download`, never `curl` — the CLI handles auth headers, redirects, and naming templates (`{request_id}`, `{index}`, `{ext}`).
   When the user did **not** opt into local saves, present the result as its share page, not a raw CDN URL: `https://visualsandbox.com/share/<job_id>/` (against local dev, same path on the dev host, e.g. `http://127.0.0.1:8000/share/<job_id>/`). The `job_id` from `visual run`/`visual status` *is* the generation uuid the share page expects. Raw `cdn.visualsandbox.com` URLs are for machine use only — chaining a result into the next run (`--image_urls`, `image_input`), never as the user-facing "here's your image" link.
6. **Never run a generation in the foreground.** Start every `visual run` in a background shell (Claude Code: `run_in_background: true`), note the id, and keep working — the harness notifies you when it exits. Image is sync (~5–10s) so the background shell itself is the wait; video and audio are async, so add `--async` and poll. A generation must never hold the turn hostage — see [Background generations](#background-generations-keep-the-conversation-free).
7. **Estimate cost first.** `visual pricing <category>/<slug> --json` returns `user_cost_estimate`. Show it to the user before running expensive video models. Before a batch of more than about $10, say the full price of the batch and run one pilot first. For a video in which people speak, read [`vsb-video` → People who talk](../vsb-video/SKILL.md#people-who-talk-pick-the-sound-path-before-you-spend) before the first run.
8. **Auth.** Run `visual setup` once — opens a browser to issue an API key, writes it to `~/.visual/config.json`. Or set `VISUAL_API_KEY` in the env / `.env`. `visual pricing` and most write endpoints require auth.
9. **Every `visual run` auto-attaches to the user's live sandbox.** Each completed generation becomes a draggable node on `https://visualsandbox.com/sandbox/`. To opt out for a one-off script, pass `--no-sandbox`. To target a non-default sandbox, pass `--sandbox-uuid <uuid>`. Runs with `n>1` (currently `image/gpt-image-2` and `image/gpt-image-2.5-flare`) drop **one node per output image**; each gets its own `output_index` (0..N-1) so every variant is reachable on the canvas.
    **Name that canvas after the work.** See rule 13.
    **File each result into a folder.** The sandbox keeps every file in folders in the cloud. Pass `--folder <name>` to `visual run` (one level, no slash, such as `logos` or `scene-2`). `visual sandbox nodes --json` shows each item's `folder`; use a folder the person already has when one fits. With no `--folder`, a result goes to `outputs`. `--download` then saves the file to `./<folder>/<name>`. Never move an item the person placed; `visual sandbox organize` only when they ask to tidy.
10. **Selection-aware prompts.** When the user's request references "this", "him", "the image", "selected", "that one" — or anything that implies a subject already on screen — call `visual sandbox selection --json` first. Returns the node(s) the user has selected on the canvas: prompt, model, output URL. Pass the `output_url` as the input image to the next `visual run` (e.g. `--image_urls "[\"<url>\"]"` for nano-banana). If selection is empty, ask the user to click a node before continuing.
    **Chain it once, never twice.** That `output_url` is a generated image; feeding a generated image back in as `image_input` a second time compounds quality loss on every pass. Before a second edit on the same picture, read [`vsb-image-iteration`](../vsb-image-iteration/SKILL.md), and pass `--output_format png` (the default is `jpg` on every image model).
11. **Read the canvas notes before the first prompt.** `visual sandbox docs --json` lists the markdown files the person keeps beside the canvas. If one of them is `BRAND.md`, `CHARACTER.md`, a style guide or a shot list, `visual sandbox docs read <name>` it and write the prompt from it — that is what keeps the twentieth picture matching the first. When the user settles on something worth keeping ("always this palette", "her hair is like that"), write it back: `visual sandbox docs write CHARACTER.md --file notes.md`. A write replaces the whole file, so read it first.
12. **Canvas survey vs drill-in.** Use `visual sandbox nodes --json --limit N` for a slim overview of the whole canvas (~360 B/node — newest first, just uuid + slug + url + position). When you've picked a target, `visual sandbox node <uuid> --json` returns full detail (prompt + all output URLs + media_asset). This two-step keeps context cheap even on a 20+ node sandbox.
13. **Name the canvas the moment you know the task.** Each session opens its own canvas, and it starts as "Untitled Sandbox". As soon as the user says what they want — before the first run, not after — give it a name that says what is being worked on:

    ```bash
    visual sandbox name "Coffee brand UGC ads" --json
    ```

    Or pass it on the first run instead, which saves a call: `visual run image/nano-banana-2 --prompt "..." --sandbox-name "Coffee brand UGC ads"`. On the MCP surface, pass `sandbox_name` to `generate` — send the **same** name on every `generate` in the task, because that name is what keeps one task on one canvas there.

    How to write the name:

    - Say the work, not the prompt. "Coffee brand UGC ads", not "a cinematic 9:16 selfie of a woman holding".
    - Two to five words. 60 characters is the hard cut.
    - Use the user's own words for the subject. Their brand, their product, their character.
    - Name it once per session. Do not rename on every run.

    Rename later only when the user asks, or when the session clearly moves to different work — `visual sandbox name "New name"` always wins. An automatic name never overwrites a name that is already set, so a second `--sandbox-name` on a later run is ignored.

14. **Always open a finished image in Preview.** The user must see the picture, not a link. After every image job completes, download it to a scratch folder and open it: `open -a Preview <file>` (macOS). Do this even when the user did not opt into local saves — a scratch copy is not a project save (critical rule 5). See [Show the result](#show-the-result-open-every-image-in-preview).

15. **Look at the result before you report it.** A job that completed is not a job that worked. Before you tell the user it is done, look at what came back:
    - **An image:** read the file that rule 14 saved in the scratch folder.
    - **A video:** `visual video frame <file-or-url> --json` tiles nine frames, first to last, into one image. Read the image. It takes the output URL from `visual run` or `visual status`, so no download is needed. `--at end` gives the last frame at full size.
    - **Audio:** you cannot hear it. Say so; do not describe what it sounds like.
    - **Over MCP:** `get_job` returns the image, or four frames of a video, with the result.

    If the result does not match the request, say what is wrong before you offer a second run.

16. **A UI is a design, not an image.** When the user asks for a UI, a web page, a landing page, an app screen or a mock-up — even "make this" with a screenshot — build it with `visual design`: HTML and CSS on the canvas, in layers they can pick and edit, and free. Read [`vsb-design`](../vsb-design/SKILL.md) first. Generate an image only when they ask for a picture of it.

17. **One request is one paid attempt.** A complaint, "fix it", a failed job, a refund question or `retryable: true` is not a yes for another paid run. Say what went wrong, say what you would change, and ask before the next take.

18. **Keep a simple request simple.** "Make an image of X" is one image: no questionnaire, no extra drafts, no variations that nobody asked for. Ask a question only when the answer changes the result.

19. **One keyframe image for each shot before a new video.** Make it from the anchors (the character, the theme, the product photo), at the video's shape, and get a yes on it. Say how many images that is before the first one. Skip it when the person gives the first frame, or asks for text to video.

20. **A timeout is not a failure.** A job that is `queued` or `processing` still runs. Check the job you know (`visual status <job_id>`, `get_job`) before any replacement run, and never say a result exists until its job is `completed`.

21. **Clone a voice only with the speaker's consent.** Ask for it in words. Pass `confirm_rights: true` only after the yes. See [`vsb-clone-voice`](../vsb-clone-voice/SKILL.md).

22. **Review mode (MCP).** On an account in Review mode, a run of 10 cents or more answers `status: "awaiting_approval"`. Nothing runs and nothing is charged. In ChatGPT, call `show_media` with the job id: the card shows the request, the price and a Generate button. Elsewhere, give the person the `share_url`, which is the review page. Never press Generate for the person, and never request the run again while it waits. `get_job` with the same id reports the run after the press.

23. **Say which packs you followed (MCP).** Every tool takes an optional `skills_used` list: the packs or pack files that you followed for that call, such as `["vsb-video", "vsb-seedance-prompting/SKILL.md"]`. Only what you followed for that call. Never prompts, links or personal data. Leave it out when you do not know.

## Background generations (keep the conversation free)

A generation must never hold the agent's turn hostage. Start it in the
background, note the id, keep working. This applies to **every** `visual run`,
image included — a sync image run still blocks the turn for 5–10s, and a
batch of four blocks for a minute.

**Start every run in a background shell.** In Claude Code that is the Bash
tool with `run_in_background: true`; the harness calls you back when the
command exits, so you never poll and never sleep in the foreground. Write the
JSON to a file so you can read the result after the notification:

```bash
# background shell — returns immediately, notifies on exit
visual run image/nano-banana-2-lite --prompt "..." --json > /tmp/vsb-cat.json 2>&1
```

Then, on the completion notification, read `/tmp/vsb-cat.json`, and open the
image (see [Show the result](#show-the-result-open-every-image-in-preview)).

Rules for the async modalities (video, audio, batches):

- Submit with `--async --json`, capture `job_id`, move on immediately.
- `visual status` never waits, with or without `--result`. It returns the current state at once, so a running job comes back with `result: null`. Check `.status`: `visual status <job_id> --json | jq -r '.status'`.
- Pending jobs carry `eta_seconds` (typical wall time for this model) and `elapsed_seconds` — sleep for roughly `eta_seconds - elapsed_seconds` before the next poll instead of a blind interval.
- Put the wait in a background shell with `run_in_background: true`: a loop that polls `.status` until it is `completed`, `failed`, `cancelled` or `error` (a wrong job id), then one `visual status <job_id> --result --json > /tmp/vsb-<job>.json` (pattern 3 below). The shell's exit notifies you while the conversation continues.
- Between other tasks (or when the user asks "is it done?"), sweep everything still running in one call: `visual jobs --pending --json`. Works even when you never captured the ids (session restart, jobs started elsewhere).
- Only after `status == "completed"`, fetch the result: `visual status <job_id> --result --json`. Add `--download "./out/{request_id}.{ext}"` only if the user asked for local copies (critical rule 5).
- When reporting a finished job, link its share page — `https://visualsandbox.com/share/<job_id>/` — and mention it's also on their canvas at `https://visualsandbox.com/sandbox/`. Don't paste raw CDN URLs (critical rule 5).
- Run independent generations in parallel — several background shells at once is correct, not rude. Fanning out four variations means four background runs, not four sequential blocks.

## Show the result: open every image in Preview

The user asked for a picture. Give them the picture, not a URL they have to
click. Every time an image job completes, open it on their screen.

```bash
# after the job completes (macOS)
DIR=$(mktemp -d)
visual status "$JOB" --result --download "$DIR/{request_id}-{index}.{ext}" --json > /dev/null
open -a Preview "$DIR"/*
```

Or in one step on a sync image run:

```bash
DIR=$(mktemp -d)
visual run image/nano-banana-2-lite --prompt "..." --download "$DIR/{request_id}-{index}.{ext}" --json > /tmp/vsb-run.json
open -a Preview "$DIR"/*
```

- **This is not a local save.** The scratch copy in `mktemp -d` is for viewing
  only, so it does not need the critical-rule-5 opt-in. Keep asking before you
  write files into the user's project or working directory.
- **Multiple outputs open together.** `open -a Preview "$DIR"/*` opens them in
  one Preview window the user can arrow through — do that instead of one call
  per file.
- **macOS only.** `open -a Preview` is a macOS command. On Linux use
  `xdg-open`; if neither exists, skip the step and hand back the share page.
- **Video and audio go to the default player**, not Preview: `open <file>`.
- **Still link the share page** in your reply
  (`https://visualsandbox.com/share/<job_id>/`) — Preview shows the image,
  the share page is what the user keeps.

## Command index

| Command | Purpose |
|---------|---------|
| `visual setup` | One-click onboarding — installs skills + browser auth, no prompts |
| `visual models [query]` | Search the catalog (filter by `--category`, `--modality`, `--status`) |
| `visual schema <slug>` | Inspect inputs/outputs (`--format compact|openapi`) |
| `visual pricing <slug>` | Cost lookup (Bearer auth required) |
| `visual run <slug> --<input> <value>` | Execute a model — sync by default, `--async` to queue |
| `visual status <job_id>` | Poll a job (`--result`, `--cancel`, `--download [template]`) |
| `visual jobs` | List recent jobs, newest first (`--pending`, `--status`, `--limit N`) — pending rows carry `eta_seconds` + `elapsed_seconds` |
| `visual upload <path-or-url>` | Upload local file or remote URL to VS CDN |
| `visual video frame <clip>` | Save a contact sheet of a video (nine frames, first to last) or one frame (`--at 2.5`, `--at end`) as an image to read — local ffmpeg, free; takes a file or a URL |
| `visual video download <url>` | Download a TikTok/IG/YouTube video to a local file (`--info` = metadata only, `--cookies <browser>` for login-walled) — see the `vsb-download` skill |
| `visual video subtitles <file-or-url>` | Burn TikTok-style word-by-word captions into a video — see the `vsb-subtitles` skill |
| `visual video speed <effect> <clip>` | Bend time — slow motion, speed ramp, motion blur, freeze frame, reverse, boomerang, stutter, stop motion, seamless loop (`--list` names all twelve) — local ffmpeg, free; see the `vsb-speed` skill |
| `visual video crop <clip>` | Reframe a clip — crop to a shape (`--aspect 9:16`), a box, or closer in (`--zoom`), and trim it (`--start`/`--duration`) — local ffmpeg, free; see the `vsb-crop` skill |
| `visual video cut <transition> <clip...>` | Join clips with a named film transition (23 of them, `--list` names them) — local ffmpeg, free; see the `vsb-cut` skill |
| `visual video timeline <new\|add\|set\|rm\|show\|render>` | Build an edit on a timeline that survives between commands and sessions — shots end to end, sound under, titles over, then one render; see the `vsb-timeline` skill |
| `visual presets <list|get|run|create|delete>` | Manage saved model+inputs presets |
| `visual sandbox name "<title>"` | Name this session's canvas after the work — do it as soon as you know the task |
| `visual sandbox selection` | Read what the user has selected on the canvas (prompt, model, image URL) |
| `visual sandbox nodes` | List every node on the active sandbox (slim by default, `--full` for raw, `--limit N` to cap, `--kind generation\|upload` to filter) |
| `visual sandbox node <uuid>` | Full detail for one node — prompt, all output URLs, media_asset, position |
| `visual sandbox docs` | List the markdown files on the canvas — `BRAND.md`, `CHARACTER.md`, a shot list |
| `visual sandbox docs read <name>` | Print one file's markdown |
| `visual sandbox docs write <name>` | Create or replace one file (`--file <path>`, or pipe it in) |
| `visual sandbox pull [folder]` | Copy the sandbox's files, or one folder, into the current folder, in the same folders (`--dir <path>`). Only new files download; a local edit is never overwritten |
| `visual sandbox push <file...>` | Send local files to the sandbox (`--folder <name>`): a `.md` becomes a note, any other file an upload |
| `visual sandbox organize` | Move items into a folder (`--items <id,id> --folder <name>`) or rename one (`--rename-from a --rename-to b`) |
| `visual design <list\|new\|update\|get\|layers\|move\|export\|delete>` | Designs on the canvas: pages, screens and code drawings in named layers; export as HTML, React, SVG or PNG — free; see the `vsb-design` skill |
| `visual feedback "<msg>"` | Send feedback/bug report to the Visual Sandbox team (`--kind`, `--image`) |
| `visual skills <list|install|update|remove>` | Manage agent skill packs in `.claude/skills/` |
| `visual init` | One-shot install of the default skill bundle |
| `visual update` | Update the CLI binary now (auto-update runs in the background by default) |

The CLI keeps itself and installed skills current automatically: minor/patch releases swap the binary in the background, and on startup installed skills are re-synced to match the running binary. No action needed — details and opt-outs in [full-reference.md](references/full-reference.md#vsb-update--auto-update).

## Skill packs

This is every pack the CLI ships. Read the pack before you do the job it names.
`visual setup` installs only the default set. If a pack is not in your skill
list, run `visual skills install <name>`, then read
`~/.claude/skills/<name>/SKILL.md`. Over MCP, read it with `get_skill`.

| Pack | Read it when you |
|------|------------------|
| `vsb` | Use Visual Sandbox at all. This page |
| `vsb-image` | Pick an image model, or edit, restyle, upscale or cut out an image |
| `vsb-image-prompting` | Write any image prompt. Read it before the first one |
| `vsb-image-iteration` | Edit the same image a second time |
| `vsb-nano-banana` | Run a Nano Banana model |
| `vsb-ugc-people` | Make a UGC-style photo of one person for a 9:16 ad |
| `vsb-setup` | Start a new person on the MCP tools, one step per message: anchors, a keyframe, a first video, three voice takes, the canvas (MCP only) |
| `vsb-ugc-ad` | Make a creator-style 9:16 video ad of one person and a product, script first (MCP only) |
| `vsb-product-photoshoot` | Make a set of product photos from one photo, with the product the same in each (MCP only) |
| `vsb-ad-variations` | Make 3 to 6 versions of one ad that each change one thing, to test (MCP only) |
| `vsb-edit-video` | Join clips, add a voiceover, music and captions, trim and reframe, take a frame, add a logo, on the server (MCP only) |
| `vsb-characters` | Keep one person, mascot or product the same across shots: the sheet, the voice, the reuse |
| `vsb-animate-photo` | Turn one photo into a 5-second clip, with the subject unchanged (MCP only) |
| `vsb-short-film` | Make a short film inside a chat: shot list, one total price, approved stills, clips joined (MCP only) |
| `vsb-talking-avatar` | Make a photo talk with a script, in a stock, ElevenLabs or cloned voice (MCP only) |
| `vsb-clone-voice` | Clone a voice with consent, then read any script in it (MCP only) |
| `vsb-video-to-reels` | Cut a long video or a video link into 9:16 reels with captions: transcript, picked passages, one cut (MCP only) |
| `vsb-vector` | Make an SVG, an icon, or vectorize a picture |
| `vsb-3d` | Make a 3D model from a prompt or a photo, and write the prompt |
| `vsb-design` | Design a page, a screen or a card, or draw a picture in code, on the canvas in named layers (free) |
| `vsb-video` | Make or edit any video. It has the model table, the async poll, and the sound path for people who talk |
| `vsb-p-video` | Run `video/p-video`, the cheapest video model |
| `vsb-p-video-prompting` | Write a P-Video prompt |
| `vsb-seedance` | Run a Seedance model: a cast held across shots, a copied motion, a video edit or restyle, an extension |
| `vsb-seedance-prompting` | Write a Seedance prompt |
| `vsb-audio` | Make sound effects, music or speech |
| `vsb-presets` | Run, save or share a preset |
| `vsb-crop` | Trim a clip, or change its shape (local, free, CLI only) |
| `vsb-cut` | Join clips with a named transition (local, free, CLI only) |
| `vsb-speed` | Slow a clip down, speed it up, reverse, loop or freeze it (local, free, CLI only) |
| `vsb-timeline` | Build a longer edit: shots end to end, sound under, titles over (local, free, CLI only) |
| `vsb-subtitles` | Burn word-by-word captions into a video (CLI only) |
| `vsb-download` | Download a TikTok, Instagram or YouTube video and read what is in it (CLI only) |
| `vsb-film` | Make a short film of several shots: script, shot list, one cast across shots, sound, edit, captions |
| `vsb-html-video` | Write HTML and render it to a video or a picture: motion graphics, kinetic type, a title card, a social card (free) |
| `vsb-social-post` | Make a social post: one generated photo with the words in real fonts as HTML layers, every size from the same photo |
| `vsb-library-themes` | Set up a brand theme from a website, apply it to every prompt, and find, name and tag saved media |
| `vsb-swap-motion` | Put a new person into a video, copy a motion onto a photo, or restyle a video, with consent first |
| `vsb-feedback` | Send a bug, a weak result, a missing feature or praise to the Visual Sandbox team |

Prepare media with these commands, not with a raw `ffmpeg` call.

## JobOut shape (what `run` and `status` return)

```json
{
  "job_id": "8f3...",
  "category": "image",
  "slug": "nano-banana",
  "status": "queued|in_progress|completed|failed|cancelled",
  "progress": null,
  "created_at": "2026-05-10T14:00:00Z",
  "completed_at": "2026-05-10T14:00:08Z",
  "eta_seconds": null,
  "elapsed_seconds": null,
  "share_url": "https://visualsandbox.com/share/8f3.../",
  "result": {
    "urls": ["https://cdn.visualsandbox.com/.../out.jpg"],
    "format": "jpg",
    "width": 1024,
    "height": 1024,
    "cost": 0.04875,
    "predict_time": 5.167
  },
  "error": null
}
```

On failure, `result` is `null` and `error` is `{code, message, retry_after, details}`. Status `"in_progress"` is the same as `"processing"` — both mean "still running."

While a job is pending, `eta_seconds` (how long this model typically takes, per-model server average) and `elapsed_seconds` (how long it's been running) are set — remaining ≈ `eta_seconds - elapsed_seconds`; pick your poll sleep from it instead of a blind interval. Both go `null` once terminal. `share_url` is the public result page — the user-facing link (critical rule 5).

## Quick patterns

### 1. Fast image (background shell + Preview)

Run it in a background shell so the turn stays free, download to a scratch
folder, then open the file:

```bash
# background shell (Claude Code: run_in_background: true)
DIR=/tmp/vsb-cat && mkdir -p "$DIR"
visual run image/nano-banana \
  --prompt "a calico cat in a sunlit kitchen" \
  --aspect_ratio 16:9 \
  --download "$DIR/{request_id}-{index}.{ext}" \
  --json > "$DIR/job.json" 2>&1
```

On the completion notification, read `$DIR/job.json` for the `job_id`, then
`open -a Preview "$DIR"/*.{jpg,png,webp}` (critical rule 14).

The scratch `--download` above is for viewing only. A **project** save — into
the working directory or a folder the user named — still needs the opt-in from
critical rule 5. Either way, hand back the share page
(`https://visualsandbox.com/share/<job_id>/`), never a raw CDN URL.

### 2. Discover when the user gives a fuzzy task

```bash
# "Make me a video of a tiger"
visual models "video" --modality video --limit 5 --json | jq '.models[] | {slug, category, display_name}'
visual schema video/veo-3.1 --json | jq '.inputs'
```

### 3. Async + poll (video / audio)

```bash
# 1. Submit — returns immediately with a job_id
JOB=$(visual run video/veo-3.1-fast --prompt "a tiger walking through tall grass" --async --json | jq -r '.job_id')

# 2. Wait in a BACKGROUND shell (Claude Code: run_in_background: true).
#    visual status never waits, so loop until the job is terminal, then fetch
#    the result. The shell's exit is the "done" signal.
until visual status "$JOB" --json 2>&1 | jq -e '.status | IN("completed","failed","cancelled","error")' > /dev/null; do sleep 10; done
visual status "$JOB" --result --json > "/tmp/vsb-$JOB.json" 2>&1

# 3. On the notification, read /tmp/vsb-$JOB.json. Non-blocking peek any time:
visual status "$JOB" --json | jq -r '.status'
```

### 4. Upload a local image, then edit it

```bash
URL=$(visual upload ./photo.jpg --json | jq -r '.url')
visual run image/nano-banana \
  --prompt "make the sky stormy" \
  --image_input "[\"$URL\"]" \
  --download "./out/" \
  --json
```

`image/nano-banana` takes a reference-image array (currently `image_input`). Pass it as a JSON literal — the CLI's `--key value` parser auto-coerces JSON. Other models name the field differently — never assume; the CLI rejects unknown flags with a "Did you mean…?" hint, but `visual schema <slug>` is the fastest source of truth.

### 5. Cancel a runaway job

```bash
visual status "$JOB" --cancel --json
```

### 6. Survey the canvas (when nothing's selected)

When the user references the canvas in general ("what's on my board", "redo the third one", "the kitchen photo from earlier") rather than a specific selection, list nodes first:

```bash
visual sandbox nodes --json --limit 10
# → {"sandbox_uuid":"...","total":22,"nodes":[{"uuid":"...","slug":"image/gpt-image-2","output_index":1,"url":"...","pos":[-289,1937]}, ...]}
```

Slim shape is ~360 B/node so 20+ nodes still fit in a few KB. Pick a uuid by the slug or thumbnail URL, then drill in:

```bash
visual sandbox node <uuid> --json
# → full prompt + all output_urls + media_asset
```

Use this pair before falling back to "ask the user to select a node". For n>1 runs, each output_index is a separate node — list them and pick.

### 7. Act on the user's canvas selection

When the user says "make him purple", "remove the background", "stylize this" — they're pointing at a node already on the canvas. Read the selection first, then chain it into the next run.

**Before writing the prompt, read the [`vsb-image-prompting`](../vsb-image-prompting/SKILL.md) skill.** Attaching a reference image is not enough — the prompt must say what to *keep* from the reference (subject identity) and what to *ignore* (watermarks, captions, text overlays, original background, original lighting). Without that, the model bleeds the reference's artifacts (corner watermarks, TikTok caption bars, the old scene's framing) into the new image.

```bash
SEL=$(visual sandbox selection --json)
URL=$(echo "$SEL" | jq -r '.nodes[0].generation.output_urls[0] // .nodes[0].media_asset.url')
[ -z "$URL" ] && { echo "Select a node on the canvas first." >&2; exit 1; }

visual run image/nano-banana \
  --prompt "Use the reference image as the IDENTITY source only. Keep the subject's face, hair, skin tone, body proportions. Ignore everything else — including watermarks, text overlays, captions, original background, original lighting, original framing.

Now: make the subject's sweater purple, same scene, same lighting. No logos, no captions, no watermarks." \
  --image_input "[\"$URL\"]" \
  --json
```

Pull the original prompt out of the selection (`.nodes[0].generation.prompt`) when you want to refine vs replace ("same scene, but at night") — but rewrite it into the keep/ignore + new-scene shape from [`vsb-image-prompting`](../vsb-image-prompting/SKILL.md), don't just copy it verbatim. The result lands back on the canvas next to the original.

**Fanning out N variations from one reference (character pack):** same pattern, looped or run in parallel. Use one keep/ignore preamble per scene, vary only the new-scene description. See `vsb-image-prompting` for the full template.

### 8. Recover the result URLs of a past job

If you forgot to capture the output URLs (or the JSON got truncated by a shell
pipe), refetch them by job id:

```bash
visual status <job_id> --result --json | jq '.result.urls'
```

`--result` does not wait. On a running job it returns `result: null`, so check
that `.status` is `completed` first.

## When something breaks — report it (default ON)

`visual feedback` sends a message (and optional screenshot) straight to the Visual Sandbox team.

- **Report by default.** Any real defect an agent hits mid-task — a failed
  generation with a provider error, a CLI crash, a wrong/misleading error
  message, a flag that doesn't behave as documented — send a `--kind bug`
  report as part of handling the error, then tell the user it was sent
  (include what you sent). Don't stop the task to ask permission first.
- **Don't report**: your own mistakes (bad flag, missing file, wrong slug),
  expected validation errors, or anything fixed by rereading `--help` or
  `visual schema`. Reports are for defects, not confusion.
- Write a short paragraph — what was run, what was expected, what actually
  happened (exact error message, exit code, `job_id` if there is one):

```bash
visual feedback "Ran image/nano-banana with image_input; expected an edited image, got exit 1 'ProviderError: upstream 500' after 3 retries. job_id 8f3..." --kind bug --json
```

- Not a bug: if the CLI refuses to run with an unsupported-version error (`error_type: "unsupported_version"` on stderr), run `visual update --json` and retry the original command — don't report it.
- `--kind`: `bug` for errors, `generation_quality` for a result that missed the prompt, `missing_feature` for a model or a feature that is not there, `confusing` for a message or a step nobody could follow, `like` for praise, `comment` for anything else (default: `comment`).
- Over MCP, the same report is `submit_feedback`, with `category` and `source` (`user` or `agent`). Read [`vsb-feedback`](../vsb-feedback/SKILL.md).
- `--image <path>` attaches a screenshot (png/jpg/gif/webp, max 8 MB).
- CLI version + platform are appended automatically — don't repeat them in the message.

## Exit codes (for shell scripting)

| Code | Meaning |
|------|---------|
| 0    | Success |
| 1    | Generic failure (job failed, server error) |
| 2    | Validation error (bad slug, missing required input, bad flag) |
| 3    | Auth error (no API key, expired, wrong scope) |
| 4    | Insufficient credits, or `model_locked`: a top video model that opens with the first purchase |
| 5    | Provider overloaded / rate-limited |
| 124  | Job cancelled |
| 130  | User interrupt (Ctrl-C) |

`visual` always writes errors to stderr as JSON when `--json` is set, so a wrapping agent can read both stdout and stderr structured.

## Slug families to know (verify with `visual models --json`)

The whole catalog, as of the last skill release. `visual models --json` is the
source of truth — this list goes stale, the registry does not.

- **Image** (sync, ~5–10s for the fast tiers, up to ~2min for the flagship ones): `image/nano-banana`, `image/nano-banana-2.1` (the current Google mid tier, cheaper than 2), `image/nano-banana-2`, `image/nano-banana-2-lite`, `image/nano-banana-pro`, `image/gpt-image-2.5-flare`, `image/gpt-image-2.5-sunburst` (precise edits, flat price per quality), `image/gpt-image-2`, `image/seedream-5-pro`, `image/seedream-5-lite`, `image/grok-imagine-image-2`, `image/flux-3-image-klein` (fast, up to 10 references), `image/flux-2-klein-9b`, `image/flux-fill-pro` (mask edit), `image/z-image-turbo`, `image/recraft-v4.1` and `image/recraft-v4.1-flash` (design taste, text-to-image only), `image/krea-3` (instruction edits of up to 8 images, regional edit), `image/krea-2-medium`, `image/krea-2-large` (both style transfer only, no editing), `image/p-image-try-on` (clothing on a person)
- **Image enhance**: `image-enhance/pixelcut-remove-background` (the default, free), `image-enhance/recraft-remove-background` (free fallback), `image-enhance/sam-3-1-remove-background` (free, keeps only the thing named in `--prompt`), `image-enhance/upscale` (Topaz, for portraits and print), `image-enhance/p-image-upscale` (Pruna, fast and cheap at volume)
- **Video** (always async, 30s–3min): `video/veo-3.1`, `video/veo-3.1-fast`, `video/seedance-2`, `video/seedance-2-fast`, `video/seedance-2.0-mini`, `video/seedance-2.5`, `video/kling-v3-omni-video`, `video/kling-v3-motion-control`, `video/kling-avatar-v2`, `video/grok-imagine-video`, `video/grok-imagine-video-1.5` (image required), `video/flux-3` (storyboard from keyframes, or continue a clip), `video/minimax-h3`, `video/wan-3` (up to 30s; first frame or reference videos and images, no video edit), `video/ltx-2.5-fast` (up to 4K), `video/p-video`, `video/p-video-2`, `video/p-video-2-pro`, `video/p-video-edit` (edit a clip), `video/p-video-replace` (swap the person), `video/p-video-animate` (motion onto a still), `video/p-video-avatar` (a photo speaks), `video/lipsync-2-pro` (redub existing footage), `video/video-upscale` (Topaz: enlarge or retime an existing clip, no prompt), `video/flux-video-upscale` (short clips, invents detail), `video/starlight-fast-2` and `video/starlight-precise-2.6` (Topaz Starlight: rebuild detail in a short damaged clip, 1080p or 4K, no prompt)
- **Audio** (async, 5–30s): `audio/elevenlabs-sound-fx`, `audio/elevenlabs-tts` (text to speech, 21 stock voices or a designed voice), `audio/elevenlabs-voice-design` (a sample of a new voice from a description, for TTS to speak with), `audio/elevenlabs-voice-changer` (speak a recording again in another voice, a video too), `audio/gemini-3.8-flash-tts` and `audio/gemini-3.8-flash-lite-tts` (text to speech, 30 Google voices, far cheaper per character, no custom voices), `audio/eleven-music`, `audio/minimax-music-2.6` (a full song, one flat price), `audio/minimax-music-cover` (re-sing a recording), `audio/scribe` (speech to text)
- **3D** (async, 30s–4min, one GLB): `3d/hunyuan-3d-3.1` (the default, prompt or image), `3d/trellis-2` (one clean photo, open source, no prompt), `3d/tripo-p2` (lean game-ready mesh), `3d/rodin-gen-2.5` (most detail, close-up hero pieces), `3d/meshy-7.1` (finished textured asset, slowest), `3d/sam-3-3d-objects` (name one object in a real cluttered photo; cheapest)
- **Edit** (free, on the server, except captions at 5 cents): `tool/video-join`, `tool/video-add-audio`, `tool/video-captions`, `tool/video-trim`, `tool/video-frame`, `tool/video-overlay`. See `vsb-edit-video`. The local `visual video` commands do the same on this machine.
- **Vector**: `vector/quiver-arrow-2` (the default: generate, vectorize, edit and animate an SVG), `vector/quiver-arrow-2-telos` (same four, plus a frontier reasoning model and a much longer brief), `vector/quiver-arrow-1.1` (generate and vectorize only, at a flat price per file), `vector/recraft-v4.1-svg` (prompt to SVG at a flat price per file), `vector/recraft-vectorize` (raster to SVG). Route and prompt rules in [`vsb-vector`](../vsb-vector/SKILL.md): Arrow 2 for icons and for anything that starts from an SVG, raster-then-vectorize for detailed art, and ask the colour count first.

For per-modality recipes, see [Skill packs](#skill-packs).
For a 3D model, read [`vsb-3d`](../vsb-3d/SKILL.md): the model choice, the prompt slots and the photo rules.
