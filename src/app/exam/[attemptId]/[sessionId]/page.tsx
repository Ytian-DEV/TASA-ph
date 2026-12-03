import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { LockedSessionView } from "@/components/exam/locked-session-view";
import {
  TimedExamWorkspace,
  type ExamQuestionItem,
} from "@/components/exam/timed-exam-workspace";
import type { ToolkitConfig } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function ExamSessionPage({
  params,
}: {
  params: Promise<{ attemptId: string; sessionId: string }>;
}) {
  if (!isSupabaseConfigured()) {
    redirect("/dashboard");
  }

  const { attemptId, sessionId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=/exam/${attemptId}/${sessionId}`);
  }

  const { data: session } = await supabase
    .from("subject_sessions")
    .select("*")
    .eq("id", sessionId)
    .eq("attempt_id", attemptId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!session) {
    redirect(`/exam/${attemptId}`);
  }

  const [{ data: attempt }, { data: subject }] = await Promise.all([
    supabase
      .from("exam_attempts")
      .select("*")
      .eq("id", attemptId)
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("subjects")
      .select("*")
      .eq("id", session.subject_id)
      .maybeSingle(),
  ]);

  if (!attempt || !subject) {
    redirect("/dashboard");
  }

  // Enforce subject locking: submitted/timed_out sessions cannot be reopened
  if (session.status === "submitted" || session.status === "timed_out") {
    return (
      <LockedSessionView
        attemptId={attempt.id}
        sessionId={session.id}
        examCode={attempt.exam_code}
        bookletSet={attempt.booklet_set}
        subjectCode={subject.code}
        subjectName={subject.name}
        status={session.status}
        correctItems={session.correct_items}
        totalItems={session.total_items}
        scorePercentage={session.score_percentage}
        tabSwitches={session.tab_switches}
        fullscreenExits={session.fullscreen_exits}
        submittedAt={session.submitted_at}
      />
    );
  }

  // Pending sessions must be started cleanly from the attempt hub
  if (session.status === "pending") {
    redirect(`/exam/${attemptId}`);
  }

  const { data: board } = await supabase
    .from("exam_boards")
    .select("toolkit_config")
    .eq("id", attempt.board_id)
    .maybeSingle();

  const { data: answerRows } = await supabase
    .from("attempt_answers")
    .select(
      "id, question_id, item_number, selected_option, is_flagged, time_spent_sec"
    )
    .eq("session_id", session.id)
    .eq("user_id", user.id)
    .order("item_number", { ascending: true });

  const answers = answerRows ?? [];
  const questionIds = answers.map((a) => a.question_id);

  // Explicitly select only safe display columns (no correct_option / rationalization)
  const { data: questionRows } = questionIds.length
    ? await supabase
        .from("questions")
        .select("id, stem, choice_a, choice_b, choice_c, choice_d, tos_topic")
        .in("id", questionIds)
    : { data: [] };

  const questionMap = new Map(
    (questionRows ?? []).map((q) => [q.id, q])
  );

  const items: ExamQuestionItem[] = answers
    .map((ans) => {
      const q = questionMap.get(ans.question_id);
      if (!q) return null;
      return {
        answerId: ans.id,
        questionId: ans.question_id,
        itemNumber: ans.item_number,
        stem: q.stem,
        choiceA: q.choice_a,
        choiceB: q.choice_b,
        choiceC: q.choice_c,
        choiceD: q.choice_d,
        tosTopic: q.tos_topic,
        selectedOption: ans.selected_option,
        isFlagged: ans.is_flagged,
        timeSpentSec: ans.time_spent_sec,
      };
    })
    .filter((item): item is ExamQuestionItem => item !== null);

  const toolkitConfig: ToolkitConfig = board?.toolkit_config ?? {
    scientific_calculator: true,
    scratchpad: true,
    periodic_table: false,
  };

  return (
    <TimedExamWorkspace
      attemptId={attempt.id}
      sessionId={session.id}
      examCode={attempt.exam_code ?? "AGLE"}
      bookletSet={attempt.booklet_set}
      subjectCode={subject.code}
      subjectName={subject.name}
      toolkitConfig={toolkitConfig}
      initialRemainingSeconds={session.remaining_seconds}
      initialTabSwitches={session.tab_switches}
      initialFullscreenExits={session.fullscreen_exits}
      initialScratchpadNotes={session.scratchpad_notes ?? ""}
      initialItems={items}
    />
  );
}
