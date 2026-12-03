import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/admin";
import { updateQuestionSchema } from "@/lib/validation/questions";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await params;
  const body = await request.json().catch(() => null);
  const parsed = updateQuestionSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid update payload." },
      { status: 400 }
    );
  }

  const { data, error } = await auth.supabase
    .from("questions")
    .update(parsed.data)
    .eq("id", id)
    .eq("bank_scope", "public_bank")
    .select("*")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!data) {
    return NextResponse.json(
      { error: "Question not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({ question: data });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await params;

  const { error } = await auth.supabase
    .from("questions")
    .delete()
    .eq("id", id)
    .eq("bank_scope", "public_bank");

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ deleted: true, id });
}
