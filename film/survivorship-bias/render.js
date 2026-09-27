import {
  WIDTH,
  HEIGHT,
  DURATION,
  COHORT,
  DOTS,
  SCENES,
  CAPTIONS,
  satisfaction,
  sceneAt,
} from "./story.js";

const C = {
  bg: "#101c22",
  panel: "#192a32",
  ink: "#f6f3e9",
  muted: "#b5c5c9",
  happy: "#77d6ae",
  accent: "#f2d48b",
  line: "#38515c",
  unknown: "#81939c",
};
const ease = (x) => {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a + (b - a) * t;

function text(
  ctx,
  value,
  x,
  y,
  size = 36,
  color = C.ink,
  weight = 500,
  align = "left",
) {
  ctx.font = `${weight} ${size}px Arial, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(value, x, y);
}
function box(ctx, x, y, w, h, fill = C.panel, radius = 24) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
}
function heading(ctx, lines) {
  lines.forEach((line, i) => text(ctx, line, 72, 250 + i * 82, 72, C.ink, 700));
}
function dot(ctx, x, y, r, color, hollow = false, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (hollow) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([3, 4]);
    ctx.stroke();
  } else {
    ctx.fillStyle = color;
    ctx.fill();
  }
  ctx.restore();
}
function cohort(
  ctx,
  { exit = 0, reveal = false, zoom = 0, unknown = false } = {},
) {
  for (const d of DOTS) {
    const x = 144 + (d.id % 10) * 88;
    const y = 452 + Math.floor(d.id / 10) * 50;
    if (!d.retained) {
      dot(
        ctx,
        x + exit * 22,
        y,
        12,
        C.unknown,
        unknown,
        unknown ? 1 : 1 - exit,
      );
    } else {
      const i = d.id - 90;
      const xx = mix(x, 220 + (i % 5) * 160, zoom);
      const yy = mix(y, 540 + Math.floor(i / 5) * 145, zoom);
      dot(
        ctx,
        xx,
        yy,
        mix(12, 49, zoom),
        reveal && d.happy ? C.happy : C.muted,
      );
      if (zoom > 0.95 && reveal)
        text(ctx, d.happy ? "✓" : "−", xx, yy + 17, 46, C.bg, 700, "center");
    }
  }
}
function legend(ctx, y, left = "Still here", right = "No longer here") {
  dot(ctx, 115, y - 10, 12, C.muted);
  text(ctx, left, 142, y, 28, C.muted);
  dot(ctx, 582, y - 10, 12, C.unknown, true);
  text(ctx, right, 610, y, 28, C.muted);
}

export function render(canvas, seconds) {
  const s = Math.max(0, Math.min(DURATION - 0.001, seconds));
  const index = sceneAt(s),
    scene = SCENES[index],
    t = s - scene.start;
  const ctx = canvas.getContext("2d");
  ctx.save();
  ctx.scale(canvas.width / WIDTH, canvas.height / HEIGHT);
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  text(ctx, "CAUSAL SANDBOX", 72, 82, 26, C.muted, 700);
  text(
    ctx,
    `${String(index + 1).padStart(2, "0")} / 07`,
    1008,
    82,
    25,
    C.muted,
    500,
    "right",
  );
  box(ctx, 72, 119, 936, 2, C.line, 0);
  text(ctx, scene.label, 72, 166, 25, C.accent, 700);
  if (index === 0) {
    heading(ctx, ["Your customers", "love your product."]);
    box(ctx, 72, 411, 936, 531);
    text(ctx, `${satisfaction * 100}%`, 540, 684, 212, C.happy, 700, "center");
    text(ctx, "CUSTOMER SATISFACTION", 540, 777, 32, C.muted, 700, "center");
    text(ctx, "A fictional dashboard", 540, 867, 29, C.muted, 500, "center");
    ctx.save();
    ctx.globalAlpha = ease((t - 1.8) / 0.5);
    text(ctx, "But who did you ask?", 540, 1030, 53, C.accent, 700, "center");
    ctx.restore();
  } else if (index === 1) {
    heading(ctx, ["Start with", "1,000 customers."]);
    cohort(ctx);
    text(ctx, "100 dots × 10 customers", 540, 995, 35, C.muted, 500, "center");
    text(
      ctx,
      "One starting cohort. Followed over time.",
      540,
      1053,
      30,
      C.muted,
      500,
      "center",
    );
  } else if (index === 2) {
    heading(ctx, ["900 leave.", "100 remain."]);
    cohort(ctx, { exit: ease((t - 0.4) / 2.8) });
    text(ctx, "SAME STARTING COHORT", 540, 402, 26, C.muted, 700, "center");
    text(
      ctx,
      "Only the last row is still here.",
      540,
      1000,
      36,
      C.accent,
      600,
      "center",
    );
    text(ctx, "1 dot = 10 customers", 540, 1054, 29, C.muted, 500, "center");
  } else if (index === 3) {
    heading(ctx, ["Ask the customers", "who stayed."]);
    cohort(ctx, { exit: 1, zoom: ease(t / 1.3), reveal: t > 1.5 });
    if (t > 1.5) {
      text(ctx, "90 happy", 150, 838, 40, C.happy, 700);
      text(ctx, "10 not happy", 610, 838, 40, C.muted, 600);
    }
    box(ctx, 72, 908, 936, 145);
    text(ctx, "90 / 100 = 90%", 540, 980, 60, C.happy, 700, "center");
    text(
      ctx,
      "All 100 remaining customers answered",
      540,
      1029,
      28,
      C.muted,
      500,
      "center",
    );
  } else if (index === 4) {
    heading(ctx, ["And the 900", "who left?"]);
    const p = ease(t / 1.3);
    ctx.save();
    ctx.globalAlpha = p;
    cohort(ctx, { unknown: true, reveal: true });
    ctx.restore();
    if (p < 1) {
      ctx.save();
      ctx.globalAlpha = 1 - p;
      cohort(ctx, { exit: 1, zoom: 1 - p, reveal: true });
      ctx.restore();
    }
    text(
      ctx,
      "900 experiences missing from the survey",
      540,
      1001,
      36,
      C.accent,
      600,
      "center",
    );
    legend(ctx, 1060, "Surveyed", "Not asked");
  } else if (index === 5) {
    heading(ctx, ["Survivorship bias.", "A selected view."]);
    box(ctx, 72, 410, 936, 233);
    text(ctx, "What we measured", 112, 473, 30, C.muted, 600);
    text(ctx, "People who stayed", 112, 555, 57, C.happy, 700);
    text(ctx, "90% happy", 112, 608, 32, C.muted);
    box(ctx, 72, 675, 936, 233);
    text(ctx, "What we want to understand", 112, 737, 30, C.muted, 600);
    text(ctx, "Everyone who joined", 112, 819, 57, C.ink, 700);
    text(ctx, "The survey cannot answer this", 112, 872, 32, C.muted);
    text(
      ctx,
      "Left ≠ unhappy. Their experience is unknown.",
      540,
      1028,
      34,
      C.accent,
      600,
      "center",
    );
  } else {
    heading(ctx, ["Who disappeared", "before we measured?"]);
    text(ctx, "Ask the people", 72, 537, 88, C.accent, 700);
    text(ctx, "who left.", 72, 642, 88, C.accent, 700);
    box(ctx, 72, 814, 936, 227);
    text(ctx, "Explore cause and effect.", 112, 884, 42, C.ink, 700);
    text(ctx, "Causal Sandbox", 112, 945, 35, C.happy, 600);
    text(ctx, "kirilklein.github.io/causal-sandbox", 112, 999, 29, C.muted);
  }
  box(ctx, 60, 1111, 960, 151, "#091216", 18);
  const caption = CAPTIONS.find(([start, end]) => s >= start && s < end);
  caption
    .slice(2)
    .forEach((line, i, lines) =>
      text(
        ctx,
        line,
        540,
        (lines.length === 1 ? 1200 : 1174) + i * 50,
        36,
        C.ink,
        500,
        "center",
      ),
    );
  text(ctx, "FICTIONAL EXAMPLE", 72, 1303, 21, C.muted, 500);
  for (let i = 0; i < SCENES.length; i++)
    box(ctx, 630 + i * 55, 1286, 43, 7, i <= index ? C.accent : C.line, 3);
  ctx.restore();
}
