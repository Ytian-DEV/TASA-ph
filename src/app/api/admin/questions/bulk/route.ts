import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/admin";
import { bulkQuestionImportSchema } from "@/lib/validation/questions";

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json().catch(() => null);
  const parsed = bulkQuestionImportSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Invalid bulk import payload.",
      },
      { status: 400 }
    );
  }

  const { subject_id, source_document_id, questions } = parsed.data;

  const rows = questions.map((item) => ({
    subject_id,
    source_document_id: source_document_id ?? null,
    author_id: auth.userId,
    bank_scope: "public_bank" as const,
    stem: item.stem,
    choice_a: item.choice_a,
    choice_b: item.choice_b,
    choice_c: item.choice_c,
    choice_d: item.choice_d,
    correct_option: item.correct_option,
    rationalization: item.rationalization,
    tos_topic: item.tos_topic ?? null,
    difficulty: item.difficulty,
    status: item.status,
  }));

  const { data, error } = await auth.supabase
    .from("questions")
    .insert(rows)
    .select("id");

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(
    { insertedCount: data?.length ?? rows.length },
    { status: 201 }
  );
}
