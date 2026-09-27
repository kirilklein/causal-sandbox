# The customers you never see

**Status: rejected draft.** The user rejected this cut on 2026-09-27. It is not
approved for publication. The concept is parked in [video ideas](../../docs/video-ideas.md).

[Watch the rejected draft](exports/causal-sandbox-survivorship-linkedin.mp4) ·
[LinkedIn post draft](linkedin-post.md) · [Narration](narration.txt) · [Captions](captions.srt)

49 seconds, seven scenes, 1,470 frames. Portrait 1080 × 1350, 30 fps, H.264 with
AAC audio and fast-start metadata. Captions are burned in so the story works
without sound. This is a standalone social video, separate from the website's
existing launch film. It is not published automatically by the site build.

## Story and scientific contract

**Misconception:** a satisfaction score from the people still using a product
describes everyone who originally joined.

**Takeaway:** ask who disappeared before measurement. The selected group's
score can be correct while being insufficient for the broader question.

The fictional cohort has 1,000 customers. Of these, 900 leave, and every one of
the remaining 100 answers the survey. Ninety report being happy. Satisfaction
among remaining customers is therefore 90%; retention is 10%. These are different
quantities with different denominators. The departed customers' satisfaction
and reasons for leaving are unknown. The example does not identify the magnitude
or direction of bias in a full-cohort satisfaction estimate and does not establish
a causal effect of the product. The mistake is generalizing the selected group's
score to everyone without justification. Following up with leavers helps recover
missing information; it does not guarantee that everyone responds or remove every
source of selection bias.

This framing follows the [Catalogue of Bias's discussion of selection bias](https://catalogofbias.org/biases/selection-bias/):
selection can make a measured group differ from the population of interest, and
the direction and size of the resulting distortion need not be known.

| Time    | Scene                           | Visual meaning                                                  |
| ------- | ------------------------------- | --------------------------------------------------------------- |
| 0–4 s   | A 90% satisfaction dashboard    | The attractive headline is a question to investigate            |
| 4–10 s  | 1,000 customers                 | 100 dots, each representing 10 people                           |
| 10–17 s | 900 leave                       | The same 90 dots disappear; the last 10 retain their identities |
| 17–24 s | Survey the remaining 100        | Nine dots are happy, one is not; all 100 respond                |
| 24–32 s | Reveal the omitted customers    | Dashed outlines mean not asked, never unhappy                   |
| 32–41 s | Name survivorship bias          | Separate who was measured from whom we want to understand       |
| 41–49 s | Follow up with people who leave | Practical question and Causal Sandbox invitation                |

Position is a packing layout, not a measured customer attribute. Dot motion
represents leaving the observed group or magnifying the same people. Green means
reported happiness, grey means not happy once surveyed, and dashed outlines mean
unmeasured. Labels and check/minus marks support interpretation without color.

## Preview and export

From the repository root, after `npm ci`:

```sh
node node_modules/vite/bin/vite.js film/survivorship-bias --host 127.0.0.1 --port 5199 --strictPort
```

Open <http://127.0.0.1:5199/>. Playback is opt-in. The slider supports keyboard
seeking; Space on the page toggles playback. `?t=29` opens paused at 29 seconds.
The preview plays the narration; the exported MP4 also includes the music.

In a second terminal, with local Chrome and ffmpeg installed:

```sh
node --test film/survivorship-bias/story.test.js
node film/survivorship-bias/capture.mjs
node film/survivorship-bias/capture.mjs --video
ffmpeg -v error -i film/survivorship-bias/exports/causal-sandbox-survivorship-linkedin.mp4 -f null -
```

Use `FILM_URL` for a different preview address. `capture.mjs` checks playback,
pause, keyboard seeking, phone overflow, reduced-motion startup and browser
errors, then renders frames at exact timestamps. Keep source unchanged during
capture so Vite does not reload midway through the export. `--video` replaces
only this film's MP4 after a successful encode. The checked-in WAV files allow
rendering without a speech-service account. No API calls are made during rendering.

## Editing and audio provenance

- `story.js`: cohort counts, narration, scene times, caption times.
- `render.js`: all graphics, type, colors and animation as Canvas drawing code.
- `player.js` and `index.html`: accessible local preview and transcript.
- `audio.mjs`: narration generation, original score synthesis and text/SRT export.
- `capture.mjs`: browser verification and final video encoding.

The English narration uses the installed macOS **Daniel** system voice. It is
synthetic local narration, not ElevenLabs. The restrained ambient score is
generated from sine-wave chords by `audio.mjs`; it uses no third-party samples.
Speech is normalized during export and mixed above the quiet score.

To regenerate the audio on macOS:

```sh
node film/survivorship-bias/audio.mjs
```

`FILM_VOICE` selects another installed macOS voice. Each spoken scene is fitted
to its time slot, and the script fails if a line requires more than 1.35× speed.
For a replacement voiceover, provide an already aligned 49-second recording:

```sh
FILM_NARRATION=/absolute/path/to/narration.wav node film/survivorship-bias/capture.mjs --video
```

Changing the cohort also requires updating the authored copy and graphic layout.
Keep the same-person visual mapping and verify the tests before exporting. Scene
durations and captions must cover the full timeline without gaps. The SRT is an
edited, synchronized caption track, not a verbatim transcription of every spoken word.

## Validation for this cut

The cohort and timeline tests passed, as did the existing repository unit tests.
Local headless Chrome checks and inspection of all seven scene stills passed,
including a 390 px preview. The in-app browser was unavailable. ffprobe confirmed
1080 × 1350, 30 fps, 1,470 frames and 49 seconds with H.264/AAC; a full ffmpeg decode
completed without errors. Automated checks do not establish audience comprehension.
