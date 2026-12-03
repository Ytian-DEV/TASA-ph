import { NextResponse } from "next/server";
import { extractText } from "unpdf";
import { requireAdmin } from "@/lib/auth/admin";

const MAX_PDF_BYTES = 50 * 1024 * 1024; // 50 MB

export async function GET(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(request.url);
  const subjectId = searchParams.get("subjectId");

  let query = auth.supabase
    .from("source_documents")
    .select("*")
    .eq("scope", "admin_reference")
    .order("created_at", { ascending: false });

  if (subjectId) {
    query = query.eq("subject_id", subjectId);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ documents: data ?? [] });
}

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const formData = await request.formData();
  const file = formData.get("file");
  const subjectId = formData.get("subjectId");
  const titleInput = formData.get("title");
  const manualTextInput = formData.get("manualText");

  if (typeof subjectId !== "string" || !subjectId) {
    return NextResponse.json(
      { error: "Subject selection is required." },
      { status: 400 }
    );
  }

  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "A valid PDF file is required." },
      { status: 400 }
    );
  }

  if (
    file.type !== "application/pdf" &&
    !file.name.toLowerCase().endsWith(".pdf")
  ) {
    return NextResponse.json(
      { error: "Only PDF files (.pdf) are permitted." },
      { status: 400 }
    );
  }

  if (file.size <= 0 || file.size > MAX_PDF_BYTES) {
    return NextResponse.json(
      { error: "PDF file must be between 1 byte and 50 MB." },
      { status: 400 }
    );
  }

  const { data: subjectRow } = await auth.supabase
    .from("subjects")
    .select("id, code")
    .eq("id", subjectId)
    .maybeSingle();

  if (!subjectRow) {
    return NextResponse.json(
      { error: "Selected subject does not exist." },
      { status: 404 }
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const uint8 = new Uint8Array(arrayBuffer);

  // Clean filename for private storage object key
  const sanitizedFileName = file.name
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_+/g, "_");
  const storagePath = `${subjectRow.code}/${Date.now()}-${crypto.randomUUID()}-${sanitizedFileName}`;

  const { error: uploadError } = await auth.supabase.storage
    .from("admin-pdfs")
    .upload(storagePath, uint8, {
      contentType: "application/pdf",
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json(
      { error: `Storage upload failed: ${uploadError.message}` },
      { status: 500 }
    );
  }

  let extractedText =
    typeof manualTextInput === "string" ? manualTextInput.trim() : "";
  let pageCount: number | null = null;
  let extractionStatus: "completed" | "manual_paste" | "failed" =
    extractedText.length > 0 ? "manual_paste" : "failed";

  if (!extractedText) {
    try {
      const result = await extractText(uint8, { mergePages: true });
      pageCount =
        typeof result.totalPages === "number" ? result.totalPages : null;
      const text = (result.text ?? "").trim();

      if (text.length > 0) {
        extractedText = text;
        extractionStatus = "completed";
      } else {
        extractionStatus = "manual_paste";
      }
    } catch {
      extractionStatus = "manual_paste";
    }
  }

  const title =
    typeof titleInput === "string" && titleInput.trim().length > 0
      ? titleInput.trim()
      : file.name.replace(/\.pdf$/i, "");

  const { data: docRow, error: insertError } = await auth.supabase
    .from("source_documents")
    .insert({
      subject_id: subjectRow.id,
      owner_id: auth.userId,
      scope: "admin_reference",
      title,
      file_name: file.name,
      bucket_name: "admin-pdfs",
      storage_path: storagePath,
      file_size_bytes: file.size,
      mime_type: "application/pdf",
      page_count: pageCount,
      extracted_text: extractedText || null,
      extraction_status: extractionStatus,
    })
    .select("*")
    .single();

  if (insertError) {
    await auth.supabase.storage.from("admin-pdfs").remove([storagePath]);
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }

  return NextResponse.json({ document: docRow }, { status: 201 });
}
