export function graphMarkup(
  question,
  { interactive = false, highlight = [], showLabels = false } = {},
) {
  if (!question.graph) return "";
  const { nodes, edges, description } = question.graph;
  return `<figure class="quiz-figure"><svg viewBox="0 0 500 290" role="${interactive ? "group" : "img"}" aria-label="${description}" focusable="false"><defs><marker id="quiz-arrow-${question.id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M1 1 9 5 1 9"/></marker></defs>
    ${edges
      .map(([from, to, bend]) => {
        const [, x1, y1] = nodes.find(([id]) => id === from);
        const [, x2, y2] = nodes.find(([id]) => id === to);
        const dx = x2 - x1,
          dy = y2 - y1,
          length = Math.hypot(dx, dy);
        const marked = highlight.some(
          (id, i) =>
            i &&
            ((highlight[i - 1] === from && id === to) ||
              (highlight[i - 1] === to && id === from)),
        );
        return `<path class="${marked ? "adjustment-path" : ""}" data-path="${from}:${to}" d="M${x1 + (dx * 28) / length} ${y1 + (dy * 28) / length} ${bend ? `Q${(x1 + x2) / 2} ${(y1 + y2) / 2 + bend}` : "L"} ${x2 - (dx * 32) / length} ${y2 - (dy * 32) / length}" marker-end="url(#quiz-arrow-${question.id})"/>`;
      })
      .join("")}
    ${nodes
      .map(([id, x, y]) => {
        const hidden = question.unmeasured?.includes(id);
        const selectable = interactive && !hidden && !["A", "Y"].includes(id);
        const label = question.facts?.find(([node]) => node === id)?.[1] || id;
        const words = label.split(" ");
        const lines =
          label.length >= 13 && words.length === 2 ? words : [label];
        const above = hidden || (id === "M" && y > 210);
        const captionY = above ? y - 40 - 16 * (lines.length - 1) : y + 40;
        const caption = lines
          .map(
            (line, i) => `<tspan x="${x}" dy="${i ? 16 : 0}">${line}</tspan>`,
          )
          .join("");
        return `<g ${selectable ? `role="button" tabindex="0" aria-label="Adjust for ${id}: ${label}" aria-pressed="false" data-adjust-node="${id}"` : ""}>${selectable ? `<rect class="adjustment-hit" x="${x - 45}" y="${y - 45}" width="90" height="90" fill="transparent"/>` : ""}<circle cx="${x}" cy="${y}" r="27" ${hidden ? 'stroke="var(--text-secondary)" stroke-width="2" stroke-dasharray="5 4"' : ""} fill="var(--node-${id}, var(--node-C))"/><text x="${x}" y="${y}">${id}</text>${showLabels ? `<text class="node-caption" x="${x}" y="${captionY}">${caption}</text>` : ""}</g>`;
      })
      .join("")}</svg></figure>`;
}
