import type { AttemptMode, AttemptVerdict } from "@/types/database";

const CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

export function generateExamCode(boardCode = "AGLE"): string {
  const prefix = boardCode.toUpperCase().replace(/[^A-Z0-9]/g, "") || "AGLE";
  const year = new Date().getFullYear();
  let suffix = "";
  for (let i = 0; i < 4; i += 1) {
    const idx = Math.floor(Math.random() * CODE_ALPHABET.length);
    suffix += CODE_ALPHABET[idx];
  }
  return `${prefix}-${year}-${suffix}`;
}

export function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function computeAllocatedSeconds(params: {
  mode: AttemptMode;
  durationMinutes: number;
  officialItemCount: number;
  actualItemCount: number;
}): number {
  const fullSeconds = Math.max(60, Math.round(params.durationMinutes * 60));
  if (params.mode === "full_simulation") {
    return fullSeconds;
  }

  const ratio =
    params.officialItemCount > 0
      ? Math.min(1, params.actualItemCount / params.officialItemCount)
      : 1;
  return Math.max(180, Math.round(fullSeconds * ratio));
}

export interface SessionScoreInput {
  scorePercentage: number;
  weightPercentage: number;
}

export interface AttemptEvaluation {
  computedGwa: number;
  lowestSubjectScore: number;
  verdict: Extract<AttemptVerdict, "PASSED" | "CONDITIONAL" | "FAILED">;
}

export function evaluateBoardAttempt(
  sessions: SessionScoreInput[],
  passingGwa: number,
  minSubjectFloor: number
): AttemptEvaluation {
  if (sessions.length === 0) {
    return {
      computedGwa: 0,
      lowestSubjectScore: 0,
      verdict: "FAILED",
    };
  }

  const totalWeight = sessions.reduce(
    (sum, s) => sum + (s.weightPercentage > 0 ? s.weightPercentage : 0),
    0
  );

  const rawWeightedSum = sessions.reduce((sum, s) => {
    const weight = totalWeight > 0 ? s.weightPercentage / totalWeight : 1 / sessions.length;
    return sum + s.scorePercentage * weight;
  }, 0);

  const computedGwa = Number(rawWeightedSum.toFixed(2));
  const lowestSubjectScore = Number(
    Math.min(...sessions.map((s) => s.scorePercentage)).toFixed(2)
  );

  let verdict: AttemptEvaluation["verdict"] = "FAILED";
  if (computedGwa >= passingGwa && lowestSubjectScore >= minSubjectFloor) {
    verdict = "PASSED";
  } else if (computedGwa >= passingGwa && lowestSubjectScore < minSubjectFloor) {
    verdict = "CONDITIONAL";
  }

  return {
    computedGwa,
    lowestSubjectScore,
    verdict,
  };
}

export function formatClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  return [hrs, mins, secs]
    .map((unit) => String(unit).padStart(2, "0"))
    .join(":");
}
