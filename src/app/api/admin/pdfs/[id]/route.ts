import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/admin";

const updatePdfSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  extracted_text: z.string().nullable().optional(),
  extraction_status: z
    .enum(["pending", "completed", "manual_paste", "failed"])
    .optional(),
});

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
  const parsed = updatePdfSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid payload." },
      { status: 400 }
    );
  }

  const payload = parsed.data;
  const updateFields: {
    title?: string;
    extracted_text?: string | null;
    extraction_status?: "pending" | "completed" | "manual_paste" | "failed";
  } = {};

  if (payload.title !== undefined) {
    updateFields.title = payload.title;
  }
  if (payload.extracted_text !== undefined) {
    updateFields.extracted_text = payload.extracted_text;
    if (!payload.extraction_status) {
      updateFields.extraction_status =
        payload.extracted_text && payload.extracted_text.trim().length > 0
          ? "manual_paste"
          : "failed";
    }
  }
  if (payload.extraction_status !== undefined) {
    updateFields.extraction_status = payload.extraction_status;
  }

  const { data, error } = await auth.supabase
    .from("source_documents")
    .update(updateFields)
    .eq("id", id)
    .eq("scope", "admin_reference")
    .select("*")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!data) {
    return NextResponse.json(
      { error: "Source document not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({ document: data });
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

  const { data: existing, error: fetchError } = await auth.supabase
    .from("source_documents")
    .select("id, storage_path, bucket_name")
    .eq("id", id)
    .eq("scope", "admin_reference")
    .maybeSingle();

  if (fetchError) {
    return NextResponse.json({ error: fetchError.message }, { status: 500 });
  }

  if (!existing) {
    return NextResponse.json(
      { error: "Source document not found." },
      { status: 404 }
    );
  }

  await auth.supabase.storage
    .from(existing.bucket_name)
    .remove([existing.storage_path]);

  const { error: deleteError } = await auth.supabase
    .from("source_documents")
    .delete()
    .eq("id", id)
    .eq("scope", "admin_reference");

  if (deleteError) {
    return NextResponse.json({ error: deleteError.message }, { status: 500 });
  }

  return NextResponse.json({ deleted: true, id });
}
