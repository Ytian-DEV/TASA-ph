import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Scale,
  Calculator,
  NotebookPen,
  Info,
} from "lucide-react";
import { getAuthenticatedProfile } from "@/lib/auth/admin";
import { getActiveBoardOverview } from "@/lib/data/board";
import { formatMinutesAsHours } from "@/lib/constants/agle";
import { AppNavbar } from "@/components/layout/app-navbar";
import { PrcDisclaimer } from "@/components/layout/prc-disclaimer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function ExamAdmissionPage() {
  const { userId, profile } = await getAuthenticatedProfile();
  const { board, subjects, configured } = await getActiveBoardOverview("AGLE");

  if (configured && !userId) {
    redirect("/login?next=/exam/admission");
  }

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
          <Badge variant="accent">Sprint 2 Admission Preview</Badge>
        </div>

        <PrcDisclaimer variant="banner" />

        <Card>
          <CardHeader className="border-b border-white/[0.06]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge variant="muted">{board.legal_basis}</Badge>
              <span className="font-mono text-xs text-[#9AA3B2]">
                Examinee: {profile?.full_name || profile?.email || "Examinee"}
              </span>
            </div>
            <CardTitle className="pt-2 text-2xl">
              Examination Admission &amp; Briefing — {board.short_name}
            </CardTitle>
            <CardDescription>
              Review the examination structure, passing criteria, and approved
              testing tools before sitting for a timed simulation.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6 pt-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-lg border border-white/[0.06] bg-[#181C26] p-4">
                <div className="flex items-center gap-2 text-xs text-[#9AA3B2]">
                  <Scale className="h-3.5 w-3.5 text-[#A8C6E8]" />
                  Adjudication Standard
                </div>
                <p className="mt-2 font-mono text-sm font-medium tabular-nums">
                  GWA &ge; {Number(board.passing_gwa).toFixed(2)}% &bull; Floor
                  &ge; {Number(board.min_subject_floor).toFixed(2)}%
                </p>
              </div>

              <div className="rounded-lg border border-white/[0.06] bg-[#181C26] p-4">
                <div className="flex items-center gap-2 text-xs text-[#9AA3B2]">
                  <Calendar className="h-3.5 w-3.5 text-[#A8C6E8]" />
                  Multi-Day Format
                </div>
                <p className="mt-2 font-mono text-sm font-medium tabular-nums">
                  {board.total_days} Days &bull; {subjects.length} Subjects
                </p>
              </div>

              <div className="rounded-lg border border-white/[0.06] bg-[#181C26] p-4">
                <div className="flex items-center gap-2 text-xs text-[#9AA3B2]">
                  <Clock className="h-3.5 w-3.5 text-[#A8C6E8]" />
                  Sitting Allocation
                </div>
                <p className="mt-2 font-mono text-sm font-medium tabular-nums">
                  100 items &bull; 210 mins / block
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold">Subject Order &amp; Bank Status</h3>
              <div className="divide-y divide-white/[0.06] rounded-lg border border-white/[0.08] bg-[#181C26]">
                {subjects.map((subject) => (
                  <div
                    key={subject.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-[#A8C6E8]">
                        Day {subject.exam_day} {subject.session_block}
                      </span>
                      <span className="font-medium text-[#F3F5F8]">
                        {subject.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 font-mono text-[#9AA3B2] tabular-nums">
                      <span>{Number(subject.weight_percentage).toFixed(2)}%</span>
                      <span>{formatMinutesAsHours(subject.duration_minutes)}</span>
                      <Badge variant="muted">
                        {subject.published_question_count} published
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs text-[#9AA3B2]">Permitted Toolkits:</span>
              {board.toolkit_config?.scientific_calculator ? (
                <Badge variant="default" className="gap-1.5">
                  <Calculator className="h-3.5 w-3.5" />
                  Scientific Calculator
                </Badge>
              ) : null}
              {board.toolkit_config?.scratchpad ? (
                <Badge variant="default" className="gap-1.5">
                  <NotebookPen className="h-3.5 w-3.5" />
                  Digital Scratchpad
                </Badge>
              ) : null}
            </div>

            <Alert variant="info">
              <Info className="h-4 w-4" />
              <AlertTitle>Timed Exam Runner Arriving in Sprint 2 (v0.2)</AlertTitle>
              <AlertDescription>
                In Sprint 2, clicking Launch Simulation will open the
                distraction-free 210-minute test runner with OMR drawer,
                auto-saved answers, scientific calculator, and scratchpad.
                Admins can load additional published questions via{" "}
                <Link href="/admin" className="underline text-[#F3F5F8]">
                  Admin Studio
                </Link>
                .
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </main>

      <PrcDisclaimer variant="footer" />
    </div>
  );
}
