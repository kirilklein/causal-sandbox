# When treatment effects differ

An optional chapter at `?lesson=heterogeneity`, after outcome regression. The
learner question is “Whose effects are we averaging?” Contents and outcome
regression link to it; trimming links back from its varying-effect example.
Return links resume at outcome regression or the mediator lesson. Core order and
legacy numeric URLs are unchanged.

The chapter starts with the familiar population average, ATE=2. Learners then
ask about a particular baseline group (CATE), revealing effects of 1 and 3 and
how their equal group sizes produce ATE=2. The third question asks about those
treated (ATT), introducing selection and the proportions entering that average.
The constant-effect switch and observed-data estimates follow these questions.
Treatment colors identify the two interventions; group identity is labelled
C=0 or C=1. Equations and identification assumptions are closed on entry.

## World and targets

There are 400 people, 200 at each baseline value C. Potential outcomes are
`Y(a) = 1 + 1.5C + aτ(C) + ε`, with independent standard normal outcome noise.
Effects are `τ(C) = 1 + 2C`, or 2 when the varying-effect switch is off.
Truth is computed from paired potential outcomes. The plot shows population
mean outcomes, excluding sample noise, and explicitly labels them as such.

Treatment is completely randomized within each baseline group using seeded
random rankings. Selection changes counts from 100/100 to 50/150; each step moves
five places. Exactly 200 people receive treatment. Thus group treatment
probabilities remain between 0.25 and 0.75, and both arms are present in each group.
The 50/50 population composition fixes ATE at 2. At maximum selection, 75% of
treated people have C=1 and ATT is 2.5. CATE stays at 1 and 3. With constant effects,
all targets are 2. These sample truths also equal the population targets for the
specified group proportions because effects are constant within each C group.

Slider changes preserve baseline values and potential outcomes. Toggling effect
variation preserves treatment assignment. Redraw increments seed and changes
background outcomes and assignment, keeping counts and true effects fixed.
Restart restores seed 4217, equal chances, varying effects, and the first step.
Navigation starts a fresh experiment. Reading details and changing theme do not
change data or estimates.

## Estimation and identification

The optional observed-data view computes four treatment-by-C cell means,
equivalent to fitting the saturated outcome model `Y ~ 1 + A + C + A*C`.
Their within-C differences estimate CATE. Standardizing those differences over
all rows estimates ATE; standardizing over treated rows estimates ATT. Potential
outcomes never enter estimation. Missing cells make the affected CATE and both
overall estimates unavailable. The shared effect comparison uses each target’s
own truth and the established 0–2 absolute-error color scale.

Conditional exchangeability holds by randomized assignment within C. Treatment
is well defined, positivity holds, and there is no interference. The interaction
term represents varying effects; the causal arrows alone do not specify them.
The initial equal-chance setting demonstrates heterogeneity without confounding.
CATE describes an average conditional on C, not an identified individual effect
in general. No CATE machine learning or treatment policy optimization is taught.

## Validation

`npm test` includes potential-outcome invariance, exact averaging examples,
constant effects, hand-computed observed-data estimates, missing cells, seeded
reproducibility, and 200 repeated draws at each endpoint of selection.
`tests/heterogeneity-browser.mjs` is included in `npm run test:browser` and covers
staged disclosure, keyboard controls and focus, target-specific estimates,
redraw/restart, Contents, trimming links, history, narrow screens, touch, theme,
and reduced motion. Automated checks do not establish learner comprehension.
Ask learners to predict which targets change when treatment selection changes,
and then when the effect becomes constant.
