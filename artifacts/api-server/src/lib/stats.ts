export interface StatsEntry {
  length: number;
  strength: string;
  timestamp: number;
}

const history: StatsEntry[] = [];
const MAX_HISTORY = 1000;

export function recordGeneration(entry: StatsEntry): void {
  history.push(entry);
  if (history.length > MAX_HISTORY) {
    history.shift();
  }
}

export function getStats() {
  if (history.length === 0) {
    return {
      totalGenerated: 0,
      avgLength: 0,
      popularLength: 16,
      strengthDistribution: {
        weak: 0,
        fair: 0,
        good: 0,
        strong: 0,
        "very-strong": 0,
      },
    };
  }

  const totalGenerated = history.length;
  const avgLength = history.reduce((sum, e) => sum + e.length, 0) / totalGenerated;

  // Find most popular length
  const lengthCounts: Record<number, number> = {};
  for (const e of history) {
    lengthCounts[e.length] = (lengthCounts[e.length] ?? 0) + 1;
  }
  const popularLength = Number(
    Object.entries(lengthCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 16
  );

  const strengthDistribution = {
    weak: 0,
    fair: 0,
    good: 0,
    strong: 0,
    "very-strong": 0,
  } as Record<string, number>;

  for (const e of history) {
    if (e.strength in strengthDistribution) {
      strengthDistribution[e.strength]++;
    }
  }

  return {
    totalGenerated,
    avgLength: Math.round(avgLength * 10) / 10,
    popularLength,
    strengthDistribution: {
      weak: strengthDistribution["weak"],
      fair: strengthDistribution["fair"],
      good: strengthDistribution["good"],
      strong: strengthDistribution["strong"],
      "very-strong": strengthDistribution["very-strong"],
    },
  };
}
