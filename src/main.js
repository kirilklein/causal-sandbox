import { modules } from "./foundations-catalog.js";
import { readPilot, pilotDestination } from "./foundations-progress.js";
import { capture } from "./events.js";
import "./style.css";
import { setupTheme, themeControl } from "./theme.js";
import { setupFeedback } from "./feedback.js";
import { setupSearch } from "./search.js";
import icon from "./brand.svg?raw";

setupTheme();
setupSearch();

const params = new URLSearchParams(location.search);
const lesson = params.get("lesson") || document.body.dataset.lesson;
const page = document.body.dataset.page;
const staticPageTheme = document.querySelector(
  "#methodology-theme, #glossary-theme",
);
if (staticPageTheme) {
  staticPageTheme.outerHTML = themeControl();
  document.querySelector(".methodology-header .brand img").outerHTML = icon;
}

if (page === "glossary") {
  await import("./glossary-page.js");
} else if (page !== "methodology") {
  if (params.get("sandbox") === "graph-lab") {
    await import("./graph-lab.js");
  } else if (params.has("sandbox")) {
    await import("./sandbox.js");
  } else if (lesson === "concept-map") {
    await import("./concept-map.js");
  } else if (lesson === "final-quiz") {
    await import("./final-quiz.js");
  } else if (params.has("quiz") || lesson === "quiz") {
    await import("./quiz.js");
  } else if (["learn", "topics"].includes(lesson)) {
    const { renderLearning } = await import("./learning.js");
    renderLearning(lesson);
  } else if (
    lesson === "uncertainty" ||
    (!lesson && params.get("level") === "14")
  ) {
    await import("./uncertainty-lesson.js");
  } else if (lesson === "p-values") {
    await import("./p-values-lesson.js");
  } else if (lesson === "double-ml") {
    await import("./double-ml-lesson.js");
  } else if (lesson === "delta-method") {
    await import("./delta-method-lesson.js");
  } else if (["instrument", "instrument-hidden-confounding"].includes(lesson)) {
    await import("./instrument-lesson.js");
  } else if (modules.slice(2).some((m) => m.href === `?lesson=${lesson}`)) {
    await import("./foundations-course.js");
  } else if (lesson === "observed-difference") {
    await import("./foundations-pilot.js");
  } else if (lesson === "what-if") {
    await import("./what-if.js");
  } else if (lesson === "trajectory-landscape") {
    await import("./trajectory-landscape.js");
  } else if (lesson === "propensity-score") {
    await import("./propensity-lesson.js");
  } else if (lesson === "assumptions") {
    await import("./assumptions-lesson.js");
  } else if (lesson === "arrow-strength") {
    await import("./arrow-strength-lesson.js");
  } else if (lesson === "clipping") {
    await import("./clipping-lesson.js");
  } else if (lesson === "trimming") {
    await import("./trimming-lesson.js");
  } else if (lesson === "positivity-sensitivity") {
    await import("./positivity-sensitivity-lesson.js");
  } else if (lesson === "timing") {
    await import("./timing-lesson.js");
  } else if (lesson === "causal-relevance") {
    await import("./relevance-lesson.js");
  } else if (lesson === "front-door") {
    await import("./front-door-lesson.js");
  } else if (lesson === "difference-in-differences") {
    await import("./did-lesson.js");
  } else if (lesson === "uplift") {
    await import("./uplift-lesson.js");
  } else if (lesson === "time-varying-confounding") {
    await import("./longitudinal-lesson.js");
  } else {
    await import("./lessons.js");
  }
}

const references = [
  [
    "Confidence intervals and p-values",
    "Greenland et al. (2016), A guide to statistical misinterpretations",
    "https://link.springer.com/article/10.1007/s10654-016-0149-3",
  ],
  [
    "Randomization and outcome regression",
    "Hernán & Robins (2020), Causal Inference: What If",
    "https://miguelhernan.org/whatifbook",
  ],
  [
    "Causal diagrams and confounding",
    "Greenland, Pearl & Robins (1999)",
    "https://pubmed.ncbi.nlm.nih.gov/9888278/",
  ],
  [
    "Propensity scores",
    "Rosenbaum & Rubin (1983)",
    "https://academic.oup.com/biomet/article-abstract/70/1/41/240879",
  ],
  [
    "IPW and clipping",
    "Cole & Hernán (2008)",
    "https://pmc.ncbi.nlm.nih.gov/articles/PMC2732954/",
  ],
  [
    "AIPW and double robustness",
    "Bang & Robins (2005)",
    "https://pubmed.ncbi.nlm.nih.gov/16401269/",
  ],
  [
    "Mediation and total effects",
    "VanderWeele (2016)",
    "https://pubmed.ncbi.nlm.nih.gov/26653405/",
  ],
  [
    "Collider bias",
    "Cole et al. (2010)",
    "https://pmc.ncbi.nlm.nih.gov/articles/PMC2846442/",
  ],
  [
    "Positivity, overlap, and trimming",
    "Petersen et al. (2012)",
    "https://pmc.ncbi.nlm.nih.gov/articles/PMC4107929/",
  ],
  [
    "TMLE",
    "van der Laan & Rubin (2006)",
    "https://doi.org/10.2202/1557-4679.1043",
  ],
  [
    "Instrumental variables",
    "Hernán & Robins (2006)",
    "https://pubmed.ncbi.nlm.nih.gov/16755261/",
  ],
];

const footer = document.createElement("footer");
footer.className = "site-footer";
footer.innerHTML = `
  <div class="site-footer-links">
    <span class="site-author">Created by Kiril Klein, PhD</span>
    <a id="github-source" href="https://github.com/kirilklein/causal-sandbox">GitHub source</a>
    <a href="${import.meta.env.BASE_URL}methodology/">Methodology notes</a>
    <span id="site-visits" hidden></span>
  </div>
  <details class="site-references">
    <summary>References</summary>
    <ul>${references
      .map(
        ([concept, citation, url]) =>
          `<li><span>${concept}</span><a href="${url}">${citation}</a></li>`,
      )
      .join("")}</ul>
  </details>`;
const courseBookmark = readPilot();
if (
  courseBookmark.current &&
  !["introduction", "learn"].includes(lesson) &&
  (lesson || params.has("sandbox") || page)
) {
  const resumeHref = pilotDestination(courseBookmark);
  const destination = new URLSearchParams(resumeHref.slice(1));
  const isCurrent =
    destination.get("lesson") === lesson &&
    destination.get("course") === params.get("course");
  if (!isCurrent) {
    const returnLink = document.createElement("a");
    returnLink.href = import.meta.env.BASE_URL + resumeHref;
    returnLink.textContent = "Return to my course";
    const links =
      document.querySelector(".trajectory-footnote") ||
      footer.querySelector(".site-footer-links");
    links.prepend(returnLink);
  }
}
document.body.append(footer);
setupFeedback(footer);
document
  .querySelector("#github-source")
  .addEventListener("click", async (event) => {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      void capture("github_clicked");
      return;
    }
    const href = event.currentTarget.href;
    event.preventDefault();
    await Promise.race([
      capture("github_clicked", {}, { transport: "sendBeacon" }),
      new Promise((resolve) => setTimeout(resolve, 250)),
    ]);
    location.assign(href);
  });

async function showSiteVisits() {
  const tracking = document.querySelector("script[data-goatcounter]");
  const url = new URL("/counter/TOTAL.json", tracking.dataset.goatcounter);
  let response;
  try {
    response = await fetch(url);
  } catch (error) {
    if (!(error instanceof TypeError)) throw error;
    console.warn("Site visits unavailable:", error);
    return;
  }
  if (!response.ok) {
    console.warn("Site visits unavailable:", response.status);
    return;
  }
  const { count } = await response.json();
  if (typeof count !== "string") {
    throw new TypeError("GoatCounter returned an invalid visit count");
  }
  const visits = document.querySelector("#site-visits");
  visits.textContent = `Site visits: ${count}`;
  visits.hidden = false;
}

void showSiteVisits();
