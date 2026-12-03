import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedProfile } from "@/lib/auth/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { AppNavbar } from "@/components/layout/app-navbar";
import { PrcDisclaimer } from "@/components/layout/prc-disclaimer";
import {
  AttemptHubClient,
  type HubSessionItem,
} from "@/components/exam/attempt-hub-client";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function AttemptHubPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  if (!isSupabaseConfigured()) {
    redirect("/dashboard");
  }

  const { attemptId } = await params;
  const { userId, profile } = await getAuthenticatedProfile();

  if (!userId) {
    redirect(`/login?next=/exam/${attemptId}`);
  }

  const supabase = await createClient();

  const { data: attempt } = await supabase
    .from("exam_attempts")
    .select("*")
    .eq("id", attemptId)
    .eq("user_id", userId)
    .maybeSingle();

  if (!attempt) {
    redirect("/dashboard");
  }

  const [{ data: board }, { data: sessionRows }, { data: subjectRows }] =
    await Promise.all([
      supabase
        .from("exam_boards")
        .select("*")
        .eq("id", attempt.board_id)
        .maybeSingle(),
      supabase
        .from("subject_sessions")
        .select("*")
        .eq("attempt_id", attempt.id)
        .eq("user_id", userId),
      supabase
        .from("subjects")
        .select("*")
        .eq("board_id", attempt.board_id)
        .order("display_order", { ascending: true }),
    ]);

  const subjectMap = new Map(
    (subjectRows ?? []).map((s) => [s.id, s])
  );

  const hubSessions: HubSessionItem[] = [...(sessionRows ?? [])]
    .sort((a, b) => {
      const orderA = subjectMap.get(a.subject_id)?.display_order ?? 999;
      const orderB = subjectMap.get(b.subject_id)?.display_order ?? 999;
      return orderA - orderB;
    })
    .map((session) => {
      const subj = subjectMap.get(session.subject_id);
      if (!subj) return null;
      return {
        id: session.id,
        subjectId: session.subject_id,
        subjectCode: subj.code,
        subjectName: subj.name,
        examDay: subj.exam_day,
        sessionBlock: subj.session_block,
        weightPercentage: Number(subj.weight_percentage),
        status: session.status,
        totalItems: session.total_items,
        correctItems: session.correct_items,
        scorePercentage: session.score_percentage,
        remainingSeconds: session.remaining_seconds,
        tabSwitches: session.tab_switches,
        submittedAt: session.submitted_at,
      };
    })
    .filter((item): item is HubSessionItem => item !== null);

  return (
    <div className="flex min-h-screen flex-col bg-[#0B0D12]">
      <AppNavbar
        email={profile?.email ?? "examinee@tasa.local"}
        fullName={profile?.full_name ?? null}
        role={profile?.role ?? "examinee"}
      />

      <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-4 py-8 sm:px-6">
        <div className="flex items-center justify-between">
          <Button asChild variant="ghost" size="sm">
            <Link href="/dashboard">
              <ArrowLeft className="h-4 w-4" />
              Back to Dashboard
            </Link>
          </Button>
        </div>

        <AttemptHubClient
          attemptId={attempt.id}
          boardShortName={board?.short_name ?? "AgLE / LEA"}
          boardLegalBasis={board?.legal_basis ?? "RA 12215"}
          passingGwa={Number(board?.passing_gwa ?? 75)}
          minSubjectFloor={Number(board?.min_subject_floor ?? 50)}
          examineeName={
            attempt.examinee_name ||
            profile?.full_name ||
            profile?.email ||
            "Examinee"
          }
          examCode={attempt.exam_code || "AGLE"}
          bookletSet={attempt.booklet_set}
          mode={attempt.mode}
          attemptStatus={attempt.status}
          computedGwa={attempt.computed_gwa}
          lowestSubjectScore={attempt.lowest_subject_score}
          verdict={attempt.verdict}
          sessions={hubSessions}
        />
      </main>

      <PrcDisclaimer variant="footer" />
    </div>
  );
}
