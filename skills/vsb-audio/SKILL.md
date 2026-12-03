---
name: vsb-audio
renamed_from: audio
description: >
  Generate sound effects, full music tracks, spoken voiceovers and new
  voices designed from a description via Visual Sandbox. Trigger when the
  user wants short SFX, ambient audio, background music, a soundtrack, a
  voiceover, narration, text to speech or a custom voice via the visual CLI. SFX and speech runs are quick; music scales
  with track length. Submit with `--async` then poll with `visual status`
  for anything long.
license: Proprietary. See LICENSE for the terms.
---

# Audio generation with visual

> **On the MCP surface?** If the `visual-sandbox` MCP tools are in your
> tool list, use `generate` and `get_job` instead of the shell commands
> below. The model choice and the prompt craft on this page still apply.
> See [`visual` → Two ways to run](../vsb/SKILL.md#two-ways-to-run-mcp-tools-or-the-cli).

Four jobs: sound effects, music, speech and voice design. Short SFX finishes in
5–30 seconds and a few hundred characters of speech in a few seconds
(sync is fine); music can take longer, so prefer `--async` + `visual status`
for tracks over ~60s.

Start every run in a **background shell** (Claude Code: `run_in_background:
true`) so the turn stays free, and put the wait loop there too — the shell's
exit is the "done" signal. `visual status` never waits on its own. Rules in
[`visual` → Background generations](../vsb/SKILL.md#background-generations-keep-the-conversation-free).

## What's live

| Task | Slug | Notes |
|------|------|-------|
| Sound effects (0.5–30s clips) | `audio/elevenlabs-sound-fx` | ElevenLabs. Foley, ambient, transitions, UI sounds. Loop mode for tiling beds. |
| Voiceover or narration from a script (text to speech) | `audio/elevenlabs-tts` | ElevenLabs. 21 stock voices (`--voice`, default `george`), or a voice you designed (`--my_voice <name>` or `--designed_voice <sample url>`, see below). No voice cloning: a recording of a real person is refused. `--mode v4` (default) is the newest and most natural and follows audio tags like `[whispers]`, 10,000 characters per run; `v3` also follows tags, 5,000; `multilingual-v2` reads long narration more evenly, 10,000; `flash-v2.5` costs half as much, 40,000. Billed per character. |
| Voiceover or narration at a much lower rate, or in a language ElevenLabs does not cover | `audio/gemini-3.8-flash-tts` | Google's flagship voice. 30 voices (`--voice`, default `Kore`), over 130 languages detected from the text, 10,000 characters per run, WAV out. Pauses and sounds come from inline tags in English: `<laugh>`, `<sigh>`, `<short pause>`. One voice per run. No designed voice, no cloning, no `[square bracket]` tags. Billed per character. |
| Many short reads, read-aloud lines or a cheap first draft | `audio/gemini-3.8-flash-lite-tts` | The faster, cheaper Gemini 3.8 voice: about a third less than Flash. The same voices, tags and limit, over 100 languages. Switch to `audio/gemini-3.8-flash-tts` for the final take of a long or emotional read. Billed per character. |
| A new voice from a written description | `audio/elevenlabs-voice-design` | ElevenLabs Voice Design v3. Returns one MP3 sample of a new voice reading one line. A sample is an audition, not the voiceover: pass it to `audio/elevenlabs-tts` as `--designed_voice`. Run again for another take. Billed per character of the sample line. The web Composer runs one design per click. Safety-filtered: a description that reads as a child, like "girl", is refused; "woman" passes. Not voice cloning. |
| Speak a recording again in another voice (voice changer, speech to speech) | `audio/elevenlabs-voice-changer` | ElevenLabs. Takes an audio or a video file of up to 5 minutes and one of the voices TTS takes: `--voice`, `--designed_voice` or `--my_voice`. Keeps the words, the timing and the emotion; only the voice changes. Use it to put one voice back on clips that a video model voiced itself. Billed per minute of the recording: the quote holds 5 minutes, then drops to the real length. |
| Music (10s–5min tracks) | `audio/eleven-music` | ElevenLabs music_v2. Full structured tracks, vocals (model-written or your own lyrics) or instrumental. 48 kHz MP3. |
| Full song or instrumental from a style description | `audio/minimax-music-2.6` | MiniMax. One flat price per track whatever the length, so long songs are cheapest here. Own lyrics with section tags, auto-written lyrics, or instrumental. It honours a stated key and BPM. You cannot set the length: expect two to four minutes. |
| Re-sing a song you already have in a new style | `audio/minimax-music-cover` | MiniMax. The only model that takes a recording as input. Anchors on the melody and swaps the voice, instruments and arrangement, with optional replacement lyrics. The source needs audible singing, and the melody can still drift, so listen before you use it. |
| Speech-to-text | `audio/scribe` | Transcription, not generation — see [`vsb-subtitles`](../vsb-subtitles/SKILL.md). |

(Verify the live catalog with `visual models --modality audio --json` before
trusting this list.)

## ElevenLabs Sound FX

```bash
visual run audio/elevenlabs-sound-fx \
  --prompt "footsteps on wet pavement at night, slow walk, distant traffic" \
  --duration_seconds 10 --json
```

- `duration_seconds` is a preset: `auto`, `2`, `5`, `10`, `15`, `20`, `30`.
  `auto` lets the model pick — good for one-shots.
- `prompt_influence`: `loose` / `balanced` / `strict`.
- `loop true` produces clips that tile cleanly (beds, rain, room tone).

### Prompt patterns for SFX

Descriptive, sensory, concrete:

- Good: "heavy wooden door creaking open, then slamming shut"
- Good: "thunder rumbling in the distance, light rain on a tin roof"
- Bad: "scary music" → that's `audio/eleven-music`
- Bad: "happy" → too abstract, the model won't know what *sounds* happy

## ElevenLabs Text to Speech

```bash
visual run audio/elevenlabs-tts \
  --prompt "[excited] We did it! [laughs] Okay... now the hard part." \
  --voice george --mode v4 --json
```

- The flag is `--mode`, not `--version`: the CLI owns `--version`. Values:
  `v4` (default), `v3`, `multilingual-v2`, `flash-v2.5`. Limits are in the table.
- `--voice` takes one of 21 stock keys: `adam`, `alice`, `bella`, `bill`,
  `brian`, `callum`, `charlie`, `chris`, `daniel`, `eric`, `george`,
  `harry`, `jessica`, `laura`, `liam`, `lily`, `matilda`, `river`,
  `roger`, `sarah`, `will`. `visual schema audio/elevenlabs-tts --json`
  lists them.
- Audio tags (`[whispers]`, `[laughs]`, `[sighs]`, `[excited]`) work in
  `v4` and `v3` only. Put the tag where it should happen. Remove the tags before
  you switch to another mode. The voice limits what a tag can do: a calm
  voice does not shout on cue.
- Pauses come from commas and `...`. `v3` takes no SSML break tags.
- Spell hard names the way they sound, and write numbers and dates as
  words. `flash-v2.5` reads numbers the least reliably.
- Text over the mode's limit is rejected before any charge. About 1,000
  characters make a minute of speech. Split a longer script at paragraph
  breaks and run each part.
- The MP3 is a voice track for `video/p-video-2` (`--audio`, the cheapest
  way to keep one voice across shots), `video/kling-avatar-v2` (a photo
  performs the audio) or `video/lipsync-2-pro` (new words on a clip in which
  the person already talks). For voice and video in one run,
  `video/p-video-avatar` writes its own speech. Pick the path in
  [`vsb-video` → People who talk](../vsb-video/SKILL.md#people-who-talk-pick-the-sound-path-before-you-spend) before you
  make the lines.

## ElevenLabs Voice Design

Use it when no stock voice fits: a narrator for a series, a voice for each
character, a brand voice. Design once, then speak every script with it.

```bash
# 1. Design. One sample comes back in result.urls.
visual run audio/elevenlabs-voice-design \
  --prompt "Native British English. Female, in her 40s. Studio quality. Persona: calm documentary narrator. Emotion: warm, measured, curious. Low, smooth timbre with an unhurried pace." \
  --json | jq -r '.result.urls[0]'

# 2. Give the user the share page, https://visualsandbox.com/share/<job_id>/,
#    to hear it. Not right? Run step 1 again, or change the description.
# 3. Speak with it. Pass the sample URL itself, not a downloaded copy.
visual run audio/elevenlabs-tts --prompt "<script>" \
  --designed_voice "<sample url>" --mode v3 --json
```

- `--prompt` is the description, 20 to 1,000 characters. More detail gives
  a more accurate voice. A structure that works: `Native <Language>.
  <Gender>, <Age range>. <Quality level>. Persona: <2-5 words>. Emotion:
  <2-3 adjectives>.` plus a sentence on timbre and delivery.
- Name the language and the regional accent first, or the voice drifts.
  Leave out effect words (`reverb`, `echo`) and vague ones (`foreign`).
- `--text` is the line the sample reads, 100 to 1,000 characters. Omit it
  and ElevenLabs writes a line that suits the voice; the run reserves the
  longest line and is repriced down after. A longer line gives steadier,
  more expressive sample. The web Composer hides this field.
- `--designed_voice` overrides `--voice` and works in every `--mode`. Use
  the same sample for every later script so the voice stays the same.
  The first run with a sample saves it as a voice and takes about 12 s
  longer. A voice not used for a while can be saved again on its next
  run, with the same longer wait. It sounds the same and costs no more.
- Only the user who designed a sample can speak with it. Any other URL,
  an uploaded recording included, is refused. This is voice design, not
  voice cloning, and cloning is not offered.
- `--auditions 3` keeps all three takes that ElevenLabs makes of the voice,
  for the same price: `result.urls` holds three samples to compare. Each
  take is its own voice. Pass the take the person picked as
  `--designed_voice`, or as `--my_voice` (it takes the link of one take).
  Over MCP in ChatGPT, call `voice_studio` with the job id: the card plays
  the three takes and saves the picked one to a character.

### Your voices

`visual voices` lists every voice the user designed, newest first, with its id,
its name and its sample URL. Name one once, then speak with it by name, with
no sample URL to keep:

```bash
visual voices                                  # list (MCP: list_voices)
visual voices rename <id> narrator             # name it; "" clears the name
visual run audio/elevenlabs-tts --my_voice narrator --prompt "<script>" --json
```

- `--my_voice` takes a name (any case) or an id, and wins over
  `--designed_voice`. An unknown name fails before any charge.
- Two voices of one user cannot share a name.

## ElevenLabs Voice Isolator

Use it when a recording has the right voice under noise: a street, a fan,
music. It keeps the speech and removes the rest. Run it on a recording before
a voice clone or a transcript, or on a clip's sound before you put it back
with `add_audio`.

```bash
visual run audio/elevenlabs-voice-isolator --audio "<url of the recording or the video>" --json
```

Up to 5 minutes; a video gives its sound. Billed by the length of the
recording. `visual pricing audio/elevenlabs-voice-isolator --json` gives the rate.

## ElevenLabs Voice Changer

Use it when a recording has the right words and timing but the wrong voice.
The main case is a video model, such as Seedance 2.5, that speaks your line
again in its own voice. Change the voice back, then put the sound on the clip.

```bash
# 1. A video is fine: the run takes its sound.
NEW=$(visual run audio/elevenlabs-voice-changer --audio "<clip url>" \
  --my_voice narrator --json | jq -r '.result.urls[0]')
# 2. Replace the clip's own sound with the new voice.
visual run tool/video-add-audio --video "<clip url>" --audio "$NEW" --mode replace --json
```

- The output is as long as the input, so the lip sync of a clip holds.
- Turn on `--remove_background_noise true` when the recording has room tone
  or music. Without it, the noise can come back as a hiss in the new voice.
- 5 minutes at most per run. Cut a longer recording into parts.
- It takes the same voices as Text to Speech. A recording of a real person
  cannot become a voice: there is no voice cloning.

## Eleven Music

```bash
visual run audio/eleven-music \
  --prompt "Minimal modern electronic promo track. Warm analog synth pads, soft four-on-the-floor kick, sparse bell melody. Clean, premium, optimistic. 100 BPM." \
  --duration_seconds 30 --instrumental true --json
```

- `duration_seconds`: 10–300 (default 30). The exact length is pinned in
  the request, so the price shown at submit is exact and the track comes
  back at precisely that length — match it to your edit.
- `instrumental true` forces no vocals — the right call for background
  beds under dialogue or voiceover. Omit it and the model writes and
  performs vocals fitting the prompt (multilingual).
- **Brief it like a composer**: genre, mood, instrumentation, tempo/key
  ("100 BPM in A minor"). Use-case framing also works ("ad for a sneaker
  brand", "peaceful meditation bed").
- **Don't name artists or songs** — the provider rejects prompts that
  reference copyrighted music. The error includes a suggested rewrite;
  use it.
- `lyrics`: your own words, sung verbatim. See the next section.
- Licensing: commercial use OK (ads, social, podcasts, apps, games).
  NOT covered: releasing tracks on Spotify/Apple Music or offline
  TV/radio/film broadcast. Mention this if the user plans distribution.

### Your own lyrics

Pass `--lyrics` and the model sings those words instead of writing its
own. One line per row; blank lines separate sections. Section tags in
square brackets are optional and honoured: `[Verse 1]`, `[Chorus]`,
`[Bridge]`. Inline directions in curly braces are not sung: `{guitar solo}`.

```bash
visual run audio/eleven-music \
  --prompt "Upbeat acoustic pop, female vocals, bright and simple, 120 BPM." \
  --duration_seconds 60 \
  --lyrics "$(cat lyrics.txt)" --json
```

`lyrics.txt`:

```text
[Verse 1]
Sandbox in the morning light
Every pixel feels just right

[Chorus]
Visual Sandbox, run it now
One click and we show you how
```

- The `prompt` still sets the style: genre, mood, vocals, tempo. Keep the
  words in `lyrics`, not in the prompt.
- Lyrics can be in any language. The style prompt should stay in English.
- Under the hood the server asks ElevenLabs for a composition plan with
  your lines, checks every line survived, pins the section lengths to
  `duration_seconds`, then composes. The price is unchanged: by track
  length only.
- `--lyrics` and `--instrumental true` together are rejected. Pick one.
- Size the track to the words: about 4 sung lines per 20 seconds. The
  planner adds an intro and outro around your sections.
- Max 3000 characters of lyrics.

### Async + poll (tracks over ~60s)

```bash
JOB=$(visual run audio/eleven-music --prompt "..." --duration_seconds 120 \
  --instrumental true --async --json | jq -r '.job_id')
visual status "$JOB" --json | jq -r '.status'   # non-blocking peek

# Wait — run this in a BACKGROUND shell; it notifies on completion.
until visual status "$JOB" --json 2>&1 | jq -e '.status | IN("completed","failed","cancelled","error")' > /dev/null; do sleep 10; done
visual status "$JOB" --result --download "./out/{request_id}.mp3" --json > "/tmp/vsb-$JOB.json"
```

Play the finished track for the user with `open <file>` (the default player).

`--download` only if the user opted into local saves — otherwise fetch with
`--result --json` alone and hand back the share page
`https://visualsandbox.com/share/<job_id>/`, never a raw CDN URL
([visual critical rule 5](../vsb/SKILL.md#critical-rules-read-first)).

## Cost estimation

```bash
visual pricing audio/elevenlabs-sound-fx --json   # per clip
visual pricing audio/eleven-music --json          # per minute of music
visual pricing audio/elevenlabs-tts --json        # per 1,000 characters of text
visual pricing audio/elevenlabs-voice-design --json  # per 1,000 characters of the sample line
```

Speech is billed per character of text, spaces and audio tags included.
`flash-v2.5` costs half as much as the other modes.

Music is billed by track length, prorated per second — a 30s bed costs a
little, and a 5-minute song costs ten times as much.

## Common gotchas

- **Field is `prompt`** on every generation model. For speech it is the
  text to read. Run `visual schema audio/<slug> --json` to confirm before
  guessing flags.
- **Lyrics go in `--lyrics`, not in the prompt.** Words inside the prompt
  are treated as style hints and may be paraphrased; `--lyrics` is sung
  verbatim.
- **Output is `.mp3`** — set the download template extension accordingly:
  `--download "./out/{request_id}.mp3"`.
- **SFX duration caps at 30 seconds**; anything longer is a music job.
- **Music duration must fit the edit** — the model fills exactly the
  seconds you ask for; a 16s video wants a 16s track, not a trimmed 30s one.
- **No em/en dashes (— –) in any text a model will speak or sing.** Speech
  synthesis vocalizes dashes unpredictably (odd pauses, hallucinated
  words). Use a comma, period, or `...` — full rule in the dialogue section
  of [`vsb-video`](../vsb-video/SKILL.md).
