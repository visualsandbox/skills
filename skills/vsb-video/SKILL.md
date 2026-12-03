---
name: vsb-video
renamed_from: video
description: >
  Generate or edit video with Visual Sandbox. Trigger when the user wants
  text-to-video, image-to-video, or motion-control video via the visual CLI.
  Always uses async + status polling — video runs take 30s–3min. Verify slugs
  with `visual models --modality video --json`. Read it before any video in which
  people speak: it picks the speech and lip-sync path, and the price of each.
license: Proprietary. See LICENSE for the terms.
---

# Video generation with visual

> **On the MCP surface?** If the `visual-sandbox` MCP tools are in your
> tool list, use `generate` and `get_job` instead of the shell commands
> below. The model choice and the prompt craft on this page still apply.
> See [`visual` → Two ways to run](../vsb/SKILL.md#two-ways-to-run-mcp-tools-or-the-cli).

Video runs are slow (30s–3min). **Always use `--async`**, then poll with `visual status`. Don't block a sync `visual run` on a 2-minute job — the CLI will sit there and re-poll, blowing your terminal session.

Agents: don't block the conversation on a running job either — start it, keep talking, check later. Put the wait loop in a **background shell** (Claude Code: `run_in_background: true`), so the harness notifies you when the job lands. `visual status` never waits on its own. Rules in [`visual` → Background generations](../vsb/SKILL.md#background-generations-keep-the-conversation-free).

## Rules for every paid video run

- **One request is one paid attempt.** A complaint, "fix it", a failed job or
  `retryable: true` is not a yes for another run. Ask before the next take.
- **One keyframe image for each shot first.** Make it from the anchors (the
  character, the theme, the product photo), at the video's shape, and get a
  yes on it before any video. Say how many images that is. Skip it when the
  person gives the first frame or asks for text to video.
- **A timeout is not a failure.** A `queued` or `processing` job still runs.
  Check the job you know before any new run, and claim no result before the
  job is `completed`.
- **Review mode (MCP).** A run above the Review mode line can answer
  `awaiting_approval`. In ChatGPT, call `show_media`: the card shows the
  price and the Generate button. Elsewhere, give the `share_url`. Never press
  Generate for the person, and never request the run again while it waits.
- **A person in the video** must have agreed to it. A cloned voice needs the
  speaker's consent.
- **The top models are not on every account yet.** Seedance 2.5, 2.0 and 2.0
  Fast, Veo 3.1 and 3.1 Fast, Kling 3.0 Omni and FLUX 3 can refuse with
  `model_locked` (CLI exit 4). `list_models` and `visual models --json` mark
  them `locked: true`. Say so in one friendly line, and offer P-Video 2,
  which every account can run. Run it only after a yes.

## The async + poll pattern

```bash
# 1. Submit
JOB=$(visual run video/veo-3.1-fast \
  --prompt "a tiger walking through tall grass at golden hour, camera tracks alongside" \
  --aspect_ratio 16:9 \
  --duration 8 \
  --async --json | jq -r '.job_id')

echo "Job: $JOB"

# 2. Wait in a BACKGROUND shell. visual status never waits, so loop until the
#    job is terminal. The shell's exit is the "done" signal.
until visual status "$JOB" --json 2>&1 | jq -e '.status | IN("completed","failed","cancelled","error")' > /dev/null; do sleep 10; done
visual status "$JOB" --result --download "./out/{request_id}.{ext}" --json > "/tmp/vsb-$JOB.json" 2>&1

# 3. On the notification, read /tmp/vsb-$JOB.json. Non-blocking peek any time:
visual status "$JOB" --json | jq -r '.status'

# 4. Look at it before you report it: nine frames, first to last, in one image.
#    Pass the downloaded file, or the output URL from the JSON.
visual video frame ./out/"$JOB".mp4 --json   # → out/<job>-frames.jpg — read it
```

Read the contact sheet before you tell the user the clip is done. A completed
job can still hold a frozen subject, a warped face or the wrong action.
`--at end` gives the last frame at full size, which is also the start frame for
the next shot ([visual critical rule 15](../vsb/SKILL.md#critical-rules-read-first)).

Status can be `queued | in_progress | completed | failed | cancelled`. Open the
finished clip for the user with `open <file>` (the default player, not Preview
— Preview is for images, [visual critical rule 14](../vsb/SKILL.md#critical-rules-read-first)).

`--download` only if the user opted into local saves — otherwise fetch with
`--result --json` alone and hand back the share page
`https://visualsandbox.com/share/<job_id>/`, never a raw CDN URL
([visual critical rule 5](../vsb/SKILL.md#critical-rules-read-first)).

## Picking a model

Verify with `visual models --modality video --json | jq '.models[] | {slug, category, owner}'`.

| Task | Default slug | Notes |
|------|--------------|-------|
| Cinematic text-to-video, top quality | `video/veo-3.1` | Google. ~60–180s wall time. Most expensive. Best motion + lighting. |
| Cinematic but cheaper / faster | `video/veo-3.1-fast` | Same model family, ~30–60s, ~half the cost. Default for most use. |
| Image-to-video with brush motion | `video/kling-v3-motion-control` | Kuaishou. Requires a seed image + a motion specification. Fine-grained control over what moves. |
| General-purpose, cheap | `video/seedance-2` | ByteDance. Solid quality, lower cost. The only Seedance with 1080p and 4K. See [`vsb-seedance`](../vsb-seedance/SKILL.md). |
| Same family, faster | `video/seedance-2-fast` | Lower quality but ~2× faster than `seedance-2`. See [`vsb-seedance`](../vsb-seedance/SKILL.md). |
| Cheapest Seedance, drafts and batches | `video/seedance-2.0-mini` | ByteDance. Same inputs as `seedance-2` at the lowest rate; 480p/720p only; one reference video + one reference audio. See [`vsb-seedance`](../vsb-seedance/SKILL.md). |
| Newest Seedance, many references | `video/seedance-2.5` | ByteDance. Up to 30 reference images, reference videos and audios as lists, native audio, `adaptive` aspect; 480p to 1080p, and `--draft true` for a cheap 480p take to finish at 1080p. Runtime in [`vsb-seedance`](../vsb-seedance/SKILL.md), prompt craft in [`vsb-seedance-prompting`](../vsb-seedance-prompting/SKILL.md). |
| Everything in one endpoint, multi-shot, native audio | `video/kling-v3-omni-video` | Kuaishou. Text-to-video, start and end frames, up to 7 reference images, reference-video edit or style transfer, lip-synced audio, and up to 6 shots in one clip. 3–15s, `standard` 720p / `pro` 1080p / `4k`. Slow, about 3 minutes. |
| A portrait performs an audio file | `video/kling-avatar-v2` | Kuaishou. Audio-driven talking head. Feed one portrait plus one audio file and the face lip-syncs the whole clip. No prompt-driven motion. Output length matches the audio. `std` to iterate, `pro` for 1080p. |
| Short clip with sound, cheap, any length 1–15s | `video/grok-imagine-video` | xAI. Text-to-video and image-to-video on one slug. Native audio always on, no toggle. 480p/720p at one flat rate per second. ~50s for a 5s 720p clip. |
| Animate a still and keep its exact look | `video/grok-imagine-video-1.5` | xAI, preview. Image-to-video only, `--image` is required. Holds the detail and lighting of the source frame. Faster than the base model (~33s for 5s 720p) and costs more per second. |
| Cheapest in catalog, iterate fast | `video/p-video` | Pruna AI. Built-in `draft` toggle drops cost ~4×. Supports text, image, AND audio conditioning. Looser safety filter than Seedance. See [`vsb-p-video`](../vsb-p-video/SKILL.md). |
| Storyboard a clip from keyframes, or continue one, with audio | `video/flux-3` | Black Forest Labs. Prompt alone, 1 image (first frame), 2 images (first and last), or 3-10 as an ordered storyboard; or `start_video` to continue a clip. Images and `start_video` are mutually exclusive, and a continuation caps at 15s. 5-20s, 720p/1080p, audio on by default, `draft` for a cheap 720p preview. Cuts between shots unless you ask for one continuous take. |
| Reference-led shot with dialogue, a set voice, or 2K | `video/minimax-h3` | MiniMax. Generates stereo dialogue, foley and score in the same pass as the picture, and takes a reference audio clip to set the voice. 9 images, 3 videos, 3 audio clips, 4-15s, 768p or 2K. The soundtrack is never optional, so name each speaker and say what must stay quiet. |
| One long unbroken shot, up to 30 seconds | `video/wan-3` | Alibaba. Ties the longest single clip in the catalog and costs little per second. Silent by default. 480p/720p/1080p, negative prompt, prompt expansion on by default. Takes a first frame, or references (see the next row), never both. |
| Put a subject into a clip you already have, on Wan | `video/wan-3` with `--reference_videos` | Alibaba, reference mode. Up to 5 reference videos (15s in total), 10 images and 5 audio clips. Wan 3.0 has **no video edit**: the clip is a reference, and the model makes a new clip from it. Runs on fal at twice the default Wan rate, plus the seconds of the reference video. See [Wan 3.0](#wan-30-first-frame-or-references). |
| Fast clip with sound, or any 4K output | `video/ltx-2.5-fast` | Lightricks. Synced audio in one pass, 720p to 4K, first and last frame, seconds to render. Two length limits stack: 2K and 4K stop at 10s, and 48/50 fps stops at 10s at any resolution. 16:9 and 9:16 only. |
| Quality Pruna tier, with speech and 1080p | `video/p-video-2` | Pruna AI. Successor to `p-video`: 1-20s, 720p/1080p at 24/48 fps, first and last frame, native speech and lip-sync from dialogue written in the prompt, audio-conditioned motion, `draft` halves the rate. An audio track or Auto duration sets the length, so the price settles after the run. |
| Best Pruna picture, silent | `video/p-video-2-pro` | Pruna AI. Text and image to video, 5-15s, 480p/768p, first and last frame, `mode` speed or quality, `prompt_upsampler` off/turbo/max. No audio at all and no 1080p; finish a delivery on `video/video-upscale`. |
| Edit a clip you already have, with a prompt | `video/p-video-edit` | Pruna AI. Source MP4/MOV up to 15s, output the same length. Up to 4 reference images bind the edit to a product, a face or a look. `draft` is the cheaper preview. Keeps the source audio. One principal change per prompt. |
| Swap who is on camera, keep the shot | `video/p-video-replace` | Pruna AI. Source clip plus 1-3 front-facing photos. Scene, camera, lighting and performance survive, only the person changes. 720p/1080p, `turbo` for speed, source up to 30s. Name who to change in `instruction_prompt` when two people are in frame. |
| Move a still with a clip's motion and audio | `video/p-video-animate` | Pruna AI. One `image` plus one driving `video`. The image sets the look, the video sets the motion, timing and audio, so lip sync needs no second pass. 720p/1080p, `turbo`, source up to 30s. Cheaper than `kling-v3-motion-control`, which adds an orientation control. |
| A photo speaks a typed script | `video/p-video-avatar` | Pruna AI. The only avatar model that writes the speech itself: type the words and pick one of 30 voices across 10 languages, or attach audio to override both. One photo in, MP4 out at 720p or 1080p. The cheapest talking head here. Length follows the speech; keep clips under 3 minutes or the face drifts. |
| Change what a person on camera says | `video/lipsync-2-pro` | Sync. Redraws only the mouth and keeps your footage, so it starts from video, never a still. The person must already talk in the clip. Makes no voice. Source up to 30s, `sync_mode` decides what happens when the two lengths differ. Slow by design: minutes for a clip of seconds. The final pass, not the draft pass. |
| Enlarge a short clip and rebuild its detail | `video/flux-video-upscale` | Black Forest Labs. Video in, video out; keeps the frame shape and the audio. `upscale_factor` 1.5-3, output capped near 4K, `creativity` 0 precise (faithful, for faces and products) or 1 creative (invents detail, tuned for generated footage). Source MP4 under 50 MB and 6s. Use `video/video-upscale` for longer or real footage and for frame-rate changes. |
| Enlarge a finished clip, or change its frame rate | `video/video-upscale` | Topaz Labs. Not a generator: video in, video out, no prompt. 720p / 1080p / 4K and 24 / 30 / 60 fps. Source MP4 or MOV under 200 MB, capped at 60s / 30s / 10s by target resolution. Use it to finish a 720p generation for delivery. |
| Rebuild lost detail in a soft, old or generated clip, fast | `video/starlight-fast-2` | Topaz Labs. Generative (diffusion) upscaler, no prompt. `resolution` 1080p or 4k. Source MP4, MOV or WEBM, up to 10s. Keeps the source frame rate, no fps control. Billed per output frame, so a 60fps source costs twice a 30fps one. Half the price per frame of `starlight-precise-2.6`. Sound in the output is not documented. |
| Rebuild faces, fabrics and fine text for final delivery | `video/starlight-precise-2.6` | Topaz Labs. The quality Starlight tier, no prompt. `resolution` 1080p or 4k, `sharpness` 1-5 (default 3; lower for faces, higher for text). Source MP4, MOV or WEBM, up to 5s. Keeps the source frame rate. Twice the price per frame of `starlight-fast-2`; test there first. |

## People who talk: pick the sound path before you spend

Read this section before any video in which people speak. The model you pick
decides who makes the voice, who moves the lips, and whether the clips have
sound at all. A wrong pick costs the whole batch.

### Which model does what

Prices are per second of output at 720p, from `visual pricing` in October 2026.
Read them live before you quote.

| Slug | Photoreal faces | Speech it writes | Takes your voice track | $/s | Use it for |
|------|-----------------|------------------|------------------------|-----|------------|
| `video/veo-3.1` | Accepted, a child too, in a real run | Yes. `--generate_audio true`, the line in double quotes | No | 0.25 silent, 0.50 with audio | **Path A default.** Native speech and lips in one pass |
| `video/kling-v3-omni-video` | Accepted, a child too, in a real run | Yes. `--generate_audio true` (the default is `false`), the line in quotes | No | 0.21 silent, 0.28 with audio | Path A for up to 15 s, or several shots in one clip |
| `video/p-video-2` | Accepted | Yes, from quoted dialogue | Yes, `--audio`. The clip runs as long as the audio | 0.02 draft, 0.04 standard | **Path B default.** Cheapest, one voice across shots |
| `video/kling-avatar-v2` | Not tested | No | Yes, `--audio`, one portrait. Length = audio | 0.07 `std`, 0.14 `pro` | A talking head with little body motion |
| `video/lipsync-2-pro` | Accepted | No | Yes, `--audio`, on a clip you already have | 0.11 | New words on a clip where the person already talks |
| `video/seedance-2.5` | **Refused**, AI faces too. An AI-made face passes with `--ai_character true` | Yes, from quoted dialogue | Voice samples in `reference_audios`, see Path C | 0.29 | Shots with no photoreal face, or an AI character |

### Path A: native speech, one voice per clip

Run `video/veo-3.1` with `--generate_audio true`. Write the line in the prompt
in double quotes and name who says it. The model makes the voice, the lip
movement and the room sound in one run. Pick this path when one voice per clip
is fine: one speaker, an ad, a short scene.

- Each clip invents its own voice. The same character can sound different in
  the next shot. Describe the voice the same way in every prompt (age, accent,
  pitch, pace) to keep it close. It still drifts.
- Veo cannot take an ElevenLabs voice or any other audio file.
- A clip is 4, 6 or 8 seconds. `--reference_images` work only at 16:9 and 8
  seconds, and Veo ignores `--last_frame_image` when they are set.
- `video/veo-3.1-fast` is the same path at a lower price, with audio. It takes no
  reference images, and its face check was not tested.

### Path B: one voice in every shot

Make each line with `audio/elevenlabs-tts` and one designed voice per
character ([`vsb-audio`](../vsb-audio/SKILL.md)). Then give the line to a
model that takes audio:

1. **`video/p-video-2 --image <still> --audio <line>` (Recommended).** It is the
   cheapest path, and the voice is the same in every shot. The clip runs as
   long as the audio, so `--duration` has no effect. Pad the line with silence
   to the shot length you want. Say in the prompt that the person speaks, and
   leave sound words out of the prompt. The mouth moves less than with native
   speech.
2. **A clip in which the person already talks, then `video/lipsync-2-pro`.**
   Make the clip with Path A, or prompt the speech motion ("she talks to him,
   her mouth moves"). Lipsync redraws the mouth to follow the ElevenLabs line,
   and the output carries that line. Pad the line to the clip length and pass
   `--sync_mode cut_off`. Pass `--active_speaker true` when two faces are in
   frame.

ElevenLabs Voice Design refuses a voice that reads as a child. Path B has no
child voice, so tell the user before you plan a child who speaks.

### What Lipsync 2 Pro is, and what it is not

Lipsync 2 Pro changes the words of a clip in which a person already talks. Use
it to dub, to fix a line, or to swap a voice for one that stays the same
across shots. It makes no voice. It does not make a still face or a closed
mouth talk: Sync's docs say a clip with no speaking motion gets no lip
movement. A silent clip of a person who does not talk is the wrong input.

### Seedance 2.5 and photoreal people

- ByteDance's real-face detector refuses every input with a photoreal face,
  AI-generated faces included. The error is `provider_safety`, "The input or
  output was flagged as sensitive". A still with no face passes.
- `image` (the first frame) cannot go with `reference_images`,
  `reference_videos` or `reference_audios`. The error is E006.
- `reference_audios` drives lip-sync, but it needs at least one reference
  image or video. That reference carries the face, so the face filter refuses
  it too.
- `--ai_character true` lets an AI-made face through and keeps it the same
  across shots. Ask the user first, and never set it for a real person.
  Recipe in [`vsb-seedance`](../vsb-seedance/SKILL.md#one-realistic-ai-character-across-shots).
- Seedance speaks a line from `reference_audios` again in its own voice, so
  the voice drifts from clip to clip. To keep one voice, run each clip
  through `audio/elevenlabs-voice-changer` and put that sound back with
  `tool/video-add-audio --mode replace`. Recipe in
  [`vsb-seedance`](../vsb-seedance/SKILL.md#a-talking-ai-presenter-in-one-voice).
- Use Seedance 2.5 for shots with no photoreal face. A stylized character may
  pass; test one clip first.

### Path C: Seedance 2.5 with voice samples, for cartoon characters

Use this path for a series of shots with stylized characters who talk. The
voices stay the same in every shot, and Seedance moves the mouths and makes
the sound effects in the same run. A cartoon bird passed the face filter on
2026-10-05.

1. Make one voice sample for each speaker, once for the whole series: a
   designed ElevenLabs voice ([`vsb-audio`](../vsb-audio/SKILL.md)), or the
   real voice of a product. Put several kinds of lines in it: a question, an
   order, a laugh.
2. Cut the samples. **All reference audio of one run must be 15 seconds or
   less in total.** Two samples of 32 s and 18 s failed with "The model
   rejected these inputs". Samples of 8.8 s and 5.3 s passed. Cut at a pause.
3. Upload the samples once, and pass the same URLs in every shot:
   `--reference_audios '["<speaker 1>","<speaker 2>"]'`.
4. Pass the storyboard frame as a reference image, not as `--image`. A
   reference audio cannot go with a first frame (E006). Write "Image 1 is
   the opening shot: start on this composition". The clip starts close to
   the frame, not on it. Add the character sheet as Image 2.
5. Write each line in the prompt, and name its voice:
   `The bird says, in the voice of Audio 1: "Make it blue." Its beak opens
   and closes in sync with its words.` For a voice from off screen, say that
   no character moves its mouth to it.
6. End the prompt with: `Audio 1 and Audio 2 are only voice samples: copy the
   voices, not their words. No other speech. No music.` Add the music later
   in the edit, over all the shots.

Do not join the exact lines of one shot into the reference audio. Each shot
then gets a different audio, and Seedance changes the voice from shot to shot.

### Before you spend

1. **Say how the sound gets made, before the first run.** Name the path. When
   the clips are silent (`--generate_audio false`), say so, and say where the
   voices, effects and music come from. The user sees silent clips on the
   canvas and must know why.
2. **Run one pilot of the whole chain.** Make one shot with picture, voice,
   lips and mix. Show it to the user and get a yes before the batch.
3. **Say the full price of a batch before you run it** when it is more
   than a few runs. Count every clip, every voice line and the likely retakes.
4. **Check the sound of every result.** A clip can come back with no audio
   stream. No output from this command means no audio:

   ```bash
   ffprobe -v error -select_streams a -show_entries stream=codec_name,duration -of csv=p=0 clip.mp4
   ```

5. **Mix with `visual video timeline`** ([`vsb-timeline`](../vsb-timeline/SKILL.md)):
   shots on the base layer, voices, effects and music on the audio layer.

## Veo 3.1 (text-to-video, image-to-video)

```bash
# Text-to-video
JOB=$(visual run video/veo-3.1-fast \
  --prompt "a hummingbird hovering near a red flower in slow motion, sunlight filtering through leaves" \
  --aspect_ratio 16:9 \
  --duration 8 \
  --async --json | jq -r '.job_id')

# Image-to-video — pass the still image to seed the first frame (verify the exact
# field name with `visual schema video/<slug>`; currently `image` for veo + kling).
# IMPORTANT: always pass --aspect_ratio matching the source image. Most video
# models default to 16:9 and will silently crop/letterbox a portrait seed.
URL=$(visual upload ./still.jpg --json | jq -r '.url')
JOB=$(visual run video/veo-3.1-fast \
  --prompt "the woman turns her head and smiles" \
  --image "$URL" \
  --aspect_ratio 9:16 \
  --duration 8 \
  --async --json | jq -r '.job_id')
```

### Matching source aspect

When the seed comes from a sandbox node, read its aspect off the live canvas
instead of guessing — `visual sandbox selection --json | jq -r '.nodes[0].generation.aspect_ratio'`
gives you `"9:16"`, `"16:9"`, `"1:1"`, etc. Pass that string straight into
`--aspect_ratio`. For an uploaded local file, use `sips -g pixelWidth -g pixelHeight ./still.jpg`
(macOS) or `identify -format "%wx%h" ./still.jpg` (ImageMagick) and pick the
nearest ratio in the model's `enum` (`visual schema video/<slug> --json | jq '.inputs.aspect_ratio.enum'`).

Veo prompts work best when they describe **camera + subject + motion**. "Static
shot of a tiger" is a hint to keep the camera still; "tracking shot following
the tiger" implies movement.

## Grok Imagine Video and 1.5 (audio always on)

```bash
# Text-to-video, base model only.
JOB=$(visual run video/grok-imagine-video \
  --prompt "a surfer drops into a heavy wave at dawn, camera tracks alongside, spray and board chatter" \
  --aspect_ratio 16:9 \
  --resolution 720p \
  --duration 5 \
  --async --json | jq -r '.job_id')

# Image-to-video. 1.5 requires --image; the base model treats it as optional.
IMG=$(visual upload ./frame.jpg --json | jq -r '.url')
JOB=$(visual run video/grok-imagine-video-1.5 \
  --image "$IMG" \
  --prompt "slow push in, she turns to the camera and smiles, rain on the window" \
  --aspect_ratio auto \
  --duration 5 \
  --async --json | jq -r '.job_id')
```

Both models share one schema: `prompt`, `aspect_ratio` (`auto`, `16:9`, `4:3`,
`1:1`, `9:16`, `3:4`, `3:2`, `2:3`), `resolution` (`480p` or `720p`),
`duration` (1–15s, default 5), and `image`. Rate per second is flat across
resolutions, so 720p is the default and 1080p costs no more.

- **Audio is always generated and there is no toggle.** Write the sound design
  into the prompt. Naming the sounds ("cars passing, a skateboard rolling on
  pavement") beats a category word ("city noise").
- **`--image` is required on 1.5** and optional on the base model, where it
  sets the first frame. A prompt-only run belongs on `video/grok-imagine-video`.
- **`auto` aspect** follows the attached image, or falls back to 16:9 when
  there is none. It is the safe setting for image-to-video.
- **Billing follows the delivered length**, not the requested one, so a clip
  that comes back short costs less than the estimate.
- No reference-image list, no last-frame pin, and no video editing on either
  slug. Chain clips instead: feed the last frame of one in as the `--image` of
  the next.

## Kling motion control (image → video with directed motion)

```bash
URL=$(visual upload ./portrait.jpg --json | jq -r '.url')
JOB=$(visual run video/kling-v3-motion-control \
  --image "$URL" \
  --prompt "the wind blows her hair to the right" \
  --duration 5 \
  --async --json | jq -r '.job_id')
```

Run `visual schema video/kling-v3-motion-control --json` first — it has
specific motion-control fields beyond `prompt`.

## Kling Avatar 2.0 (portrait + audio → talking head)

```bash
IMG=$(visual upload ./host.jpg --json | jq -r '.url')
AUD=$(visual upload ./line.mp3 --json | jq -r '.url')

JOB=$(visual run video/kling-avatar-v2 \
  --image "$IMG" \
  --audio "$AUD" \
  --mode std \
  --async --json | jq -r '.job_id')
```

The audio drives the clip, so there is no `duration` and no `aspect_ratio`.
The output runs as long as the audio. The provider enforces the limits at
upload: the portrait is JPG or PNG under 10 MB, at least 300 px per side, with
an aspect ratio between 1:2.5 and 2.5:1; the audio is MP3, WAV, M4A, or AAC
under 5 MB. `--prompt` is optional and only nudges emotion or a small camera
move; leave it empty for a neutral read. `std` and `pro` share one engine, so
iterate on `std` and re-render the winner on `pro` with the same inputs.

Billing reserves credits for the audio's full duration up front, then refunds
the unused part when the clip finishes.

## Kling 3.0 Omni (references, reference video, multi-shot)

```bash
JOB=$(visual run video/kling-v3-omni-video \
  --prompt "the woman in the first image walks into the cafe from the second image and orders" \
  --reference_images "[\"$URL1\",\"$URL2\"]" \
  --duration 10 \
  --mode pro \
  --generate_audio true \
  --aspect_ratio 16:9 \
  --async --json | jq -r '.job_id')
```

- Bind references by position in the prompt. Write "the first image", "the
  second image". Up to 7 references, or 4 when a reference video is attached.
- `--reference_video` has two modes. `--video_reference_type base` rewrites
  the clip in place and keeps its motion and timing. `feature` lifts the camera
  move and the look onto a new prompt-driven scene.
- Native audio turns off when a reference video is attached, because the
  reference supplies the track. `4k` does not accept a reference video.
- `--multi_prompt` scripts up to 6 shots in one clip, each with its own prompt
  and duration. Read `visual schema video/kling-v3-omni-video --json` for its
  exact shape before you write one.
- `--generate_audio true` costs more per second than audio off. Iterate on
  `standard`, lock the take on `pro`, then re-render on `4k` unchanged.

## Wan 3.0 (first frame or references)

Wan 3.0 has three modes on one slug. The inputs pick the mode:

- A prompt alone makes text-to-video.
- `--image` animates a first frame.
- `--reference_images`, `--reference_videos` or `--reference_audios` makes
  reference-to-video. It cannot take `--image`. Pass that frame as a
  reference image instead.

Wan 3.0 has no video edit. If the user asks to edit a clip "with Wan", use
reference mode and say that it makes a new clip from the reference. Do not
run another model, such as `video/p-video-edit`, without asking first.

```bash
JOB=$(visual run video/wan-3 \
  --reference_videos ./couch.mp4 \
  --reference_images ./hen.png \
  --prompt "Put the hen from Image 1 on the couch in Video 1. She jumps and flaps her wings. Keep the camera motion and the room of Video 1." \
  --duration 10 --resolution 720p --aspect_ratio 9:16 \
  --async --json | jq -r '.job_id')
```

- Name each reference by position in the prompt: "Image 1", "Video 1",
  "Audio 1".
- The CLI uploads a local file path in each reference field.
- A reference video must be at least 16 fps. All reference videos together
  stop at 15 seconds. Trim a long clip first with `visual video crop --start 0 --duration 15`.
- Reference mode runs on fal only. The price is fal's rate per output second,
  plus the same rate for each second of reference video. Before the run the
  price holds the 15-second maximum. After the run it falls to the real length.
- `--generate_audio true` adds sound and also runs on fal. The default is a
  silent clip.
- `--negative_prompt` does not work with references or audio.

## Topaz Video Upscale (finish a clip, no prompt)

```bash
SRC=$(visual upload ./clip.mp4 --json | jq -r '.url')

JOB=$(visual run video/video-upscale \
  --video "$SRC" \
  --resolution 1080p \
  --fps 30 \
  --async --json | jq -r '.job_id')
```

It takes no prompt, like the two Starlight slugs. The source clip is the whole
input, so there is no `--prompt`, no `--aspect_ratio` and no `--duration`, and
the output keeps the shape of the source.

- `--resolution` is `720p`, `1080p` (default) or `4k`. `--fps` is `24`, `30`
  (default) or `60`, so the same run can also retime a choppy clip.
- **The source has hard caps and they differ per resolution**: 60 seconds at
  720p, 30 at 1080p, 10 at 4K. The file must be MP4 or MOV under 200 MB. Cut a
  longer piece into parts, upscale each, and join them in an editor.
- Billed per second of output. The rate rises with resolution and 60fps costs
  twice 30fps, so run `visual pricing video/video-upscale --json` before a 4K job.
- Expect a wait: a 12 second source took about 43 seconds at 720p/30fps and
  about 173 seconds at 1080p/60fps. 4K is roughly four times 1080p.
- It enlarges and retimes. It does not restyle and it adds no content, so a
  soft source comes back soft, only bigger.
- **The common chain**: generate the shot on the model with the best motion,
  then finish it here. A still image goes to `image-enhance/upscale` instead,
  never here.
- **Starlight rebuilds the detail instead.** `video/starlight-fast-2` and
  `video/starlight-precise-2.6` take the same `--video` and `--resolution`
  (`1080p` or `4k` only, no `--fps`). Precise also takes `--sharpness 1-5`.
  The caps are 10s on Fast 2 and 5s on Precise 2.6. Both bill per output frame
  at the source frame rate, so a 60fps source costs twice a 30fps one.

## Cost estimation (do this BEFORE running)

```bash
visual pricing video/veo-3.1-fast --json
# {
#   "slug": "video/veo-3.1-fast",
#   "currency": "USD",
#   "unit": "second",
#   "user_cost_estimate": 0.19,
#   ...
# }
```

Most video models are billed per *second of output*. An 8-second clip
costs eight times the rate a second, and `veo-3.1` costs more than
`veo-3.1-fast`. Call `estimate_cost` for the exact figure. Always show the user the estimated cost before confirming.

## Cancelling

```bash
visual status "$JOB" --cancel --json
```

Returns 1 if the job already finished. Clean exit code = clean cancel.

## Dialogue text rules (any model that speaks)

Applies to every prompt that contains spoken lines — Veo dialogue, P-Video
narration, Kling Avatar scripts, and any future speech model.

- **Never put an em dash (—) or en dash (–) in dialogue text.** Speech
  synthesis vocalizes dashes unpredictably — a dramatic pause at best,
  hallucinated words at worst (a real run turned `"Visual Sandbox —"` into
  audio that transcribes back as "Visual Sandbox 1008"). Use a comma, a
  period, or an ellipsis `...` for the same beat.
- Punctuation the models handle reliably: `, . ? ! ...`
- Keep the rule for the *dialogue string only* — dashes in the visual
  description parts of the prompt are fine.

## Common gotchas

- **Status can stay at `queued` for 30+ seconds** before flipping to `in_progress`. That's the provider queue, not your CLI hanging.
- **`progress` can be `null` even mid-run** — not all providers report it.
- **Some video models reject aspect ratios you'd expect to work.** Check `visual schema video/<slug> --json | jq '.inputs.aspect_ratio.enum'` to see the allowed list.
- **Default aspect is 16:9 on veo + seedance.** Image-to-video runs that omit `--aspect_ratio` silently crop or letterbox a 9:16 / 1:1 seed. Always pass the aspect that matches the source image (see "Matching source aspect" above).
- **Result `urls` may be a single-element array** — extract index 0 if you need a single URL.
- **Don't poll faster than every 3–5 seconds.** The async runner backoffs internally; tight client loops just waste API quota.
