import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedProfile } from "@/lib/auth/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { evaluateBoardAttempt } from "@/lib/exam/grading";
import type { AnalyticsAnswerInput } from "@/lib/exam/analytics";
import { AppNavbar } from "@/components/layout/app-navbar";
import {
  RatingSlipView,
  type RatingSlipSessionRow,
} from "@/components/results/rating-slip-view";

export const dynamic = "force-dynamic";

export default async function ExamResultsPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  if (!isSupabaseConfigured()) {
    redirect("/dashboard");
  }

  const { attemptId } = await params;
  const { userId, profile } = await getAuthenticatedProfile();

  if (!userId) {
    redirect(`/login?next=/exam/${attemptId}/results`);
  }

  const supabase = await createClient();

  const { data: attempt } = await supabase
    .from("exam_attempts")
    .select("*")
    .eq("id", attemptId)
    .eq("user_id", userId)
    .maybeSingle();

  if (!attempt) {
    redirect("/dashboard");
  }

  const [{ data: board }, { data: sessionRows }, { data: subjectRows }] =
    await Promise.all([
      supabase
        .from("exam_boards")
        .select("*")
        .eq("id", attempt.board_id)
        .maybeSingle(),
      supabase
        .from("subject_sessions")
        .select("*")
        .eq("attempt_id", attempt.id)
        .eq("user_id", userId),
      supabase
        .from("subjects")
        .select("*")
        .eq("board_id", attempt.board_id)
        .order("display_order", { ascending: true }),
    ]);

  const submittedSessions = (sessionRows ?? []).filter(
    (s) => s.status === "submitted" || s.status === "timed_out"
  );

  // Require at least one submitted session before viewing the Rating Slip
  if (submittedSessions.length === 0) {
    redirect(`/exam/${attempt.id}`);
  }

  const subjectMap = new Map((subjectRows ?? []).map((s) => [s.id, s]));

  const slipSessions: RatingSlipSessionRow[] = [...submittedSessions]
    .sort((a, b) => {
      const orderA = subjectMap.get(a.subject_id)?.display_order ?? 999;
      const orderB = subjectMap.get(b.subject_id)?.display_order ?? 999;
      return orderA - orderB;
    })
    .map((s) => {
      const subj = subjectMap.get(s.subject_id);
      return {
        sessionId: s.id,
        subjectId: s.subject_id,
        subjectCode: subj?.code ?? "SUBJECT",
        subjectName: subj?.name ?? "Subject",
        examDay: subj?.exam_day ?? 1,
        sessionBlock: subj?.session_block ?? "AM",
        weightPercentage: Number(subj?.weight_percentage ?? 16.67),
        correctItems: s.correct_items,
        totalItems: s.total_items,
        scorePercentage: Number(s.score_percentage ?? 0),
        tabSwitches: s.tab_switches,
        fullscreenExits: s.fullscreen_exits,
        submittedAt: s.submitted_at,
      };
    });

  // Fetch answers + question metadata strictly for submitted sessions
  const submittedSessionIds = slipSessions.map((s) => s.sessionId);
  const sessionToSubjectMap = new Map(
    slipSessions.map((s) => [s.sessionId, s])
  );

  const { data: answerRows } = await supabase
    .from("attempt_answers")
    .select(
      "id, session_id, question_id, item_number, selected_option, is_flagged, is_correct, time_spent_sec"
    )
    .in("session_id", submittedSessionIds)
    .eq("user_id", userId)
    .order("item_number", { ascending: true });

  const questionIds = Array.from(
    new Set((answerRows ?? []).map((a) => a.question_id))
  );

  const { data: questionRows } = questionIds.length
    ? await supabase
        .from("questions")
        .select("id, stem, tos_topic")
        .in("id", questionIds)
    : { data: [] };

  const questionMap = new Map((questionRows ?? []).map((q) => [q.id, q]));

  const analyticsAnswers: AnalyticsAnswerInput[] = (answerRows ?? []).map(
    (ans) => {
      const subj = sessionToSubjectMap.get(ans.session_id);
      const q = questionMap.get(ans.question_id);
      return {
        answerId: ans.id,
        sessionId: ans.session_id,
        subjectId: subj?.subjectId ?? "",
        subjectCode: subj?.subjectCode ?? "SUBJ",
        subjectName: subj?.subjectName ?? "Subject",
        itemNumber: ans.item_number,
        stem: q?.stem ?? "Question item",
        tosTopic: q?.tos_topic ?? null,
        selectedOption: ans.selected_option,
        isFlagged: ans.is_flagged,
        isCorrect: ans.is_correct,
        timeSpentSec: ans.time_spent_sec,
      };
    }
  );

  const passingGwa = Number(board?.passing_gwa ?? 75);
  const minSubjectFloor = Number(board?.min_subject_floor ?? 50);

  const liveEvaluation = evaluateBoardAttempt(
    slipSessions.map((s) => ({
      scorePercentage: s.scorePercentage,
      weightPercentage: s.weightPercentage,
    })),
    passingGwa,
    minSubjectFloor
  );

  const computedGwa =
    attempt.status === "completed" && attempt.computed_gwa !== null
      ? Number(attempt.computed_gwa)
      : liveEvaluation.computedGwa;
  const lowestSubjectScore =
    attempt.status === "completed" && attempt.lowest_subject_score !== null
      ? Number(attempt.lowest_subject_score)
      : liveEvaluation.lowestSubjectScore;
  const verdict =
    attempt.status === "completed" && attempt.verdict
      ? attempt.verdict
      : liveEvaluation.verdict;

  return (
    <div className="flex min-h-screen flex-col bg-[#0B0D12]">
      <div className="no-print">
        <AppNavbar
          email={profile?.email ?? "examinee@tasa.local"}
          fullName={profile?.full_name ?? null}
          role={profile?.role ?? "examinee"}
        />
      </div>

      <main className="flex-1">
        <RatingSlipView
          attemptId={attempt.id}
          boardName={
            board?.name ?? "Licensure Examination for Agriculturists"
          }
          boardShortName={board?.short_name ?? "AgLE / LEA"}
          boardLegalBasis={board?.legal_basis ?? "RA 12215"}
          passingGwa={passingGwa}
          minSubjectFloor={minSubjectFloor}
          examineeName={
            attempt.examinee_name ||
            profile?.full_name ||
            profile?.email ||
            "Examinee"
          }
          examCode={attempt.exam_code || "AGLE"}
          bookletSet={attempt.booklet_set}
          mode={attempt.mode}
          isAttemptCompleted={attempt.status === "completed"}
          completedAt={attempt.completed_at}
          computedGwa={computedGwa}
          lowestSubjectScore={lowestSubjectScore}
          verdict={verdict}
          sessions={slipSessions}
          answers={analyticsAnswers}
        />
      </main>
    </div>
  );
}
