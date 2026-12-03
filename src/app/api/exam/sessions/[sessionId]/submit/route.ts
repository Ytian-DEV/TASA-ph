import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { evaluateBoardAttempt } from "@/lib/exam/grading";

const submitAnswerSchema = z.object({
  answerId: z.string().uuid(),
  selectedOption: z.enum(["A", "B", "C", "D"]).nullable().optional(),
  isFlagged: z.boolean().optional(),
  timeSpentSec: z.number().int().min(0).max(86400).optional(),
});

const submitSessionSchema = z.object({
  timedOut: z.boolean().optional().default(false),
  remainingSeconds: z.number().int().min(0).max(86400).optional(),
  tabSwitches: z.number().int().min(0).max(10000).optional(),
  fullscreenExits: z.number().int().min(0).max(10000).optional(),
  scratchpadNotes: z.string().max(25000).nullable().optional(),
  answers: z.array(submitAnswerSchema).max(200).optional(),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }

  const { sessionId } = await params;

  const { data: session, error: sessionError } = await supabase
    .from("subject_sessions")
    .select("*")
    .eq("id", sessionId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (sessionError || !session) {
    return NextResponse.json(
      { error: "Subject session not found." },
      { status: 404 }
    );
  }

  // Idempotent return if already submitted/locked
  if (session.status === "submitted" || session.status === "timed_out") {
    return NextResponse.json({
      alreadySubmitted: true,
      attemptId: session.attempt_id,
      sessionId: session.id,
      correctItems: session.correct_items,
      totalItems: session.total_items,
      scorePercentage: session.score_percentage,
    });
  }

  const rawBody = await request.json().catch(() => ({}));
  const parsed = submitSessionSchema.safeParse(rawBody ?? {});
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Invalid submission payload.",
      },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const nowIso = new Date().toISOString();

  // 1. Flush any final pending answer selections/times while session is still in_progress
  if (input.answers && input.answers.length > 0) {
    for (const item of input.answers) {
      const patch: {
        selected_option?: "A" | "B" | "C" | "D" | null;
        is_flagged?: boolean;
        time_spent_sec?: number;
        answered_at?: string | null;
      } = {};

      if (item.selectedOption !== undefined) {
        patch.selected_option = item.selectedOption;
        patch.answered_at = item.selectedOption ? nowIso : null;
      }
      if (item.isFlagged !== undefined) {
        patch.is_flagged = item.isFlagged;
      }
      if (item.timeSpentSec !== undefined) {
        patch.time_spent_sec = item.timeSpentSec;
      }

      if (Object.keys(patch).length > 0) {
        await supabase
          .from("attempt_answers")
          .update(patch)
          .eq("id", item.answerId)
          .eq("session_id", session.id)
          .eq("user_id", user.id);
      }
    }
  }

  // 2. Fetch all answers for this session and grade server-side against questions.correct_option
  const { data: answerRows, error: answersFetchError } = await supabase
    .from("attempt_answers")
    .select("id, question_id, selected_option")
    .eq("session_id", session.id)
    .eq("user_id", user.id);

  if (answersFetchError) {
    return NextResponse.json(
      { error: answersFetchError.message },
      { status: 500 }
    );
  }

  const answers = answerRows ?? [];
  const questionIds = answers.map((a) => a.question_id);

  const { data: questionKeys, error: keysError } = questionIds.length
    ? await supabase
        .from("questions")
        .select("id, correct_option")
        .in("id", questionIds)
    : { data: [], error: null };

  if (keysError) {
    return NextResponse.json({ error: keysError.message }, { status: 500 });
  }

  const keyMap = new Map<string, string>();
  for (const row of questionKeys ?? []) {
    keyMap.set(row.id, row.correct_option);
  }

  let correctItems = 0;
  for (const ans of answers) {
    const correctOption = keyMap.get(ans.question_id);
    const isCorrect =
      ans.selected_option !== null && ans.selected_option === correctOption;
    if (isCorrect) {
      correctItems += 1;
    }

    await supabase
      .from("attempt_answers")
      .update({ is_correct: isCorrect })
      .eq("id", ans.id)
      .eq("session_id", session.id)
      .eq("user_id", user.id);
  }

  const totalItems = answers.length || session.total_items;
  const scorePercentage =
    totalItems > 0
      ? Number(((correctItems / totalItems) * 100).toFixed(2))
      : 0;

  const finalRemaining =
    input.timedOut === true
      ? 0
      : typeof input.remainingSeconds === "number"
        ? Math.max(0, Math.min(session.remaining_seconds, input.remainingSeconds))
        : session.remaining_seconds;

  // 3. Lock & finalize the subject_session
  const { error: lockError } = await supabase
    .from("subject_sessions")
    .update({
      status: input.timedOut ? "timed_out" : "submitted",
      total_items: totalItems,
      correct_items: correctItems,
      score_percentage: scorePercentage,
      remaining_seconds: finalRemaining,
      tab_switches:
        typeof input.tabSwitches === "number"
          ? Math.max(session.tab_switches, input.tabSwitches)
          : session.tab_switches,
      fullscreen_exits:
        typeof input.fullscreenExits === "number"
          ? Math.max(session.fullscreen_exits, input.fullscreenExits)
          : session.fullscreen_exits,
      scratchpad_notes:
        input.scratchpadNotes !== undefined
          ? input.scratchpadNotes
          : session.scratchpad_notes,
      submitted_at: nowIso,
      locked_at: nowIso,
    })
    .eq("id", session.id)
    .eq("user_id", user.id);

  if (lockError) {
    return NextResponse.json({ error: lockError.message }, { status: 500 });
  }

  // 4. Evaluate parent exam_attempts if all sessions in the attempt are now submitted/timed_out
  const { data: attempt } = await supabase
    .from("exam_attempts")
    .select("*")
    .eq("id", session.attempt_id)
    .eq("user_id", user.id)
    .maybeSingle();

  let attemptEvaluation = null;

  if (attempt) {
    const [{ data: allSessions }, { data: board }] = await Promise.all([
      supabase
        .from("subject_sessions")
        .select("id, subject_id, status, score_percentage")
        .eq("attempt_id", attempt.id)
        .eq("user_id", user.id),
      supabase
        .from("exam_boards")
        .select("passing_gwa, min_subject_floor")
        .eq("id", attempt.board_id)
        .maybeSingle(),
    ]);

    const sessionsList = allSessions ?? [];
    const allDone =
      sessionsList.length > 0 &&
      sessionsList.every(
        (s) => s.status === "submitted" || s.status === "timed_out"
      );

    if (allDone && board) {
      const subjectIds = sessionsList.map((s) => s.subject_id);
      const { data: subjectWeights } = await supabase
        .from("subjects")
        .select("id, weight_percentage")
        .in("id", subjectIds);

      const weightMap = new Map<string, number>();
      for (const sw of subjectWeights ?? []) {
        weightMap.set(sw.id, Number(sw.weight_percentage));
      }

      const evalInputs = sessionsList.map((s) => ({
        scorePercentage: Number(s.score_percentage ?? 0),
        weightPercentage: weightMap.get(s.subject_id) ?? 16.67,
      }));

      const evaluation = evaluateBoardAttempt(
        evalInputs,
        Number(board.passing_gwa),
        Number(board.min_subject_floor)
      );

      attemptEvaluation = evaluation;

      await supabase
        .from("exam_attempts")
        .update({
          status: "completed",
          computed_gwa: evaluation.computedGwa,
          lowest_subject_score: evaluation.lowestSubjectScore,
          verdict: evaluation.verdict,
          completed_at: nowIso,
        })
        .eq("id", attempt.id)
        .eq("user_id", user.id);
    }
  }

  return NextResponse.json({
    attemptId: session.attempt_id,
    sessionId: session.id,
    correctItems,
    totalItems,
    scorePercentage,
    attemptEvaluation,
  });
}
