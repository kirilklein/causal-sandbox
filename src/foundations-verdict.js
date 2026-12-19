import "./foundations-verdict.css";

export function verdict(correct, label = correct ? "Correct" : "Incorrect") {
  return `<strong class="${correct ? "course-correct" : "course-incorrect"}"><span aria-hidden="true">${correct ? "✓" : "✗"}</span> ${label}</strong>`;
}
