export interface AnalyticsAnswerInput {
  answerId: string;
  sessionId: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  itemNumber: number;
  stem: string;
  tosTopic: string | null;
  selectedOption: "A" | "B" | "C" | "D" | null;
  isFlagged: boolean;
  isCorrect: boolean | null;
  timeSpentSec: number;
}

export interface TosMasteryStat {
  key: string;
  subjectCode: string;
  subjectName: string;
  tosTopic: string;
  totalItems: number;
  correctItems: number;
  accuracyPct: number;
  avgTimeSec: number;
}

export interface PacingAnalyticsSummary {
  totalItems: number;
  totalTimeSec: number;
  avgTimeSec: number;
  slowestFive: AnalyticsAnswerInput[];
  flaggedTotal: number;
  flaggedCorrect: number;
  flaggedAccuracyPct: number | null;
  tosMastery: TosMasteryStat[];
}

export function formatDurationShort(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  if (s < 60) return `${s}s`;
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`;
}

export function buildPacingAnalytics(
  items: AnalyticsAnswerInput[]
): PacingAnalyticsSummary {
  const totalItems = items.length;
  const totalTimeSec = items.reduce((sum, item) => sum + item.timeSpentSec, 0);
  const avgTimeSec =
    totalItems > 0 ? Math.round(totalTimeSec / totalItems) : 0;

  const slowestFive = [...items]
    .sort((a, b) => b.timeSpentSec - a.timeSpentSec)
    .slice(0, 5);

  const flaggedItems = items.filter((i) => i.isFlagged);
  const flaggedTotal = flaggedItems.length;
  const flaggedCorrect = flaggedItems.filter((i) => i.isCorrect === true).length;
  const flaggedAccuracyPct =
    flaggedTotal > 0
      ? Number(((flaggedCorrect / flaggedTotal) * 100).toFixed(1))
      : null;

  const topicMap = new Map<
    string,
    {
      subjectCode: string;
      subjectName: string;
      tosTopic: string;
      totalItems: number;
      correctItems: number;
      totalTimeSec: number;
    }
  >();

  for (const item of items) {
    const topicLabel = item.tosTopic?.trim() || "General / Uncategorized";
    const key = `${item.subjectCode}::${topicLabel}`;
    const existing = topicMap.get(key) ?? {
      subjectCode: item.subjectCode,
      subjectName: item.subjectName,
      tosTopic: topicLabel,
      totalItems: 0,
      correctItems: 0,
      totalTimeSec: 0,
    };

    existing.totalItems += 1;
    if (item.isCorrect === true) existing.correctItems += 1;
    existing.totalTimeSec += item.timeSpentSec;
    topicMap.set(key, existing);
  }

  const tosMastery: TosMasteryStat[] = Array.from(topicMap.entries())
    .map(([key, stat]) => ({
      key,
      subjectCode: stat.subjectCode,
      subjectName: stat.subjectName,
      tosTopic: stat.tosTopic,
      totalItems: stat.totalItems,
      correctItems: stat.correctItems,
      accuracyPct:
        stat.totalItems > 0
          ? Number(((stat.correctItems / stat.totalItems) * 100).toFixed(1))
          : 0,
      avgTimeSec:
        stat.totalItems > 0
          ? Math.round(stat.totalTimeSec / stat.totalItems)
          : 0,
    }))
    .sort((a, b) => a.accuracyPct - b.accuracyPct || b.totalItems - a.totalItems);

  return {
    totalItems,
    totalTimeSec,
    avgTimeSec,
    slowestFive,
    flaggedTotal,
    flaggedCorrect,
    flaggedAccuracyPct,
    tosMastery,
  };
}
