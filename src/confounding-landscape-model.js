// A constructed population, not a random sample or a clinical risk model.
export function landscapePopulation(selection = 1, prognosis = 1) {
  return Array.from({ length: 50 }, (_, id) => {
    const severity = Math.floor(id / 10);
    const rank = id % 10;
    const treatedCount = Math.round(5 + 2 * selection * (severity - 2));
    const y0 = 2 + 2 * prognosis * severity;
    return {
      id,
      severity,
      rank,
      a: Number(rank < treatedCount),
      y0,
      y1: y0 - 2,
    };
  });
}

export function landscapeSummary(data) {
  const mean = (values) =>
    values.reduce((sum, v) => sum + v, 0) / values.length;
  const observed = (people, a) => {
    const group = people.filter((p) => p.a === a);
    return {
      n: group.length,
      mean: mean(group.map((p) => (p.a ? p.y1 : p.y0))),
    };
  };
  const slices = Array.from({ length: 5 }, (_, severity) => {
    const people = data.filter((p) => p.severity === severity);
    return { severity, arms: [observed(people, 0), observed(people, 1)] };
  });
  const arms = [observed(data, 0), observed(data, 1)];
  const standardized = [0, 1].map((a) =>
    mean(slices.map((s) => s.arms[a].mean)),
  );
  return {
    slices,
    arms,
    standardized,
    pooledDifference: arms[1].mean - arms[0].mean,
    standardizedDifference: standardized[1] - standardized[0],
    effect: mean(data.map((p) => p.y1 - p.y0)),
  };
}
