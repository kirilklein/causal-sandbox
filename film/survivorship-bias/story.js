export const WIDTH = 1080;
export const HEIGHT = 1350;
export const FPS = 30;
export const DURATION = 49;

// A fictional cohort. Every remaining customer answers; departed customers are unmeasured.
export const COHORT = { started: 1000, left: 900, surveyed: 100, happy: 90 };
export const CUSTOMERS_PER_DOT = 10;
export const satisfaction = COHORT.happy / COHORT.surveyed;
export const retention = COHORT.surveyed / COHORT.started;
export const DOTS = Array.from(
  { length: COHORT.started / CUSTOMERS_PER_DOT },
  (_, id) => ({
    id,
    retained: id >= COHORT.left / CUSTOMERS_PER_DOT,
    happy:
      id >= COHORT.left / CUSTOMERS_PER_DOT &&
      id < (COHORT.left + COHORT.happy) / CUSTOMERS_PER_DOT,
  }),
);
export const SCENES = [
  {
    start: 0,
    end: 4,
    label: "THE DASHBOARD",
    voice: "Ninety percent happy. Great. But who did you ask?",
  },
  {
    start: 4,
    end: 10,
    label: "REWIND",
    voice:
      "Imagine a thousand customers sign up. Each dot here represents ten people.",
  },
  {
    start: 10,
    end: 17,
    label: "THE EXIT",
    voice:
      "Over time, nine hundred leave. Only a hundred remain. Then you run a satisfaction survey.",
  },
  {
    start: 17,
    end: 24,
    label: "THE SURVEY",
    voice:
      "All one hundred remaining customers answer. Ninety are happy. Your dashboard reports ninety percent satisfaction.",
  },
  {
    start: 24,
    end: 32,
    label: "THE MISSING CUSTOMERS",
    voice:
      "The number is correct for those who stayed. But the nine hundred who left? They weren't asked. Their experience is missing.",
  },
  {
    start: 32,
    end: 41,
    label: "SURVIVORSHIP BIAS",
    voice:
      "This is survivorship bias: treating the people still visible as if they represent everyone. Leaving doesn't prove unhappiness. It means we need to ask.",
  },
  {
    start: 41,
    end: 49,
    label: "ASK A BETTER QUESTION",
    voice:
      "Who disappeared before we measured? Follow up with people who leave. Explore cause and effect in Causal Sandbox.",
  },
];
export const CAPTIONS = [
  [0, 2, "“90% of our customers are happy.”"],
  [2, 4, "But who did you ask?"],
  [4, 7, "Imagine 1,000 customers sign up."],
  [7, 10, "Each dot represents 10 people."],
  [10, 13.5, "Over time, 900 customers leave."],
  [13.5, 17, "100 remain. Then you run a survey."],
  [17, 20.5, "All 100 remaining customers answer."],
  [20.5, 24, "90 are happy. That’s 90%."],
  [24, 27.5, "Correct for the people who stayed."],
  [27.5, 32, "The 900 who left were never asked."],
  [32, 36, "The people still visible", "may not represent everyone."],
  [
    36,
    41,
    "Leaving does not prove unhappiness.",
    "We need to ask about their experience.",
  ],
  [41, 45, "Who disappeared before we measured?"],
  [45, 49, "Follow up with people who leave."],
];
export function sceneAt(seconds) {
  return SCENES.findIndex((scene) => seconds < scene.end);
}
