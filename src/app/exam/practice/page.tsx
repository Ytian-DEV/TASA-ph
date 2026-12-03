import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedProfile } from "@/lib/auth/admin";
import { getActiveBoardOverview } from "@/lib/data/board";
import { AppNavbar } from "@/components/layout/app-navbar";
import { PrcDisclaimer } from "@/components/layout/prc-disclaimer";
import { PracticeModeClient } from "@/components/exam/practice-mode-client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function SubjectPracticePage({
  searchParams,
}: {
  searchParams: Promise<{ subject?: string }>;
}) {
  const { userId, profile } = await getAuthenticatedProfile();
  const { board, subjects, configured } = await getActiveBoardOverview("AGLE");
  const { subject: selectedCode } = await searchParams;

  if (configured && !userId) {
    redirect("/login?next=/exam/practice");
  }

  const topicsBySubject: Record<string, string[]> = {};
  if (configured && subjects.length > 0) {
    const supabase = await createClient();
    const subjectIds = subjects.map((s) => s.id);
    const { data: topicRows } = await supabase
      .from("questions")
      .select("subject_id, tos_topic")
      .in("subject_id", subjectIds)
      .eq("bank_scope", "public_bank")
      .eq("status", "published")
      .not("tos_topic", "is", null);

    const topicSets = new Map<string, Set<string>>();
    for (const row of topicRows ?? []) {
      const topic = row.tos_topic?.trim();
      if (!topic) continue;
      if (!topicSets.has(row.subject_id)) {
        topicSets.set(row.subject_id, new Set());
      }
      topicSets.get(row.subject_id)?.add(topic);
    }

    for (const [subjId, set] of topicSets.entries()) {
      topicsBySubject[subjId] = Array.from(set).sort();
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#0B0D12]">
      <AppNavbar
        email={profile?.email ?? "examinee@tasa.local"}
        fullName={profile?.full_name ?? null}
        role={profile?.role ?? "examinee"}
      />

      <main className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Button asChild variant="ghost" size="sm">
            <Link href="/dashboard">
              <ArrowLeft className="h-4 w-4" />
              Back to Dashboard
            </Link>
          </Button>
          <Badge variant="accent">{board.short_name} • Practice Mode</Badge>
        </div>

        <PracticeModeClient
          boardShortName={board.short_name}
          subjects={subjects}
          topicsBySubject={topicsBySubject}
          initialSubjectCode={selectedCode}
        />
      </main>

      <PrcDisclaimer variant="footer" />
    </div>
  );
}
