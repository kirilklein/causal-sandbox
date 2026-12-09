import { trainingResult, trueTrainingEffect } from "./foundations-analysis.js";

function graph(id, nodes, edges, unmeasured = []) {
  return {
    id,
    unmeasured,
    facts: nodes.map(([name, label]) => [name, label]),
    graph: {
      nodes: nodes.map(([name, , x, y]) => [name, x, y]),
      edges,
      description: edges.map(([from, to]) => from + " causes " + to).join(". "),
    },
  };
}
const clinical = [
  ["A", "Treatment", 65, 165],
  ["Y", "Later health", 435, 165],
  ["C", "Baseline severity", 250, 40],
];
const common = [
  ["C", "A"],
  ["C", "Y"],
  ["A", "Y"],
];
const mediator = graph(
  "course-mediator",
  [...clinical, ["M", "Early recovery", 250, 250]],
  [...common, ["A", "M"], ["M", "Y"]],
);
const collider = graph(
  "course-collider",
  [
    ["A", "Treatment", 55, 230],
    ["Y", "Health", 445, 230],
    ["U", "Referral tendency", 125, 75],
    ["V", "Underlying prognosis", 375, 75],
    ["K", "Registry entry", 250, 153],
  ],
  [
    ["U", "A"],
    ["U", "K"],
    ["V", "K"],
    ["V", "Y"],
    ["A", "Y"],
  ],
  ["U", "V"],
);
const employment = graph(
  "course-training",
  [
    ["A", "Training offer", 65, 165],
    ["C", "Prior work experience", 250, 40],
    ["Y", "Employed six months later", 435, 165],
    ["M", "Training attendance", 250, 250],
  ],
  [...common, ["A", "M"], ["M", "Y"]],
);

export const activities = {
  adjustment: [
    {
      id: "common",
      title: "Confounding by baseline severity",
      explanation: {
        summary: "Why can severity distort the estimate?",
        text: "Severity affects both the treatment decision and later health. Comparing all treated patients with all untreated patients mixes the treatment effect with differences in how sick the groups were to begin with. Comparing within severity groups and averaging over the same severity mix recovers the effect here.",
      },
      text: "An arrow points from a proposed cause to its consequence. Severity is a common cause: it influences the treatment decision and later health. Without treatment causing anything, that fork can still associate treatment with health. Select an adjustment set for the total effect of treatment.",
      graph: graph("course-common", clinical, common),
      prompt: "Why use this comparison?",
      choices: [
        "It compares people who end up equally healthy.",
        "It closes the path connecting treatment and outcome through baseline severity.",
        "It removes random variation.",
      ],
      correct: 1,
      feedback:
        "Comparing within C closes A ← C → Y. Each severity group still needs both treatment options.",
    },
    {
      id: "sleep",
      title: "Mediation through sleep",
      explanation: {
        summary: "What makes sleep a mediator?",
        text: "Exercise changes sleep, and sleep in turn affects mood. Sleep carries part of the effect along the path from exercise to mood. The total effect includes that path.",
      },
      text: "Suppose exercise improves sleep, and better sleep improves mood.",
      prompt:
        "To estimate the total effect of exercise on mood, should we adjust for sleep?",
      choices: [
        "Yes, compare people who sleep equally well.",
        "No, let sleep change with exercise.",
      ],
      correct: 1,
      hint: "If both groups had the same sleep, what would happen to the benefit that comes through better sleep?",
      feedback:
        "Sleep is a mediator. Holding sleep fixed would leave out the benefit of exercise that comes through better sleep.",
    },
    {
      id: "mediator",
      title: "Overadjustment for a mediator",
      explanation: {
        summary: "Why does adjusting for recovery lower the estimate?",
        text: "Early recovery happens after treatment and carries some of its benefit to later health. After accounting for severity, holding recovery fixed removes that part of the benefit. The estimate falls from +12 to +6. This is overadjustment when the question asks for the total effect.",
      },
      text: "Back in the patient study, severity affects who receives treatment and how healthy they are later. Treatment can also improve early recovery. Select what to adjust for to estimate the total effect of treatment.",
      graph: mediator,
      graphHint:
        "On the graph, select only C (baseline severity). Leave early recovery unselected.",
      prompt: "Why leave early recovery out of the adjustment set?",
      choices: [
        "Treatment can improve health through early recovery.",
        "Anything measured after treatment is a common cause.",
        "Recovery is irrelevant to health.",
      ],
      correct: 0,
      feedback:
        "Holding M fixed blocks some of the benefit you set out to measure.",
    },
    {
      id: "collider",
      title: "Collider bias from registry selection",
      explanation: {
        summary: "Why does selecting registry patients create bias?",
        text: "Registry entry (K) is a collider: two arrows meet there, one from referral tendency and one from prognosis. In this simulation, either factor qualifies a patient for entry. A registered patient with low referral tendency must therefore have favorable prognosis. Selecting those 75 patients links referral tendency to prognosis, so the treatment groups differ in expected health even before counting the treatment benefit.",
      },
      text: "In this variant, referral tendency influences treatment. Referral tendency and prognosis both influence registry entry. Two arrows meet at this shared consequence, called a collider. All patients are available. Decide whether to condition on registry entry.",
      graph: collider,
      prompt: "What would restricting to registry patients do?",
      choices: [
        "It would randomize treatment among registered patients.",
        "It would remove the effect through recovery.",
        "It could associate referral tendency with prognosis within the selected group.",
      ],
      correct: 2,
      feedback:
        "K is a shared consequence. Selecting K opens A ← U → K ← V → Y. In this graph the unrestricted groups need no adjustment.",
    },
  ],
  estimation: [
    {
      id: "within",
      title: "Compare patients within severity",
      text: "Return to the original 100 patients. Before pooling anyone, predict whether the treated group scores lower at the same baseline severity. Inspect at least two groups.",
      experiment: "within",
      prompt: "Which comparison is repeated across the ten groups?",
      choices: [
        "Treated and untreated patients with the same starting severity.",
        "The same person observed twice under different treatments.",
        "Severe treated patients and mild untreated patients.",
      ],
      correct: 0,
      feedback:
        "Comparing separate patients within severity addresses the measured common cause. Each contributes one observed outcome.",
    },
    {
      id: "standardize",
      title: "Rebuild the target population",
      text: "Each severity group contributes ten patients to the target population. Choose a severity mix for each arm and compare the resulting means.",
      experiment: "standardize",
      prompt:
        "Which mix answers the question about treating all 100 versus treating none?",
      choices: [
        "Use each arm’s observed mix.",
        "Use the same full-population severity distribution for both arms.",
      ],
      correct: 1,
      feedback:
        "Standardization gives every severity group one tenth of each average. An outcome model can supply the two group predictions when direct group means are impractical.",
    },
    {
      id: "calculate",
      title: "Standardize for a different clinic",
      text: "A clinic expects three quarters of its patients to have severity 0 and one quarter to have severity 9. In the observed study, untreated means at those severities were 78 and 30 points. Keep the two observed group means fixed; change only the target population.",
      prompt:
        "What is the clinic’s standardized mean day-12 health under no treatment?",
      number: 66,
      unit: "health points",
      hint: "Multiply 78 and 30 by their respective population shares and add the two contributions.",
      feedback:
        "0.75 × 78 + 0.25 × 30 = 66 points. The treated mean would be 78. Here the target changes the two means equally because the benefit is constant across severity.",
    },
    {
      id: "outcome-model",
      title: "Predict under both treatment choices",
      text: "Return to the 100 patients. Instead of observed group means, a fitted outcome model uses severity and treatment to predict each patient’s day-12 health. Change which treatment you assign in the prediction. Everyone keeps their own baseline severity.",
      experiment: "predict",
      prompt: "Why average both sets of predictions over the same people?",
      choices: [
        "To identify each person’s missing outcome with certainty.",
        "To compare the same severity mix under two treatment policies.",
        "To choose the model with the highest treated mean.",
      ],
      correct: 1,
      feedback:
        "Each person contributes a prediction to both population averages. The averages estimate the contrast if the model is adequate and the adjustment assumptions hold.",
    },
    {
      id: "weight",
      title: "Give rare assignments more representation",
      text: "Inverse probability weighting (IPW) gives a patient a weight of one divided by the probability of receiving their actual treatment. These assignment shares are known in this teaching cohort. Reweight the observed patients and inspect the resulting group mix.",
      experiment: "weight",
      prompt:
        "One of ten patients at severity 9 is untreated. What weight does that patient receive?",
      number: 10,
      unit: "units of weight",
      feedback:
        "An untreated probability of 1/10 gives weight 10. The one observed untreated outcome represents ten patients at this severity in the weighted untreated arm.",
    },
    {
      id: "interpret",
      title: "Interpret the estimate",
      text: "The crude difference compares the arms as observed. Standardization, outcome regression and weighting each adjust for measured severity in the same 100 patients.",
      experiment: "estimates",
      prompt: "Which conclusion is defensible?",
      choices: [
        "Every real patient would gain exactly 12 points.",
        "Agreement proves all common causes were measured.",
        "Under the study assumptions, treating everyone raises mean day-12 health by an estimated 12 points versus treating nobody.",
      ],
      correct: 2,
      feedback:
        "The target is a population average. All three adjusted estimates need a well-defined treatment, comparable patients within severity and both treatment choices at every severity. Regression also needs a model that represents the outcome relationship.",
    },
  ],
  trust: [
    {
      id: "support",
      title: "Positivity and overlap",
      experiment: "support",
      explanation: {
        summary: "Why does the estimate disappear?",
        text: "The propensity score is the chance of treatment at a given severity. The plot shows the known assignment probabilities for ten equally sized severity groups. Each curve smooths one group’s ten discrete score locations to show its distribution. Smoothing can make the curves touch where no patients share an exact score. The overlap percentage sums the smaller of the two shares at each score: 100% means identical distributions. The adjusted estimate averages the ten within-severity gaps. Positivity requires both options to be possible at each severity. With one untreated patient, the comparison rests on that one outcome. In the last setting the rule treats everyone at severity 9. Predicting how those patients would do without treatment then requires extrapolating from other severities. The simulator still knows both potential outcomes.",
      },
    },
    {
      id: "hidden",
      title: "Test a missing common cause",
      text: "Start a different version of the study with both treatment options at each severity. The analyst initially sees only severity.",
      experiment: "hidden",
      prompt: "What can balance on recorded severity establish?",
      choices: [
        "That severity is balanced. A hidden cause may still distort the comparison.",
        "That treatment is randomized.",
        "That a more flexible severity model will fix the bias.",
      ],
      correct: 0,
      feedback:
        "Here the simulator can reveal frailty. An analyst would need design knowledge, additional measurements or a sensitivity analysis to address the concern.",
    },
    {
      id: "curve",
      title: "Check the outcome model",
      text: "Reset to a study with measured severity as the only common cause. Both arms occur at each severity. High and low severities receive treatment more often, and untreated health bends with severity. Compare two fits on the same observations.",
      experiment: "curve",
      prompt:
        "What does the comparison of observed and fitted values diagnose?",
      choices: [
        "Whether an unmeasured confounder exists.",
        "Whether missing treatment groups are comparable.",
        "Whether the fitted relationship can reproduce the observed pattern.",
      ],
      correct: 2,
      feedback:
        "A curve fits this constructed relationship. Checking fit can reveal a misspecified outcome model. Even excellent fit cannot verify the causal graph.",
    },
    {
      id: "triage",
      title: "Choose the next investigation",
      text: "A new analyst has excellent fitted predictions in both arms, adequate measured overlap, and a concern that clinicians use unrecorded symptoms to assign treatment.",
      prompt: "What would you investigate first?",
      choices: [
        "More polynomial terms in the fitted model.",
        "Whether symptom information can be recovered and how strong its confounding could be.",
        "Dropping patients with common treatment probabilities.",
      ],
      correct: 1,
      feedback:
        "The concern is about comparability after adjustment. Neither overlap diagnostics nor model fit can rule out an unrecorded common cause.",
    },
  ],
  capstone: [
    {
      id: "target",
      title: "Define the job-training question",
      text: "A city offered training to some of 200 eligible applicants. It recorded prior experience, whether an offer was made, attendance and employment six months later. The city wants to decide whether to offer training to everyone eligible.",
      prompt: "Which effect answers the city’s question?",
      choices: [
        "Employment among attendees compared with nonattendees.",
        "Six-month employment if all eligible applicants received an offer versus if none received an offer.",
        "Employment before and after training among those offered a place.",
      ],
      correct: 1,
      feedback:
        "This effect specifies the eligible population, the offer, its alternative, the binary outcome and six-month horizon.",
    },
    {
      id: "design",
      title: "Defend your adjustment set",
      text: "Use the proposed study graph. Select variables for the total effect of offering training.",
      graph: employment,
      answerSet: "set:C",
      prompt: "Why is your set sufficient under the proposed graph?",
      choices: [
        "It balances the two groups on how much training they actually took.",
        "It keeps only applicants who completed the programme.",
        "It blocks the common cause of offer and employment while retaining the attendance pathway.",
      ],
      correct: 2,
      feedback:
        "Prior experience affects both selection and employment. Attendance lies on a pathway from offer to employment.",
    },
    {
      id: "support",
      title: "Check who received each choice",
      text: "Before calculating, look at how many applicants in each experience group did and did not receive an offer.",
      experiment: "employment",
      prompt: "What do these counts permit?",
      choices: [
        "Both offer choices occur in each experience group, so the comparison for all eligible applicants needs no extrapolation.",
        "Only 20 experienced applicants had no offer, so the target must narrow to less experienced applicants.",
        "Each offer group needs at least 100 applicants before any comparison is valid.",
      ],
      correct: 0,
      feedback:
        "Every group mean in the comparison is observed. Had one group lacked an option, the all-applicant effect would need extrapolation or a narrower target. Small cells widen uncertainty but leave no gap.",
    },
    {
      id: "estimate",
      title: "Calculate a population effect",
      text: "These are original synthetic records summarized by prior work experience. Use all 200 eligible applicants as the target. Calculate each group’s employment-rate difference, then average the differences with the population shares.",
      experiment: "employment",
      prompt:
        "By how many percentage points does an offer change estimated six-month employment?",
      number: trainingResult().points,
      unit: "percentage points",
      truth: trueTrainingEffect,
      truthNote:
        "Known only because this is a simulation: every applicant has an outcome under both choices. They agree because prior experience is the only common cause of offer and employment here. A real study cannot check this.",
      feedback:
        "Within-group differences are 20 and 10 percentage points. The eligible mix is 60% and 40%, giving 16 percentage points.",
    },
    {
      id: "report",
      title: "Qualify the study conclusion",
      text: "The city’s report states who the result applies to, the comparison, the estimate in percentage points and one condition that matters for interpretation.",
      prompt: "Which limitation belongs in the report?",
      choices: [
        "Unrecorded motivation could influence both who gets an offer and who finds employment.",
        "The two groups must have exactly the same sample size.",
        "A large enough sample would eliminate all bias.",
      ],
      correct: 0,
      feedback:
        "Among eligible applicants, offering training to everyone is estimated to increase six-month employment by 16 percentage points compared with offering it to nobody, assuming the adjustment accounts for common causes. The estimate does not identify the effect of attending.",
    },
  ],
};
