import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getAuthenticatedProfile } from "@/lib/auth/admin";
import { getActiveBoardOverview } from "@/lib/data/board";
import { AppNavbar } from "@/components/layout/app-navbar";
import { PrcDisclaimer } from "@/components/layout/prc-disclaimer";
import { AdmissionForm } from "@/components/exam/admission-form";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function ExamAdmissionPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; subject?: string }>;
}) {
  const { userId, profile } = await getAuthenticatedProfile();
  const { board, subjects, configured } = await getActiveBoardOverview("AGLE");
  const { mode, subject } = await searchParams;

  if (configured && !userId) {
    redirect("/login?next=/exam/admission");
  }

  const initialMode =
    mode === "practice" ? "subject_practice" : "full_simulation";

  return (
    <div className="flex min-h-screen flex-col bg-[#0B0D12]">
      <AppNavbar
        email={profile?.email ?? "examinee@tasa.local"}
        fullName={profile?.full_name ?? null}
        role={profile?.role ?? "examinee"}
      />

      <main className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-8 sm:px-6">
        <div className="flex items-center justify-between gap-4">
          <Button asChild variant="ghost" size="sm">
            <Link href="/dashboard">
              <ArrowLeft className="h-4 w-4" />
              Back to Dashboard
            </Link>
          </Button>
          <Badge variant="accent">Admission &amp; Briefing</Badge>
        </div>

        <PrcDisclaimer variant="banner" />

        <AdmissionForm
          board={board}
          subjects={subjects}
          defaultName={profile?.full_name || profile?.email || ""}
          initialMode={initialMode}
          initialSubjectCode={subject}
        />
      </main>

      <PrcDisclaimer variant="footer" />
    </div>
  );
}
