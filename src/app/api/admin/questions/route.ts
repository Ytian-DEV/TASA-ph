import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/admin";
import {
  createQuestionSchema,
  questionDifficultyEnum,
  questionStatusEnum,
} from "@/lib/validation/questions";

export async function GET(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(request.url);
  const subjectId = searchParams.get("subjectId");
  const difficulty = searchParams.get("difficulty");
  const status = searchParams.get("status");
  const q = searchParams.get("q")?.trim();

  let query = auth.supabase
    .from("questions")
    .select("*")
    .eq("bank_scope", "public_bank")
    .order("created_at", { ascending: false });

  if (subjectId && subjectId !== "all") {
    query = query.eq("subject_id", subjectId);
  }
  const parsedDifficulty = questionDifficultyEnum.safeParse(difficulty);
  if (parsedDifficulty.success) {
    query = query.eq("difficulty", parsedDifficulty.data);
  }
  const parsedStatus = questionStatusEnum.safeParse(status);
  if (parsedStatus.success) {
    query = query.eq("status", parsedStatus.data);
  }
  if (q) {
    query = query.or(
      `stem.ilike.%${q}%,tos_topic.ilike.%${q}%,rationalization.ilike.%${q}%`
    );
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ questions: data ?? [] });
}

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json().catch(() => null);
  const parsed = createQuestionSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid question payload." },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const { data, error } = await auth.supabase
    .from("questions")
    .insert({
      subject_id: input.subject_id,
      source_document_id: input.source_document_id ?? null,
      author_id: auth.userId,
      bank_scope: "public_bank",
      stem: input.stem,
      choice_a: input.choice_a,
      choice_b: input.choice_b,
      choice_c: input.choice_c,
      choice_d: input.choice_d,
      correct_option: input.correct_option,
      rationalization: input.rationalization,
      tos_topic: input.tos_topic ?? null,
      difficulty: input.difficulty,
      status: input.status,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ question: data }, { status: 201 });
}
