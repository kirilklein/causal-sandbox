<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand-mark-dark.svg">
    <img src="docs/brand-mark-light.svg" alt="" width="76" height="64">
  </picture>
</p>

<h1 align="center">Causal Sandbox</h1>

<p align="center"><strong>Learn causal inference by experimenting on a study where you can see what would have happened.</strong></p>

<p align="center">
  <a href="https://kirilklein.github.io/causal-sandbox/?lesson=what-if&amp;course=foundations"><strong>Start with one patient →</strong></a> ·
  <a href="#causal-inference-from-scratch">Browse the six modules</a> ·
  <a href="https://kirilklein.github.io/causal-sandbox/?sandbox=graph-lab">Build a causal graph</a>
</p>

**How can a treatment help every patient, yet the patients who receive it finish worse off on average?** In Causal Sandbox you can take the same 100 simulated patients, change who gets treated, and watch the result flip. Pick a patient and you can see both possible futures, including the one a real study would never observe.

[![A patient's health follows two possible paths after the treatment decision. The gap on the final day is the treatment effect.](docs/intro.gif)](https://kirilklein.github.io/causal-sandbox/?lesson=what-if&course=foundations)

## Try the puzzle

1. Give the sickest patients priority for treatment. Which group has the higher average health score on day 12?
2. Give the same share of patients treatment at every starting severity. Watch the two averages change.
3. Compare treated and untreated patients at a **single** severity. Can you explain how the overall result changed sign while the treatment kept helping?

[Try the patient experiment →](https://kirilklein.github.io/causal-sandbox/?lesson=trajectory-landscape)

## Causal Inference from Scratch

A free course for people who know what an average is and are new to causal inference. The first five modules follow the patient study. The sixth gives you a job-training study to solve on your own. You can work on a phone, tap a variable to select it, and resume a lesson in the same browser.

| Module                                                | What you’ll do                                                                                                                                         |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **1 · What does it mean for a treatment to work?**    | Reveal a patient’s missing outcome, then rerun a randomized trial. See why the estimated benefit changes across trials.                                |
| **2 · Why do treated patients look worse?**           | Change who receives treatment, then increase the sample size. Explain how a comparison can be precise and still misleading.                            |
| **3 · What should we adjust for?**                    | Tap variables on a causal graph. Trace what happens when you adjust for baseline severity, early recovery, or entry into a registry.                   |
| **4 · How do we estimate the effect?**                | Compare patients within severity groups, average their results for a target population, then try outcome regression and inverse probability weighting. |
| **5 · When should we distrust the estimate?**         | Find a group with nobody untreated, reveal a hidden common cause, and inspect a model that misses a curve. Decide what you would investigate next.     |
| **6 · Did a job-training offer increase employment?** | Choose a fair comparison, calculate the six-month employment difference, and decide what the city can conclude about offering training.                |

[View all six modules →](https://kirilklein.github.io/causal-sandbox/?lesson=learn) · [Run the course locally](#run-locally)

## Explore your own question

**What happens if I change who gets treated?** Open the scenario sandbox, change how strongly severity influences treatment, and compare the crude estimate with regression and weighting. The simulator’s known effect gives you a reference for each estimate. [Open the scenario sandbox](https://kirilklein.github.io/causal-sandbox/?sandbox&scenario=observed)

**What happens if I adjust for this variable?** Start with a graph, draw an arrow, and select an adjustment set. Change the strength of the arrow and compare your adjusted estimate with the total effect in the graph you drew. [Open the graph lab](https://kirilklein.github.io/causal-sandbox/?sandbox=graph-lab)

<details>
<summary>Preview the scenario sandbox and graph lab</summary>

[![Unadjusted, regression and weighted estimates alongside the simulated effect in the scenario sandbox](docs/screenshot.png)](https://kirilklein.github.io/causal-sandbox/?sandbox&scenario=observed)

[![An editable causal graph with controls for arrow strengths and adjustment](docs/graph-lab.png)](https://kirilklein.github.io/causal-sandbox/?sandbox=graph-lab&preset=pkr)

</details>

<details>
<summary>Find an experiment by topic</summary>

- **Choosing a comparison** · [Confounding and sample size](https://kirilklein.github.io/causal-sandbox/confounding/) · [Mediator adjustment](https://kirilklein.github.io/causal-sandbox/mediator-adjustment/) · [Collider bias](https://kirilklein.github.io/causal-sandbox/collider-bias/)
- **Weighting patients** · [Inverse probability weighting](https://kirilklein.github.io/causal-sandbox/inverse-probability-weighting/) · [Positivity and overlap](https://kirilklein.github.io/causal-sandbox/positivity/) · [Clipping and trimming](https://kirilklein.github.io/causal-sandbox/propensity-score-clipping-trimming/)
- **Combining models** · [AIPW and double robustness](https://kirilklein.github.io/causal-sandbox/aipw-double-robustness/) · [Targeted maximum likelihood estimation](https://kirilklein.github.io/causal-sandbox/tmle/) · [TMLE vs IPW when models are wrong](https://kirilklein.github.io/causal-sandbox/docs/tmle-robustness-preview.html)
- **Causal machine learning** · [Uplift modelling](https://kirilklein.github.io/causal-sandbox/?lesson=uplift) · [Double ML and cross-fitting](https://kirilklein.github.io/causal-sandbox/?lesson=double-ml)

</details>

## Run locally

With Node.js 22.12 or later and npm installed, start the six-module course locally.

```sh
git clone https://github.com/kirilklein/causal-sandbox.git
cd causal-sandbox
npm ci
npm run dev
```

Open the local URL printed by Vite. All simulations run in your browser. Use `npm test` for the statistical and unit tests or `npm run build` to generate the static site in `dist/`. [Contributor guide and browser checks](CONTRIBUTING.md)

## Teaching and further reading

For a class discussion, ask everyone to predict the sign of the treated–untreated difference before anyone moves the assignment slider. After the reveal, ask which patients now contribute to each average. The curriculum describes the exercises, and the methodology explains how the simulator generates outcomes. [Curriculum](docs/education-v2.md) · [Methodology](https://kirilklein.github.io/causal-sandbox/methodology/) · [Analytics notes](docs/analytics.md)

The course draws on Hernán and Robins for potential outcomes, Facure for worked examples, Neal for causal graphs, and Berkeley’s Causal Roadmap for taking a study from question to interpretation. For the advanced estimators, see van der Laan and Rose, _Targeted Learning_ (2011). [_Causal Inference: What If_](https://miguelhernan.org/whatifbook) · [_Causal Inference for the Brave and True_](https://matheusfacure.github.io/python-causality-handbook/landing-page.html) · [Neal’s course notes](https://www.bradyneal.com/Introduction_to_Causal_Inference-Dec17_2020-Neal.pdf) · [Berkeley Causal Roadmap](https://ctml.berkeley.edu/introduction-causal-inference)

Carlos Mendez’s interactive lab inspired the contextual glossary and guided experiments. Katherine Hoffman’s illustrations informed the explanation of the TMLE targeting step. [Treatment Effects in Stata](https://carlos-mendez.org/post/stata_matching/web_app/) · [An Illustrated Guide to TMLE](https://www.khstats.com/blog/tmle/tutorial-pt2)

## Feedback, citation and license

If a lesson loses you, tell us which screen you were on, what you expected, and what you saw. Suggestions from learners and instructors are welcome. For changes larger than a small fix, open an issue to discuss scope first. [Open an issue](https://github.com/kirilklein/causal-sandbox/issues/new/choose) · [Contributing](CONTRIBUTING.md)

To cite the software, use **Klein, K. (2026). _Causal Sandbox_ (Version 1.0.0) [Computer software].** GitHub provides APA and BibTeX formats. [Citation metadata](CITATION.cff) · [MIT license](LICENSE)

[![Cumulative visits to Causal Sandbox, updated daily from GoatCounter](https://raw.githubusercontent.com/kirilklein/causal-sandbox/site-views/docs/site-views.svg)](https://kirilklein.github.io/causal-sandbox/)
