import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export interface SubjectMasteryStat {
  avgScorePct: number;
  sessionsCount: number;
  belowFloor: boolean;
  belowTarget: boolean;
}

export interface DashboardReadinessStats {
  completedAttemptCount: number;
  latestGwa: number | null;
  bestGwa: number | null;
  totalQuestionsAnswered: number;
  avgTimePerItemSec: number | null;
  subjectMastery: Record<string, SubjectMasteryStat>;
}

export async function getDashboardReadinessStats(
  userId: string | null,
  passingGwa: number,
  minSubjectFloor: number
): Promise<DashboardReadinessStats> {
  const empty: DashboardReadinessStats = {
    completedAttemptCount: 0,
    latestGwa: null,
    bestGwa: null,
    totalQuestionsAnswered: 0,
    avgTimePerItemSec: null,
    subjectMastery: {},
  };

  if (!userId || !isSupabaseConfigured()) {
    return empty;
  }

  try {
    const supabase = await createClient();

    const [{ data: completedAttempts }, { data: submittedSessions }] =
      await Promise.all([
        supabase
          .from("exam_attempts")
          .select("id, computed_gwa, completed_at")
          .eq("user_id", userId)
          .eq("status", "completed")
          .not("computed_gwa", "is", null)
          .order("completed_at", { ascending: false }),
        supabase
          .from("subject_sessions")
          .select("id, subject_id, score_percentage")
          .eq("user_id", userId)
          .in("status", ["submitted", "timed_out"]),
      ]);

    const gwaValues = (completedAttempts ?? [])
      .map((a) => Number(a.computed_gwa))
      .filter((v) => Number.isFinite(v));

    const latestGwa = gwaValues.length > 0 ? gwaValues[0] : null;
    const bestGwa = gwaValues.length > 0 ? Math.max(...gwaValues) : null;

    const sessions = submittedSessions ?? [];
    const sessionIds = sessions.map((s) => s.id);

    let totalQuestionsAnswered = 0;
    let avgTimePerItemSec: number | null = null;

    if (sessionIds.length > 0) {
      const { data: answerRows } = await supabase
        .from("attempt_answers")
        .select("selected_option, time_spent_sec")
        .eq("user_id", userId)
        .in("session_id", sessionIds);

      const answers = answerRows ?? [];
      totalQuestionsAnswered = answers.filter(
        (a) => a.selected_option !== null
      ).length;

      if (answers.length > 0) {
        const totalSec = answers.reduce(
          (sum, a) => sum + (a.time_spent_sec ?? 0),
          0
        );
        avgTimePerItemSec = Math.round(totalSec / answers.length);
      }
    }

    const subjBuckets = new Map<string, number[]>();
    for (const s of sessions) {
      if (s.score_percentage === null) continue;
      const list = subjBuckets.get(s.subject_id) ?? [];
      list.push(Number(s.score_percentage));
      subjBuckets.set(s.subject_id, list);
    }

    const subjectMastery: Record<string, SubjectMasteryStat> = {};
    for (const [subjectId, scores] of subjBuckets.entries()) {
      const avg = Number(
        (scores.reduce((sum, v) => sum + v, 0) / scores.length).toFixed(1)
      );
      subjectMastery[subjectId] = {
        avgScorePct: avg,
        sessionsCount: scores.length,
        belowFloor: avg < minSubjectFloor,
        belowTarget: avg < passingGwa,
      };
    }

    return {
      completedAttemptCount: gwaValues.length,
      latestGwa,
      bestGwa,
      totalQuestionsAnswered,
      avgTimePerItemSec,
      subjectMastery,
    };
  } catch {
    return empty;
  }
}
