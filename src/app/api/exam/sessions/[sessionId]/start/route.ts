import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { computeAllocatedSeconds, shuffleArray } from "@/lib/exam/grading";

export async function POST(
  _request: Request,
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

  if (session.status === "submitted" || session.status === "timed_out") {
    return NextResponse.json(
      { error: "This subject session is already submitted and locked." },
      { status: 409 }
    );
  }

  const { data: existingAnswers } = await supabase
    .from("attempt_answers")
    .select("id")
    .eq("session_id", session.id)
    .limit(1);

  if (
    session.status === "in_progress" &&
    existingAnswers &&
    existingAnswers.length > 0
  ) {
    return NextResponse.json({
      attemptId: session.attempt_id,
      sessionId: session.id,
    });
  }

  const [{ data: attempt }, { data: subject }] = await Promise.all([
    supabase
      .from("exam_attempts")
      .select("id, mode")
      .eq("id", session.attempt_id)
      .maybeSingle(),
    supabase
      .from("subjects")
      .select("*")
      .eq("id", session.subject_id)
      .maybeSingle(),
  ]);

  if (!attempt || !subject) {
    return NextResponse.json(
      { error: "Attempt or subject configuration missing." },
      { status: 404 }
    );
  }

  const { data: questionPool, error: qError } = await supabase
    .from("questions")
    .select("id")
    .eq("subject_id", subject.id)
    .eq("bank_scope", "public_bank")
    .eq("status", "published");

  if (qError) {
    return NextResponse.json({ error: qError.message }, { status: 500 });
  }

  const poolIds = (questionPool ?? []).map((q) => q.id);
  if (poolIds.length === 0) {
    return NextResponse.json(
      {
        error: `No published questions are available yet for ${subject.name}.`,
      },
      { status: 400 }
    );
  }

  const actualCount = Math.min(subject.item_count, poolIds.length);
  const drawnIds = shuffleArray(poolIds).slice(0, actualCount);
  const allocatedSeconds = computeAllocatedSeconds({
    mode: attempt.mode,
    durationMinutes: subject.duration_minutes,
    officialItemCount: subject.item_count,
    actualItemCount: actualCount,
  });

  if (!existingAnswers || existingAnswers.length === 0) {
    const answerRows = drawnIds.map((questionId, idx) => ({
      session_id: session.id,
      user_id: user.id,
      question_id: questionId,
      item_number: idx + 1,
    }));

    const { error: insertError } = await supabase
      .from("attempt_answers")
      .insert(answerRows);

    if (insertError) {
      return NextResponse.json(
        { error: `Failed to draw subject items: ${insertError.message}` },
        { status: 500 }
      );
    }
  }

  const { error: updateError } = await supabase
    .from("subject_sessions")
    .update({
      status: "in_progress",
      total_items: drawnIds.length,
      allocated_seconds: allocatedSeconds,
      remaining_seconds: allocatedSeconds,
      started_at: session.started_at ?? new Date().toISOString(),
    })
    .eq("id", session.id)
    .eq("user_id", user.id);

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 });
  }

  return NextResponse.json({
    attemptId: session.attempt_id,
    sessionId: session.id,
  });
}
