import { scenarioPreset } from "./graph-presets.js";
import { simulateGraph, analyzeGraph } from "./graph-simulation.js";
import { selectedNodes, gradeAdjustment } from "./adjustment-model.js";
import "./adjustment-estimate.css";

// Keep the patients fixed while the learner changes the variables in the model.
export function estimatePreview(
  question,
  output,
  { showDistance = false } = {},
) {
  const { graph } = scenarioPreset(question);
  const { data, truth } = simulateGraph(graph);
  return (choice) => {
    if (choice === "impossible" || choice === "unsure") {
      output.textContent =
        "Select variables or choose no adjustment to fit a comparison.";
      return [];
    }
    const selected = selectedNodes(choice);
    const ids = graph.nodes
      .filter((node) => selected.includes(node.label))
      .map((node) => node.id);
    const result = analyzeGraph(graph, data, ids);
    const estimate = result.values[ids.length ? 2 : 0];
    const assessment = gradeAdjustment(question, choice || "none");
    const scale = 4;
    const bars = [
      ["Estimate", estimate],
      ["True total effect", truth],
    ]
      .map(([label, v]) => {
        if (!Number.isFinite(v)) return `<div>${label} unavailable</div>`;
        const pos = Math.max(-1, Math.min(1, v / scale)) * 50;
        return `<div class="adjustment-estimate-row"><span>${label}</span><strong>${v.toFixed(2)}</strong><div aria-hidden="true"><i style="left:${50 + Math.min(0, pos)}%;width:${Math.abs(pos)}%"></i></div></div>`;
      })
      .join("");
    const distance =
      showDistance && Number.isFinite(estimate)
        ? `<p>Distance from truth: <strong>${Math.abs(estimate - truth).toFixed(2)}</strong> outcome units.</p>`
        : "";
    output.innerHTML = `<figure class="adjustment-estimate"><figcaption>Same simulated sample · effect on outcome</figcaption>${bars}<div class="adjustment-estimate-axis"><span>−4</span><span>0</span><span>+4</span></div></figure>${distance}<p>${assessment.message}</p>`;
    return assessment.path;
  };
}
