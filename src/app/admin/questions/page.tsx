import Link from "next/link";
import { Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { QuestionBankTable } from "@/components/admin/question-bank-table";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function AdminQuestionBankPage() {
  const supabase = await createClient();

  const { data: board } = await supabase
    .from("exam_boards")
    .select("id, short_name")
    .eq("code", "AGLE")
    .maybeSingle();

  const { data: subjects } = await supabase
    .from("subjects")
    .select("*")
    .eq("board_id", board?.id ?? "")
    .order("display_order", { ascending: true });

  const { data: questions } = await supabase
    .from("questions")
    .select("*")
    .eq("bank_scope", "public_bank")
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            Question Bank Management
          </h1>
          <p className="text-sm text-[#9AA3B2]">
            Filter, edit, publish, or remove {board?.short_name ?? "AgLE"} MCQs
            in the public question bank.
          </p>
        </div>

        <Button asChild size="sm">
          <Link href="/admin">
            <Plus className="h-4 w-4" />
            Author New Questions
          </Link>
        </Button>
      </div>

      <QuestionBankTable
        subjects={subjects ?? []}
        initialQuestions={questions ?? []}
      />
    </div>
  );
}
