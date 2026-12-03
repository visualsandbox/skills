---
name: vsb-brand
description: >
  Give a brand a home in Visual Sandbox: one sandbox that holds its brand
  book, logo files, fonts and pictures in folders, and one theme that holds
  its colors and fonts. Make a new brand book, or copy an existing one from
  a folder, a PDF or a website, then work from it in every later chat and
  check each result against it. Trigger when the person says "brand book",
  "brand guidelines", "set up our brand", "copy our brand", "upload our
  fonts", "on-brand", "use our logo", "does this match the brand", or names
  a brand that has a home. Works with the MCP tools and with the `visual` CLI.
license: Proprietary. See LICENSE for the terms.
---

# A brand's home

A brand is two things in Visual Sandbox, and both are free:

- **The home**: one sandbox, named `<Brand> brand`. Its notes are the brand
  book. Its folders hold the logo files, the fonts and the pictures.
- **The theme**: the colors, the fonts and the logos as exact values. The
  theme names the home, so every later chat finds the brand's files.

For a theme from a website only, with no files, use
[`vsb-library-themes`](../vsb-library-themes/SKILL.md).

## The layout

Folders are one level deep. Use these names, and only the ones that have
files:

| Folder | What goes in it |
|--------|-----------------|
| `logo` | Each logo file. SVG first, then PNG |
| `fonts` | The font files: woff2, woff, ttf or otf |
| `photography` | Approved photographs and reference pictures |
| `characters` | A mascot or a cast: model sheets and cut-outs |
| `books` | The brand book as a PDF, and older guidelines |
| `inspiration` | The mood board |
| `tokens` | Design tokens as a file, such as `tokens.css` |

The notes sit at the top level:

| Note | What it holds |
|------|---------------|
| `BRAND.md` | One page. What the brand is, who it is for, and the rules that matter most |
| `COLOUR.md` | Each color: name, hex, use. The pairs that are allowed and not allowed |
| `MESSAGING.md` | The voice, the approved headlines, the words to use and to avoid |
| `TYPE.md` | Each font, its weights, and where each one goes |
| `CHARACTERS.md` | Each character: who it is and how to draw it |

- Write each rule so that two people who check one result give the same
  answer. "Signal Orange never sits on Sand or white" is a rule. "Use
  orange with care" is not.
- Keep all the notes together under 40,000 characters. An agent reads them
  in name order on every turn, and a note past the limit is cut. When the
  brand's own files are longer, keep every rule and leave out the history
  of a decision. File the long text in `books` as a PDF or a `.txt` file,
  and say in `BRAND.md` what is there. A `.md` file always becomes a note.
- A note shows a picture that it names by its path in the home, such as
  `![The palette](proofs/palette.png)`. File each picture that a note
  names, and keep the path in the note.
- Name a file in a note as the home names it. The home keeps file names in
  lowercase, such as `fonts/acme-bold.woff2`.
- Write "not decided" for a part that the person did not decide. Never fill
  it with a guess.

## Start: copy an existing brand

Never invent a brand value. A value that you read from a file is a proposal
until the person agrees to it.

1. **Open the home.**
   - CLI: `visual sandbox new "<Brand> brand" --json`. Keep the `uuid`.
   - MCP: the first `create_design` with `sandbox_name: "<Brand> brand"`
     opens it and returns `sandbox_uuid`. Make that design the color sheet
     of step 5.
2. **Read what the person has.** A folder, a PDF brand book, a website, or
   files attached in the chat. Read every page of a PDF yourself. For a
   website, call `extract_theme`.
3. **File the files.** Copy every folder that the brand has, also the
   ones that are not in the table above. A note that names a folder which
   is not in the home sends the person to nothing. Keep each file name.
   Lowercase is fine. The tree is one level deep: put the files of a
   folder inside a folder into the top folder, and put the name of the
   inner folder before a file name only when two files have one name.
   - CLI: `visual sandbox push logo/*.svg --folder logo --sandbox-uuid <uuid>`.
     Do the same for each folder. A `.md` file becomes a note.
   - MCP: `upload_media` with the file, `sandbox_uuid`, `folder` and `name`.
4. **Write the notes.** Copy the rules in the brand's own words. Do not
   shorten a rule and do not add one. `write_sandbox_doc`, or push the `.md`
   files. Write `BRAND.md` and `TYPE.md` yourself when the brand has none,
   from its other files, and say in each one where each part comes from.
5. **Show one color sheet and get a yes.** Get the URL of each file from
   `list_sandbox_items` (CLI: `visual sandbox nodes --sandbox-uuid <uuid>
   --json`). Make one design (see [`vsb-design`](../vsb-design/SKILL.md)):
   each color with its name and hex, each logo file, and the alphabet in
   each font weight. It proves that the fonts and the logos load. Fix what
   the person corrects.
6. **Save the theme.** See "The theme" below.

## Start: a new brand book

1. **Ask for the brief in one message**: the name, what the brand sells, who
   buys it, three words for the feeling, and what it must never look like.
   Ask for a logo or a font if they have one.
2. **Open the home** as in step 1 above. Write the brief to `BRAND.md`.
3. **Show three directions, each as one design.** Give each one a mood
   word, such as quiet, bold or handmade. Each sheet shows a palette of five
   to eight colors, one heading font and one body font from Google Fonts,
   and one headline. Designs are free, so do not use an image model here.
4. **The person picks one.** Change what they ask. Do not go on without a
   yes.
5. **Lock it.** Write `COLOUR.md`, `TYPE.md` and `MESSAGING.md` from the
   picked direction. Check each text and ground pair for contrast: 4.5 to 1
   for text, 3 to 1 for large text. List the pairs that fail as "not
   allowed".
6. **Make pictures only when the person asks**: a logo
   ([`vsb-vector`](../vsb-vector/SKILL.md)), a mascot
   ([`vsb-characters`](../vsb-characters/SKILL.md)) or photographs
   ([`vsb-image`](../vsb-image/SKILL.md)). Say the price first. File each
   approved result in its folder with `folder` on `generate`.
7. **Save the theme.**

## The theme

Call `update_theme` (CLI: `visual themes set <Brand> --file theme.json
--sandbox <uuid>`). Add `set_default` (CLI: `--default`) only when this is
the person's main brand. It takes the default from another brand.

- `colors`: each `hex` with its `name`. Give a `role` to the colors that
  have one: `primary`, `secondary`, `accent`, `bg`, `fg` or `muted`. A
  color with no role has an empty `role`. A theme takes up to 12 colors.
- `fonts`: each `name` with a `role`. For a font file of the brand, set
  `source: "custom"`, `url` (the URL of the file in the `fonts` folder) and
  `weight` (the weight that the file holds, such as 400 or 700). A family
  with four files is four entries with the same `name`. A `role` is
  `heading`, `body`, `mono`, `accent` or empty. Give `heading` and `body`
  to the two weights that the brand book names for them. A theme takes up
  to 6 fonts.
- `logos`: the URL of each file in `logo`. Say in `name` what the file
  shows, such as "mark with wordmark" or "mark only, white". An agent
  cannot see the file when it picks one.
- `notes`: the five rules that matter most, in the brand's words.
- `sandbox_uuid`: the home. This is the link. Do not skip it.

## Work from the brand

Do this before any branded picture, video, design or text.

1. `get_theme`. No name gives the default brand.
2. With its `sandbox_uuid`, call `read_sandbox_docs` for the brand book and
   `list_sandbox_items` for the files. In the Visual Sandbox app the agent
   already has both at the end of its prompt.
3. Work in a new sandbox, named after the work. Keep the home for the brand
   itself.

The rules:

- **Colors**: the exact hex values, each one only in its role.
- **Fonts**: in a design or an HTML render, load each brand font with
  `@font-face`: the `name` as the family, the `weight` and the `url` from
  the theme. A font name with no file falls back to a system font.
- **Logo**: place the file, as an `<img>` or as a reference picture. Never
  draw the logo again, never ask a model to draw it, and never write the
  brand name as text in its place. An SVG that uses `currentColor` draws
  black as an `<img>`: to give it a brand color, put the SVG markup in the
  page and set `color` on it.
- **Words**: take a headline, a tagline and a call to action from
  `MESSAGING.md`. When no approved line fits, write one in the brand's
  voice and say that it is new.
- **Pictures**: look in `photography` and `characters` first. Use a picture
  that fits. Generate a new one only when none fits, and pass the brand's
  pictures as references.
- An image model cannot read a hex value or load a font. Name each color in
  words beside its hex. Put exact words and the logo on top as HTML, with
  [`vsb-design`](../vsb-design/SKILL.md).

## Check before you show

Look at each result and compare it with the brand book. For each problem,
give the rule and the fix:

1. Is every color from the palette, and in its role?
2. Is a pair used that the brand book does not allow?
3. Is the logo the real file, with its clear space, on an allowed ground?
4. Did the brand font load? Compare the letters with the font's own shapes.
5. Are the words approved, or marked as new?
6. Does a character follow its model sheet?

Fix what fails before the person sees it. Tell the person what you could
not check.

## Keep the home up to date

- When the person approves a result that others must reuse, file a copy in
  the home: `upload_media` with its URL, the home's `sandbox_uuid` and the
  folder. Tag it `approved` with `update_asset`.
- When the person changes a rule, change the note and the theme in the same
  turn. `write_sandbox_doc` replaces the whole note, so read it first.
- Work on the laptop: `visual sandbox pull --sandbox-uuid <uuid>` copies the
  home into a folder, and `visual sandbox push` sends a changed file back.
