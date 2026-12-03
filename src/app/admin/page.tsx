import { createClient } from "@/lib/supabase/server";
import { AdminStudioWorkspace } from "@/components/admin/admin-studio-workspace";

export const dynamic = "force-dynamic";

export default async function AdminStudioPage() {
  const supabase = await createClient();

  const { data: board } = await supabase
    .from("exam_boards")
    .select("id, name, short_name")
    .eq("code", "AGLE")
    .maybeSingle();

  const { data: subjects } = await supabase
    .from("subjects")
    .select("*")
    .eq("board_id", board?.id ?? "")
    .order("display_order", { ascending: true });

  const { data: documents } = await supabase
    .from("source_documents")
    .select("*")
    .eq("scope", "admin_reference")
    .order("created_at", { ascending: false });

  const { data: questionRows } = await supabase
    .from("questions")
    .select("subject_id")
    .eq("bank_scope", "public_bank");

  const countsBySubject: Record<string, number> = {};
  for (const row of questionRows ?? []) {
    countsBySubject[row.subject_id] =
      (countsBySubject[row.subject_id] ?? 0) + 1;
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Admin Question &amp; PDF Studio
        </h1>
        <p className="text-sm text-[#9AA3B2]">
          Upload private subject reference PDFs into{" "}
          <code className="font-mono text-xs text-[#A8C6E8]">admin-pdfs</code>{" "}
          and author original TOS-aligned MCQs for{" "}
          {board?.short_name ?? "AgLE / LEA"}.
        </p>
      </div>

      <AdminStudioWorkspace
        subjects={subjects ?? []}
        initialDocuments={documents ?? []}
        initialCountsBySubject={countsBySubject}
      />
    </div>
  );
}
