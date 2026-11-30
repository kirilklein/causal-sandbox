# Potential-outcomes motion study

Open `docs/intro-study.html`. This is a standalone animation workspace; it does
not mount a lesson or intercept any of the website's routes.

## Visual direction, version 3

Eight large grey points drift through shallow depth for several seconds. The
four on the left remain untreated (blue), and the four on the right receive
treatment (red). Each person's path forks at a different moment between roughly
5.8 and 9.2 seconds. A small pulse marks the split. The observed branch is solid;
the alternative is dashed in the opposite treatment colour. All eight alternatives
remain clearly visible. Each person has a distinct smooth health fluctuation and
gentle sideways drift; the same fluctuations appear in both potential paths.
These deviations vanish at the terminal outcomes.

From 15.5 to 19 seconds, the camera turns toward the final-outcome plane. The
patients spread evenly along the x-axis; each person's two endpoints align at
the same x-position. Outcome is vertical, and every paired connector spans exactly
two outcome units, labelled +2. Previous trajectories fade into the background
as the endpoint comparisons become the focus. There are no presentation headlines
or lesson transition.

The main animation lasts 20 seconds. Pause, scrub, replay, and optional synthesized
sound are available below the stage. Reduced motion opens a static final frame;
Play is an explicit opt-in. `?capture=1` hides controls, starts paused, and exposes
the same deterministic `window.pitchDemo.seek(seconds)` timeline for recording.

## Scientific scope

Each person's terminal outcomes still call `outcome` with the same fixed draw
from `makeNoise`. All paired gaps equal +2. Intermediate trajectories and staggered
treatment times are illustrative, not outputs of a longitudinal causal model.
The two fields are curated treatment groups for visual readability, not a
randomized sample or a demonstration of overlap. Horizontal position is a staging
lane, not a baseline-health axis. Red/blue are local to this standalone study;
the website's treatment-arm palette is unchanged.

## Preview and export

```sh
npm run dev -- --port 5188 --strictPort
APP_URL=http://127.0.0.1:5188/causal-sandbox/ npm run test:pitch
APP_URL=http://127.0.0.1:5188/causal-sandbox/ npm run record:pitch
```

The recorder requires FFmpeg and the repository's Chrome/Chromium setup. It writes
`test-results/pitch-v3/causal-sandbox-motion-study.mp4`: 1920×1080 at 30 fps, original
synthesized sound, and two extra seconds holding the last frame. `WIDTH`, `HEIGHT`,
`FPS`, and `OUTPUT_DIR` override defaults. Generated outputs stay local and ignored.
