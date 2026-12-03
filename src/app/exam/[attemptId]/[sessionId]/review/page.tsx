import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedProfile } from "@/lib/auth/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { AppNavbar } from "@/components/layout/app-navbar";
import { PrcDisclaimer } from "@/components/layout/prc-disclaimer";
import {
  SessionReviewClient,
  type ReviewItem,
} from "@/components/exam/session-review-client";

export const dynamic = "force-dynamic";

export default async function SessionReviewPage({
  params,
}: {
  params: Promise<{ attemptId: string; sessionId: string }>;
}) {
  if (!isSupabaseConfigured()) {
    redirect("/dashboard");
  }

  const { attemptId, sessionId } = await params;
  const { userId, profile } = await getAuthenticatedProfile();

  if (!userId) {
    redirect(`/login?next=/exam/${attemptId}/${sessionId}/review`);
  }

  const supabase = await createClient();

  const { data: session } = await supabase
    .from("subject_sessions")
    .select("*")
    .eq("id", sessionId)
    .eq("attempt_id", attemptId)
    .eq("user_id", userId)
    .maybeSingle();

  if (!session) {
    redirect(`/exam/${attemptId}`);
  }

  // Strictly lock rationalization review behind submitted/timed_out sessions
  if (session.status !== "submitted" && session.status !== "timed_out") {
    redirect(`/exam/${attemptId}/${sessionId}`);
  }

  const [{ data: attempt }, { data: subject }, { data: answerRows }] =
    await Promise.all([
      supabase
        .from("exam_attempts")
        .select("id, exam_code, booklet_set")
        .eq("id", attemptId)
        .eq("user_id", userId)
        .maybeSingle(),
      supabase
        .from("subjects")
        .select("id, code, name")
        .eq("id", session.subject_id)
        .maybeSingle(),
      supabase
        .from("attempt_answers")
        .select(
          "id, question_id, item_number, selected_option, is_flagged, is_correct, time_spent_sec"
        )
        .eq("session_id", session.id)
        .eq("user_id", userId)
        .order("item_number", { ascending: true }),
    ]);

  const answers = answerRows ?? [];
  const questionIds = answers.map((a) => a.question_id);

  const { data: questionRows } = questionIds.length
    ? await supabase
        .from("questions")
        .select(
          "id, stem, choice_a, choice_b, choice_c, choice_d, correct_option, rationalization, tos_topic, difficulty"
        )
        .in("id", questionIds)
    : { data: [] };

  const questionMap = new Map((questionRows ?? []).map((q) => [q.id, q]));

  const reviewItems: ReviewItem[] = answers
    .map((ans) => {
      const q = questionMap.get(ans.question_id);
      if (!q) return null;
      return {
        answerId: ans.id,
        itemNumber: ans.item_number,
        stem: q.stem,
        choiceA: q.choice_a,
        choiceB: q.choice_b,
        choiceC: q.choice_c,
        choiceD: q.choice_d,
        correctOption: q.correct_option,
        selectedOption: ans.selected_option,
        isCorrect: ans.is_correct === true,
        isFlagged: ans.is_flagged,
        timeSpentSec: ans.time_spent_sec,
        tosTopic: q.tos_topic,
        difficulty: q.difficulty,
        rationalization: q.rationalization,
      };
    })
    .filter((item): item is ReviewItem => item !== null);

  return (
    <div className="flex min-h-screen flex-col bg-[#0B0D12]">
      <AppNavbar
        email={profile?.email ?? "examinee@tasa.local"}
        fullName={profile?.full_name ?? null}
        role={profile?.role ?? "examinee"}
      />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">
        <SessionReviewClient
          attemptId={attempt?.id ?? attemptId}
          examCode={attempt?.exam_code ?? "AGLE"}
          bookletSet={attempt?.booklet_set ?? "Set A"}
          subjectCode={subject?.code ?? "SUBJECT"}
          subjectName={subject?.name ?? "Subject"}
          correctItems={session.correct_items}
          totalItems={session.total_items}
          scorePercentage={Number(session.score_percentage ?? 0)}
          items={reviewItems}
        />
      </main>

      <PrcDisclaimer variant="footer" />
    </div>
  );
}
