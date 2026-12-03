# The Visual Sandbox MCP server

The MCP server is the second way to reach Visual Sandbox. It does the same
work as the `visual` CLI, over tool calls instead of a shell.

Server address: `https://visualsandbox.com/mcp`

Add it to Claude Code:

```bash
claude mcp add --transport http visual-sandbox https://visualsandbox.com/mcp
```

The Visual Sandbox plugin adds it for you. Install the plugin and the tools
are there.

## Which surface to use

Use the MCP tools when they are present. Use the CLI when they are not.

Do not use both in one task. A job started with one is visible to the other,
because both read the same account, but two surfaces in one answer confuse
the reader.

## One tool for each command

| CLI | MCP tool |
|-----|----------|
| `visual models` | `list_models` |
| `visual schema <slug>` | `get_model` |
| `visual estimate` | `estimate_cost` |
| `visual run <slug>` | `generate` |
| `visual status <job_id>` | `get_job` |
| `visual jobs` | `list_jobs` |
| `visual voices` | `list_voices` |
| `visual characters list` | `list_characters` |
| `visual characters get <character>` | `get_character` |
| `visual characters create` | `create_character` |
| `visual characters update <character>` | `update_character` |
| `visual characters delete <character>` | `delete_character` |
| `visual run tool/video-join` | `join_clips` |
| `visual run tool/video-add-audio` | `add_audio` |
| `visual run tool/video-captions` | `add_captions` |
| `visual run tool/video-trim` | `trim_video` |
| `visual run tool/video-frame` | `extract_frame` |
| `visual run tool/video-overlay` | `add_logo` |
| `visual run tool/crop-to-subject` | `crop_to_subject` |
| `visual upload <file>` | `upload_media` |
| `visual sandbox nodes` | `list_sandbox_items` |
| `visual sandbox selection` | `get_selection` |
| `visual sandbox docs` | `read_sandbox_docs` |
| `visual sandbox docs write` | `write_sandbox_doc` |
| `visual sandbox organize` | `organize` |
| `visual design new` | `create_design` |
| `visual design get` | `get_design` |
| `visual design update` | `update_design` |
| `visual design move` | `move_layer` |
| `visual design export` | `export_design` (no `png`; `layer` for one frame) |
| `visual design delete` | `delete_design` |
| `visual presets list` | `list_presets` |
| `visual presets get <uuid>` | `get_preset` |
| `visual balance` | `get_balance` |
| `visual topup` | `top_up` |
| `visual skills list` | `list_skills` |
| `visual skills install <name>` | `get_skill` |
| `visual run tool/video-reels` | `cut_and_reframe_video` |
| `visual run tool/video-download` | `download_video` |
| `visual run tool/transcribe-link` | `transcribe_link` |
| `visual run tool/summarize-link` | `summarize_link` |
| `visual run tool/social-lookup` | `social_lookup` |
| `visual run tool/html-video` | `render_html_video` |
| `visual run tool/html-image` | `render_html_image` |
| `visual assets search` | `search_assets` |
| `visual assets update <asset>` | `update_asset` |
| `visual themes` | `list_themes` |
| `visual themes get <name>` | `get_theme` |
| `visual themes set <name>` | `update_theme` |
| `visual themes extract <url>` | `extract_theme` |
| `visual films` | `list_film_projects` |
| `visual films create <name>` | `create_film_project` |
| `visual films get <film>` | `get_film_project` |
| `visual films update <film>` | `update_film_project` |
| `visual films assemble <film>` | `assemble_film` |
| `visual feedback` | `submit_feedback` |
| none, ChatGPT only | `show_media` (a card with the result, on `/mcp/chatgpt`) |
| none, ChatGPT only | `edit_theme` (a card to check and save a theme) |
| none, ChatGPT only | `voice_studio` (a card that plays the takes of a voice and records a sample to clone) |
| none, ChatGPT only | `import_media` (a card where the person picks a file to upload) |
| none, the card only | `approve_review` (the card's Generate button; a model never calls it) |

This table is a copy. The pairing itself lives on the `@tool` decorator in
`core/mcp/tools.py`, and `manage.py mcp_surface` prints it. If the two ever
disagree, the server is right and this file is stale.

**Models are not in this table, and never will be.** Both surfaces read
`/api/v1/registry/`, so a model added to Visual Sandbox appears in
`list_models` and in `visual models` with nothing changed in either client.
Never assume a model exists because you remember it; never assume one is
missing because it is not named here. Call `list_models`.

## Name the canvas: `sandbox_name`

Pass `sandbox_name` to `generate`. It is what the person is working on, in a
few words — "Coffee brand UGC ads", "Album cover v2". The first call opens a
canvas with that name; every later call with the same name lands on the same
canvas.

**Send the same name on every `generate` in a task.** This surface holds no
session: it answers one request at a time and cannot recognise a caller
across calls, so the name is the only thing tying a task's runs together.
Drop the name on the second call and that run goes to the library alone.

`generate` returns `sandbox_name` and `sandbox_url` for the canvas it used.
Give the person that link. Both come back null when no name was sent.

How to write the name is one rule shared with the CLI — see rule 12 in
[the main skill](../SKILL.md). In short: say the work, not the prompt; two to
five words; use the person's own words for the subject.

Two arguments, one job: `sandbox_uuid` puts a run on a canvas you already
know the id of, and it beats `sandbox_name`. Reach for `sandbox_name` unless
the person handed you a uuid.

## Where the skill packs come from on this surface

There is no `.claude/skills/` folder here. The MCP serves the packs itself:
`list_skills` names them, `get_skill` returns one. They are read live from
`github.com/visualsandbox/skills`, the same repository the CLI embeds and
the plugin ships, and each file is checked against the sha256 in that repo's
`index.json` before it is handed over.

They are also listed as MCP resources under `skill://<name>`, so a client
that lets a person attach a document can attach one without a tool call.

**Read the pack that fits before writing a prompt.** The tools can run any
model; the packs are why the output is worth looking at.

## The order of work

0. `get_skill` for the craft. `vsb-image-prompting` before any image prompt.
1. `list_models` to find a model. Filter by `modality`.
2. `get_model` to read the input fields. Do this before the first run with a
   model. Field names differ from model to model.
3. `estimate_cost` when the price matters. Show the price before an expensive
   video run.
4. `generate` to start the run.
5. `get_job` to collect the result.

## What is different from the CLI

**`generate` does not wait.** It queues the job and returns a job id. The
media does not exist yet. Read `eta_seconds` from the answer, wait that long,
then call `get_job`. An image takes about 10 seconds. A video takes one to
three minutes.

**There is no background shell.** The CLI rule about `run_in_background` does
not apply. A tool call returns at once, so the turn is never held.

**There is no download, and no Preview.** `get_job` returns the finished image
in the answer, so you can see it. The CLI rules about `--download` and
`open -a Preview` do not apply. Save a file locally only when the user asks
for it, and then fetch the URL yourself.

**A reference image is a URL.** Pass a public `https` URL straight to
`generate`. For a file on disk, read it, then pass it to `upload_media` as a
base64 data URI. `upload_media` returns the hosted URL to use.

**The canvas also holds the person's notes.** `read_sandbox_docs` hands you
every markdown file on it — `BRAND.md`, `CHARACTER.md`, a shot list — with its
contents. Read them before you write a prompt, so the twentieth picture carries
the same palette and the same face as the first. `write_sandbox_doc` replaces
one file by name; it replaces the whole file, so read it first and send back
the version you want kept.

**The canvas keeps its files in folders.** Pass `folder` to `generate` and
`create_design` to file the result, such as `logos` or `scene-2`: one level, no
slash. `list_sandbox_items` lists every folder and says which folder each item
is in, so use a folder the person already has when one fits. With no folder, a
result goes to `outputs` and an upload to `uploads`. Never move an item the
person has placed; `organize` moves items or renames a folder only when they
ask you to tidy.

**The canvas is a source of references.** `list_sandbox_items` says what is
already on a canvas and `get_selection` says which of it the person has
clicked. Every item carries a `reference_url` that goes straight into
`generate`, so a picture the person can see never needs uploading again. Both
take a `sandbox_uuid`; `generate` returns one. When the user says "this one"
or "the selected one" and sends no picture, call `get_selection` before you
ask them which they mean — they have usually already pointed at it. An answer
with `ambiguous` set means two views disagree, and that is the one case worth
asking about.

**You cannot pay for anything.** `top_up` returns a checkout link for a
person to open. It charges nothing, and there is no tool that does. Never
tell the user credit has been added — only that the link is ready.

**Report the share page, not the CDN URL.** Every job answer carries
`share_url`. Give the user that link. A `cdn.visualsandbox.com` URL is for
chaining one run into the next, never for the user to read.

## What is the same

Every rule about prompt craft still holds. The model, not the transport,
decides the quality of the picture. Read the prompting skill for the family
of model you are about to run:

- [`vsb-image-prompting`](../../vsb-image-prompting/SKILL.md) for any image model
- [`vsb-nano-banana`](../../vsb-nano-banana/SKILL.md) for the Nano Banana family
- [`vsb-ugc-people`](../../vsb-ugc-people/SKILL.md) for a person in an advert
- [`vsb-p-video-prompting`](../../vsb-p-video-prompting/SKILL.md) for P-Video
- [`vsb-seedance-prompting`](../../vsb-seedance-prompting/SKILL.md) for the Seedance family

Every run costs real money. Estimate first, and never run a second time to
"check" a result you already have.

## Review mode: a paid run waits for the person

An account in Review mode, the default, keeps every run of 10 cents or more
for the person's yes. The run answers `status: "awaiting_approval"`, and
nothing runs or is charged.

- **In ChatGPT,** call `show_media` with the job id. The card shows the
  model, the prompt, the references, the settings and the price in dollars,
  with one Generate button.
- **Elsewhere** (Claude, Cursor, a terminal), give the person the
  `share_url`. It is the review page, `/review/<id>/`, and `/review/` lists
  every run that waits, with one "Generate all".
- **Never press Generate for the person,** and never request the same run
  again while it waits. `get_job` with the same id reports the job once they
  press, so keep that id.
- A run that the person declines, or that waits more than 24 hours, comes
  back `cancelled`. Ask before you request it again.

"Always allow" in the account's preferences turns Review mode off for every
agent.

## When a tool refuses

A refusal comes back as text, not as a crash. Read it and correct the call.

| Message names | What to do |
|---------------|------------|
| a missing field | Call `get_model` and supply the field. |
| `cli:run` or another scope | The token is too narrow. Tell the user to mint a new one. |
| credit | Call `top_up` and give the person the link it returns. |
| `email_unverified` | The account must confirm its email before it can generate. |
| a model that is turned off | Call `list_models` and pick another model. |
