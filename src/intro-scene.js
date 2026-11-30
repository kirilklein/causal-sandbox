import { defaults, makeNoise, outcome } from "./simulation.js";

export const DURATION = 20;
export const clamp = (value) => Math.max(0, Math.min(1, value));
export const mix = (a, b, t) => a + (b - a) * t;
export function ease(value, start, end) {
  const t = clamp((value - start) / (end - start));
  return t * t * (3 - 2 * t);
}

export function makeCohort() {
  // Curated left/right staging, not an estimated or randomized comparison.
  return makeNoise(8, 4217)
    .map((e, id) => ({
      id,
      A: +(id >= 4),
      fork: [0.27, 0.39, 0.51, 0.33, 0.45, 0.3, 0.48, 0.36][id],
      y0: outcome(defaults, e, 0),
      y1: outcome(defaults, e, 1),
      bend: (e.jitter - 0.5) * 0.9,
      phase: id * 2.4 + e.jitter * 0.6,
      sway: 0.7 + Math.abs(e.eM) * 0.25,
    }))
    .sort((a, b) => a.A - b.A || b.y0 - a.y0)
    .map((person, slot) => ({
      ...person,
      lane: [-4.5, -3.4, -2.3, -1.2, 1.2, 2.3, 3.4, 4.5][slot],
      finalLane: (slot - 3.5) * 1.2,
      patient: slot + 1,
    }));
}

// Treatment timing and intermediate motion are illustrative. Paired endpoints
// retain the same background draw and the structural model's constant +2 effect.
export function healthAt(person, time, arm) {
  return (
    person.y0 * (0.35 + 0.65 * time) +
    person.bend * Math.sin(Math.PI * time) +
    Math.sin(Math.PI * time) *
      person.sway *
      (Math.sin(2 * Math.PI * time + person.phase) +
        0.35 * Math.sin(5 * Math.PI * time - person.phase)) +
    arm * (person.y1 - person.y0) * ease(time, person.fork, person.fork + 0.28)
  );
}

export function laneAt(person, time) {
  return (
    person.lane +
    0.22 *
      Math.sin(Math.PI * time) *
      Math.sin(3 * Math.PI * time + person.phase)
  );
}

export function sceneAt(seconds) {
  const elapsed = Math.max(0, seconds - 1);
  // Ease into a steady drift, then gently decelerate at the terminal plane.
  const traveled = elapsed < 2 ? (elapsed * elapsed) / 4 : elapsed - 1;
  const time =
    traveled < 13 ? traveled / 14 : 1 - (15 - Math.min(15, traveled)) ** 2 / 56;
  return {
    time: clamp(time),
    tilt: ease(seconds, 0.7, 4.5),
    settle: ease(seconds, 14, 18.5),
    front: ease(seconds, 15.5, 19),
    effects: ease(seconds, 18.3, 19.5),
    legend: ease(seconds, 5.4, 6.4),
    signature: ease(seconds, 18.8, 20),
  };
}

export function project(lane, health, time, scene) {
  const angle =
    (scene.compact
      ? mix(0.26, 0.34, scene.settle)
      : mix(0.4, 0.55, scene.settle)) *
    scene.tilt *
    (1 - scene.front);
  const x = lane * (scene.compact ? 65 : 108);
  const z = (time - 0.5) * 610 * scene.tilt;
  return [
    (scene.compact ? 450 : 720) + x * Math.cos(angle) + z * Math.sin(angle),
    (scene.compact ? 650 : mix(485, 510, scene.front)) -
      health *
        (scene.compact ? mix(52, 64, scene.front) : mix(39, 48, scene.front)) -
      z * (scene.compact ? 0.82 : 0.58) * (1 - scene.front),
  ];
}

export function positionAt(person, time, arm, scene) {
  const lane =
    laneAt(person, time) + (person.finalLane - person.lane) * scene.front;
  return project(lane, healthAt(person, time, arm), time, scene);
}

const coordinates = (p) => p.map((n) => n.toFixed(2)).join(",");
export function sceneSvg(cohort, seconds, compact = false) {
  const s = { ...sceneAt(seconds), compact };
  const point = (lane, y, t) => project(lane, y, t, s);
  const color = (arm) => `var(--pitch-arm-${arm})`;
  const line = (a, b, attrs = "") =>
    `<path d="M${coordinates(a)}L${coordinates(b)}" ${attrs}/>`;
  const text = (p, value, attrs = "") =>
    `<text x="${p[0]}" y="${p[1]}" ${attrs}>${value}</text>`;
  const polygon = (left, right) =>
    [
      point(left, -3.8, 0),
      point(right, -3.8, 0),
      point(right, -3.8, 1),
      point(left, -3.8, 1),
    ]
      .map(coordinates)
      .join(" ");
  let svg = `<g class="pitch-fields" opacity="${s.tilt * 0.7 * (1 - s.front)}">
    <polygon points="${polygon(-5.2, -0.55)}" fill="url(#pitch-field-left)"/>
    <polygon points="${polygon(0.55, 5.2)}" fill="url(#pitch-field-right)"/>
    <g class="pitch-grid">`;
  for (const [left, right] of [
    [-5.2, -0.55],
    [0.55, 5.2],
  ]) {
    for (const t of [0, 0.25, 0.5, 0.75, 1])
      svg += line(point(left, -3.8, t), point(right, -3.8, t));
    for (let lane = left; lane <= right; lane += 1.16)
      svg += line(point(lane, -3.8, 0), point(lane, -3.8, 1));
  }
  svg += `</g></g>`;

  const axisY = compact ? 1000 : 720;
  const axisLeft = compact ? 112 : 160;
  const axisRight = compact ? 790 : 1280;
  svg += `<g class="pitch-outcome-axes" opacity="${s.effects}">`;
  for (const y of [-2, 0, 2, 4, 6]) {
    const height = point(0, y, 1)[1];
    svg += line(
      [axisLeft, height],
      [axisRight, height],
      'class="pitch-outcome-grid"',
    );
    svg += text([axisLeft - 16, height + 5], y, 'text-anchor="end"');
  }
  svg += line([axisLeft, compact ? 235 : 180], [axisLeft, axisY]);
  svg += line([axisLeft, axisY], [axisRight, axisY]);
  svg += text([axisLeft, compact ? 205 : 150], "Outcome Y");
  svg += text(
    [compact ? 450 : 720, compact ? 155 : 150],
    "Y(1) − Y(0)",
    'text-anchor="middle"',
  );
  svg += text(
    [compact ? 450 : 720, axisY + (compact ? 93 : 70)],
    "Patient",
    'text-anchor="middle"',
  );
  for (const person of cohort) {
    const p0 = positionAt(person, 1, 0, s);
    const p1 = positionAt(person, 1, 1, s);
    svg += text([p0[0], axisY + 30], person.patient, 'text-anchor="middle"');
    svg += `<g data-effect="${person.id}" class="pitch-pair-effect">${line(p0, p1)}${line([p0[0] - 6, p0[1]], [p0[0] + 6, p0[1]])}${line([p1[0] - 6, p1[1]], [p1[0] + 6, p1[1]])}${text([p0[0] + (compact ? 17 : 20), (p0[1] + p1[1]) / 2 + 5], `+${(person.y1 - person.y0).toFixed(0)}`)}</g>`;
  }
  svg += `</g>`;

  const path = (p, arm, from, to) => {
    const points = Array.from({ length: 65 }, (_, i) => {
      const t = mix(from, to, i / 64);
      return coordinates(positionAt(p, t, arm, s));
    });
    return `M${points.join("L")}`;
  };
  // Draw complete ghost paths first so every observed point remains legible.
  for (const p of cohort) {
    const branch = ease(s.time, p.fork, p.fork + 0.028);
    if (s.time <= p.fork) continue;
    svg += `<path data-ghost="${p.id}" d="${path(p, 1 - p.A, p.fork, s.time)}" class="pitch-ghost" stroke="${color(1 - p.A)}" opacity="${0.62 * branch * (1 - s.front * 0.87)}"/>`;
  }
  for (const p of cohort) {
    const branched = s.time > p.fork;
    const branch = ease(s.time, p.fork, p.fork + 0.028);
    const neutralEnd = Math.min(s.time, p.fork);
    svg += `<path d="${path(p, 0, 0, neutralEnd)}" class="pitch-history" opacity="${0.45 * (1 - s.front * 0.93)}"/>`;
    if (branched) {
      svg += `<path data-observed="${p.id}" d="${path(p, p.A, p.fork, s.time)}" class="pitch-trail" stroke="${color(p.A)}" opacity="${branch * (1 - s.front * 0.9)}"/>`;
      const age = clamp((s.time - p.fork) / 0.075);
      const forkPoint = positionAt(p, p.fork, 0, s);
      svg += `<circle cx="${forkPoint[0]}" cy="${forkPoint[1]}" r="${10 + age * 23}" fill="none" stroke="${color(p.A)}" stroke-width="1.6" opacity="${(1 - age) * 0.5}"/>`;
      svg += `<circle cx="${forkPoint[0]}" cy="${forkPoint[1]}" r="3.5" fill="var(--pitch-neutral)" opacity="${0.5 * (1 - s.front)}"/>`;
      const ghost = positionAt(p, s.time, 1 - p.A, s);
      svg += `<g data-ghost-point="${p.id}" opacity="${branch * 0.65}"><circle cx="${ghost[0]}" cy="${ghost[1]}" r="${compact ? 11 : 9}" fill="var(--page)" stroke="${color(1 - p.A)}" stroke-width="2.5"/><circle cx="${ghost[0]}" cy="${ghost[1]}" r="5" fill="${color(1 - p.A)}" opacity="0.22"/></g>`;
    }
    const position = positionAt(p, s.time, p.A, s);
    const ink = `color-mix(in srgb, ${color(p.A)} ${branch * 100}%, var(--pitch-neutral))`;
    svg += `<g data-person="${p.id}"><circle cx="${position[0]}" cy="${position[1]}" r="24" fill="${ink}" opacity="0.055"/><circle cx="${position[0]}" cy="${position[1]}" r="${compact ? 17 : 13}" fill="${ink}" opacity="0.09"/><circle cx="${position[0]}" cy="${position[1]}" r="${compact ? 14 : 10}" fill="${ink}"/><circle cx="${position[0] - 2.7}" cy="${position[1] - 3}" r="2.4" fill="var(--surface)" opacity="0.55"/></g>`;
  }

  const labelOpacity = ease(seconds, 5.3, 7.3) * (1 - s.front);
  svg += `<g class="pitch-field-labels" opacity="${labelOpacity}">${text(compact ? [235, 1120] : [380, 805], "No treatment", 'text-anchor="middle" fill="var(--pitch-arm-0)"')}${text(compact ? [665, 1120] : [1060, 805], "Treatment", 'text-anchor="middle" fill="var(--pitch-arm-1)"')}</g>`;
  svg += `<g class="pitch-time" opacity="${s.tilt * (1 - s.front) * 0.65}">${line([1327, 670], [1327, 535], 'marker-end="url(#pitch-arrow)"')}${text([1342, 610], "time", 'transform="rotate(-90 1342 610)" text-anchor="middle"')}</g>`;
  return svg;
}
