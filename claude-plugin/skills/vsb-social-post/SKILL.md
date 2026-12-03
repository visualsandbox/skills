---
name: vsb-social-post
description: >
  Make a social media post with Visual Sandbox: one generated photo as the
  background, and the words set on top in real fonts as HTML layers. Each
  part (photo, headline, accent, details, badge, logo) is its own layer, so
  the person changes one word or one size without a new image run. Trigger
  when the person asks for "a social post", "an Instagram post", "a story",
  "a reel cover", "a promo post", "a post for our special / sale / class /
  listing", "a flyer for Instagram", "the same post in story size", or text
  on a photo for social media. Covers the photo prompt that leaves room for
  type, font pairings, the type scale, the safe area of each size, how to
  keep text readable on a photo, and the free PNG export of each size.
license: Proprietary. See LICENSE for the terms.
---

# Social post: a photo with type on top

A post has two parts:

1. **The photo.** One image run, the only paid step. No text in it.
2. **The type.** HTML text layers over the photo, in web fonts. Free.

The image model never draws the words. Words drawn by a model come out
misspelt, in a font you did not choose, and a change of one word costs a new
run. Set in HTML, every word is exact, every part is a layer the person can
pick on the canvas, and a new size is a new layout, not a new photo.

## The tools

| Step | MCP tool | CLI |
|---|---|---|
| Photo | `generate` with `image/nano-banana-2` | `visual run image/nano-banana-2` |
| Layers on the canvas | `create_design`, `update_design` | `visual design new`, `visual design update` |
| PNG of one size | `export_design` as `html`, then `render_html_image` with the same `width` and `height` | `visual design export <design> -f png`, or `visual run tool/html-image` |

`render_html_image` and the design tools are free. A render takes about three
seconds. Read [`vsb-design`](../vsb-design/SKILL.md) for the layer rules and
[`vsb-html-video`](../vsb-html-video/SKILL.md) for the render rules.

## The loop

1. Get the words, the brand and the sizes from the person. When they say
   only "a post", make the feed size first.
2. Read the brand with `get_theme` when there is one. Take its colours, its
   fonts and its logo URL.
3. Generate the photo once, at 9:16 and `resolution` 2K. One 9:16 photo
   fills the story and crops well to the feed size.
4. Write the design at the first size, with every part in its own layer.
5. Export the PNG and look at it. Fix the layout, then export again.
6. Make each other size as its own design from the same photo URL. Do not
   run the image model again.

## 1. The photo

Read [`vsb-image-prompting`](../vsb-image-prompting/SKILL.md) first. Then add
these rules for a photo that carries type.

- **Describe the calm area as part of the scene.** Write "a seamless deep
  blue paper backdrop rises to the top of the frame, smooth and out of
  focus". Never write "empty space", "space for text" or "the top quarter
  kept plain": the model then paints flat bars of colour across the frame.
- **Say where the subject sits.** "The board sits low in the frame" or "the
  athlete fills the lower two thirds". Keep the subject in the middle band,
  so the 4:5 crop and the 9:16 frame both hold it.
- **Pick the backdrop for the type colour.** Yellow type reads on cobalt
  blue, white type on a dark or shadowed area, black type on a pale wall.
- **End with "No text, no letters, no logos."**
- Shoot it as a real photo: the lens, the light and the surface. Hard flash
  and saturated colour suit food and retail. Golden hour suits a home.
  Dramatic side light suits a gym.

## 2. The layers

Every part the person can see is one layer with a `data-name`. Stack the
words in groups with flex, never one `top` value for each line: a headline
that wraps to a third line then pushes the lines under it down instead of
running over them.

```html
<style>
@import url('https://fonts.googleapis.com/css2?family=Anton&family=Caveat+Brush&family=Inter:wght@600&display=swap');
.post, .post * { box-sizing: border-box; margin: 0; }
.post { position: relative; width: 1080px; height: 1350px; overflow: hidden;
  display: flex; flex-direction: column; justify-content: space-between;
  padding: 96px 80px; font-family: Inter, sans-serif; color: #fff; }
.bg { position: absolute; inset: 0; width: 100%; height: 100%;
  object-fit: cover; object-position: 50% 10%; }
.scrim { position: absolute; inset: 0; background: linear-gradient(180deg,
  rgba(8,20,80,.35) 0%, rgba(8,20,80,0) 35%, rgba(8,20,80,0) 65%, rgba(8,20,80,.7) 100%); }
.top, .bottom { position: relative; display: flex; flex-direction: column;
  align-items: center; gap: 12px; text-align: center; }
.headline { font: 400 156px/0.9 Anton, sans-serif; color: #FFE500; text-transform: uppercase; }
.accent { font: 400 112px/1 'Caveat Brush', cursive; color: #FFE500; transform: rotate(-4deg); }
.details { font: 600 34px/1.25 Inter, sans-serif; letter-spacing: .02em; }
</style>
<div class="post" data-name="Post">
  <img class="bg" data-name="Background" src="https://cdn.visualsandbox.com/…/photo.jpg">
  <div class="scrim" data-name="Scrim"></div>
  <div class="top" data-name="Top">
    <h1 class="headline" data-name="Headline">Chicken parm Friday</h1>
    <p class="accent" data-name="Accent">two for one</p>
  </div>
  <div class="bottom" data-name="Bottom">
    <p class="details" data-name="Details">Luca's Corner · Fridays 5 to 10 pm</p>
  </div>
</div>
```

Use these layer names, so every post reads the same in the layer tree:
`Post`, `Background`, `Scrim` or `Panel`, `Top`, `Bottom`, `Headline`,
`Accent`, `Details`, `Badge`, `Logo`.

The `object-position` of `Background` picks which part of the photo a size
keeps. A 9:16 photo in a 4:5 frame loses 570 px of height. When the calm
area is at the top, keep the top: `50% 0%` to `50% 20%`. A value of `50% 70%`
cuts the sky or the wall away, and the headline then lands on the subject.

Put a sticker or a badge beside the text in a flex row, not at an absolute
place over it: the row moves with the words, and an absolute badge covers
them when the text is longer.

## 3. Sizes and safe areas

Make one design for each size and name it by the size, such as
"Chicken parm — Story 9:16". Change only the root size, the padding, the
type sizes and the `object-position`. Keep the text inside the padding.

| Size | Pixels | Padding (top, sides, bottom) | Notes |
|---|---|---|---|
| Feed 4:5 | 1080 x 1350 | 96, 80, 96 | The default. The profile grid shows a 3:4 crop, so keep 80 px at the sides. |
| Square 1:1 | 1080 x 1080 | 80, 80, 80 | Older feeds, Facebook, carousels. |
| Story or Reel 9:16 | 1080 x 1920 | 250, 80, 340 | The app draws the name bar on top and the reply bar and the caption at the bottom. The grid shows the middle 1080 x 1440, so keep the headline between y 240 and y 1680. |
| Link 1.91:1 | 1200 x 628 | 60, 60, 60 | X, LinkedIn, Facebook links. Too wide to crop a tall photo: put the type on a solid panel on the left half and the photo on the right half. |
| Pin 2:3 | 1000 x 1500 | 90, 70, 110 | Pinterest. |

## 4. Type

- **Two fonts, three at most.** A display face for the headline, a plain
  sans for the details, and, if the look needs it, one script or marker
  accent for one short phrase.
- **The scale at 1080 px wide:** headline 120 to 170 px, accent 80 to 120 px,
  details 30 to 40 px, nothing under 24 px. Line height 0.9 for display
  capitals, 1.2 to 1.3 for the details.
- **A headline of 2 to 6 words, on 3 lines at most.** When the person's text
  is longer, make the size smaller in steps of 10 px, or move words to the
  details. Never let a word break across lines.
- **Scale with the frame.** At 1200 x 628, use about 60 % of the sizes above.

Pairings that work, all on Google Fonts:

| Look | Display | Details | Accent |
|---|---|---|---|
| Food creator, street food | Anton | Inter 600 | Caveat Brush |
| Real estate, hotel, wedding | Playfair Display or Cormorant Garamond | Manrope | — |
| Gym, sport, energy | Barlow Condensed 800 italic or Big Shoulders Display 900 | Inter | — |
| Sale, retail, launch | Bricolage Grotesque 800 or Archivo Black | Space Grotesk | Permanent Marker |
| Beauty, fashion, cafe | DM Serif Display or Instrument Serif italic | Inter | — |
| Tech, event, poster | Syne 800 or Bebas Neue | Space Grotesk | — |

## 5. Readable on a photo

Text must read at phone size, about one third of the PNG. Use the first of
these that works:

1. **A calm area in the photo,** made by the prompt in step 1.
2. **A scrim:** a gradient from the edge behind the text, from 35 % to 70 %
   dark, gone before the subject.
3. **A panel:** a solid or 85 % opaque box behind the text. Use it for a
   busy photo, for small text, and for a price or a date that must read.
4. **A shadow:** `text-shadow: 0 4px 24px rgba(0,0,0,.4)` on display type.
   A shadow helps; it does not fix a busy area by itself.

Keep a contrast of at least 4.5 to 1 for the details. Do not put text over a
face or over the product.

## 6. Export and check

- **MCP:** `export_design` with format `html` gives a page that has the
  fixed size. Pass it to `render_html_image` with the same `width` and
  `height`. Read `metrics.warnings`: a font or a photo that did not load
  shows there.
- **CLI:** `visual design export "<design>" -f png -o feed.png`, or render a
  file with `visual run tool/html-image --html "$(cat feed.html)" --width 1080 --height 1350`.
- A render that fails with "The page did not load in 30 s" met a slow load
  of the 2K photo. Render again: a failed render costs nothing.
- Look at every PNG before you report it. Check that no word is cut at an
  edge, that the headline sits inside the safe area, and that the details
  read at one third size.
- Give the person the canvas link and each PNG. Say which layer to pick to
  change a word: they can type into it on the canvas.

## Rules

- Write the person's text word for word. Check the spelling of each number,
  the date and the address.
- Never put a real brand, a real person or a logo that is not theirs into
  the photo prompt.
- A new word, colour or size is a layer change, not an image run. Run the
  image model again only for a new photo.
