import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  computeAllocatedSeconds,
  generateExamCode,
  shuffleArray,
} from "@/lib/exam/grading";

const createAttemptSchema = z.object({
  boardId: z.string().uuid("Select a valid exam board."),
  examineeName: z
    .string()
    .trim()
    .min(2, "Examinee full name is required.")
    .max(120),
  examCode: z
    .string()
    .trim()
    .min(4, "Exam code is required.")
    .max(32)
    .optional(),
  mode: z.enum(["full_simulation", "subject_practice"]),
  bookletSet: z.enum(["Set A", "Set B"]).default("Set A"),
  subjectId: z.string().uuid().optional().nullable(),
  itemCount: z
    .union([z.literal(10), z.literal(25), z.literal(50), z.literal(100)])
    .optional(),
  acknowledgedRules: z.literal(true, {
    errorMap: () => ({
      message: "You must acknowledge all examination rules before starting.",
    }),
  }),
});

export async function POST(request: Request) {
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

  const body = await request.json().catch(() => null);
  const parsed = createAttemptSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Invalid admission payload.",
      },
      { status: 400 }
    );
  }

  const input = parsed.data;

  // Verify board exists and is active
  const { data: board, error: boardError } = await supabase
    .from("exam_boards")
    .select("*")
    .eq("id", input.boardId)
    .eq("is_active", true)
    .maybeSingle();

  if (boardError || !board) {
    return NextResponse.json(
      { error: "Selected exam board was not found." },
      { status: 404 }
    );
  }

  // Fetch ordered active subjects for this board
  const { data: subjects, error: subjError } = await supabase
    .from("subjects")
    .select("*")
    .eq("board_id", board.id)
    .eq("is_active", true)
    .order("display_order", { ascending: true });

  if (subjError || !subjects || subjects.length === 0) {
    return NextResponse.json(
      { error: "No active subjects are configured for this exam board." },
      { status: 400 }
    );
  }

  const targetSubject =
    input.mode === "subject_practice"
      ? subjects.find((s) => s.id === input.subjectId)
      : subjects[0];

  if (!targetSubject) {
    return NextResponse.json(
      { error: "Please select a valid subject for your drill." },
      { status: 400 }
    );
  }

  // Draw published public_bank questions for the initial subject
  const { data: questionPool, error: qError } = await supabase
    .from("questions")
    .select("id")
    .eq("subject_id", targetSubject.id)
    .eq("bank_scope", "public_bank")
    .eq("status", "published");

  if (qError) {
    return NextResponse.json({ error: qError.message }, { status: 500 });
  }

  const poolIds = (questionPool ?? []).map((q) => q.id);
  if (poolIds.length === 0) {
    return NextResponse.json(
      {
        error: `No published questions are available yet for ${targetSubject.name}. Add and publish questions in Admin Studio first.`,
      },
      { status: 400 }
    );
  }

  const requestedCount =
    input.mode === "subject_practice"
      ? input.itemCount ?? targetSubject.item_count
      : targetSubject.item_count;
  const actualCount = Math.min(requestedCount, poolIds.length);
  const drawnIds = shuffleArray(poolIds).slice(0, actualCount);

  // Sync examinee name to profile
  await supabase
    .from("profiles")
    .update({ full_name: input.examineeName })
    .eq("id", user.id);

  const examCode = input.examCode || generateExamCode(board.code);
  const nowIso = new Date().toISOString();

  // 1. Create exam_attempts row
  const { data: attempt, error: attemptError } = await supabase
    .from("exam_attempts")
    .insert({
      user_id: user.id,
      board_id: board.id,
      mode: input.mode,
      examinee_name: input.examineeName,
      exam_code: examCode,
      booklet_set: input.bookletSet,
      status: "in_progress",
      started_at: nowIso,
    })
    .select("*")
    .single();

  if (attemptError || !attempt) {
    return NextResponse.json(
      { error: attemptError?.message ?? "Failed to create exam attempt." },
      { status: 500 }
    );
  }

  // 2. Create subject_sessions rows
  const sessionSubjects =
    input.mode === "full_simulation" ? subjects : [targetSubject];

  const sessionInserts = sessionSubjects.map((subject, index) => {
    const isFirst = subject.id === targetSubject.id && index === 0;
    const itemCount = isFirst ? drawnIds.length : subject.item_count;
    const allocatedSeconds = computeAllocatedSeconds({
      mode: input.mode,
      durationMinutes: subject.duration_minutes,
      officialItemCount: subject.item_count,
      actualItemCount: itemCount,
    });

    return {
      attempt_id: attempt.id,
      user_id: user.id,
      subject_id: subject.id,
      status: isFirst ? ("in_progress" as const) : ("pending" as const),
      allocated_seconds: allocatedSeconds,
      remaining_seconds: allocatedSeconds,
      total_items: itemCount,
      started_at: isFirst ? nowIso : null,
    };
  });

  const { data: createdSessions, error: sessionsError } = await supabase
    .from("subject_sessions")
    .insert(sessionInserts)
    .select("*");

  if (sessionsError || !createdSessions || createdSessions.length === 0) {
    await supabase.from("exam_attempts").delete().eq("id", attempt.id);
    return NextResponse.json(
      {
        error:
          sessionsError?.message ?? "Failed to initialize subject sessions.",
      },
      { status: 500 }
    );
  }

  const activeSession = createdSessions.find(
    (s) => s.subject_id === targetSubject.id
  );

  if (!activeSession) {
    await supabase.from("exam_attempts").delete().eq("id", attempt.id);
    return NextResponse.json(
      { error: "Unable to resolve active subject session." },
      { status: 500 }
    );
  }

  // 3. Seed randomized attempt_answers for the active session
  const answerInserts = drawnIds.map((questionId, idx) => ({
    session_id: activeSession.id,
    user_id: user.id,
    question_id: questionId,
    item_number: idx + 1,
  }));

  const { error: answersError } = await supabase
    .from("attempt_answers")
    .insert(answerInserts);

  if (answersError) {
    await supabase.from("exam_attempts").delete().eq("id", attempt.id);
    return NextResponse.json(
      { error: `Failed to seed exam items: ${answersError.message}` },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      attemptId: attempt.id,
      sessionId: activeSession.id,
      examCode,
      itemCount: drawnIds.length,
    },
    { status: 201 }
  );
}
