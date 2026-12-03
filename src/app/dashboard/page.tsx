import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Play,
  BookOpen,
  ShieldCheck,
  Calculator,
  NotebookPen,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { getAuthenticatedProfile } from "@/lib/auth/admin";
import { getActiveBoardOverview } from "@/lib/data/board";
import { formatMinutesAsHours } from "@/lib/constants/agle";
import { AppNavbar } from "@/components/layout/app-navbar";
import { PrcDisclaimer } from "@/components/layout/prc-disclaimer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { userId, profile } = await getAuthenticatedProfile();
  const { board, subjects, configured } = await getActiveBoardOverview("AGLE");

  if (configured && !userId) {
    redirect("/login?next=/dashboard");
  }

  const email = profile?.email ?? "examinee@tasa.local";
  const fullName = profile?.full_name ?? null;
  const role = profile?.role ?? "examinee";

  const totalPublished = subjects.reduce(
    (sum, subject) => sum + subject.published_question_count,
    0
  );
  const days = [1, 2, 3];

  return (
    <div className="flex min-h-screen flex-col bg-[#0B0D12]">
      <AppNavbar email={email} fullName={fullName} role={role} />

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-4 py-8 sm:px-6">
        {/* Active Board Hero Card */}
        <Card className="border-white/10 bg-[#13161F]">
          <CardHeader className="gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="accent">{board.short_name}</Badge>
                <Badge variant="muted">{board.legal_basis}</Badge>
              </div>
              <CardTitle className="text-2xl font-semibold tracking-tight">
                {board.name}
              </CardTitle>
              <CardDescription className="max-w-2xl leading-relaxed">
                {board.description}
              </CardDescription>
            </div>

            <div className="flex flex-wrap gap-2.5 sm:shrink-0">
              <Button asChild>
                <Link href="/exam/admission">
                  <Play className="h-4 w-4" />
                  Start Board Simulation
                </Link>
              </Button>
              <Button asChild variant="secondary">
                <Link href="/exam/practice">
                  <BookOpen className="h-4 w-4" />
                  Subject Practice
                </Link>
              </Button>
              {role === "admin" ? (
                <Button asChild variant="outline">
                  <Link href="/admin">
                    <ShieldCheck className="h-4 w-4 text-[#A8C6E8]" />
                    Admin Studio
                  </Link>
                </Button>
              ) : null}
            </div>
          </CardHeader>

          <CardContent className="grid gap-4 border-t border-white/[0.06] pt-6 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-white/[0.06] bg-[#181C26] p-4">
              <p className="text-xs uppercase tracking-wider text-[#9AA3B2]">
                Passing GWA
              </p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums">
                {Number(board.passing_gwa).toFixed(2)}%
              </p>
            </div>

            <div className="rounded-lg border border-white/[0.06] bg-[#181C26] p-4">
              <p className="text-xs uppercase tracking-wider text-[#9AA3B2]">
                Subject Floor
              </p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums">
                {Number(board.min_subject_floor).toFixed(2)}%
              </p>
            </div>

            <div className="rounded-lg border border-white/[0.06] bg-[#181C26] p-4">
              <p className="text-xs uppercase tracking-wider text-[#9AA3B2]">
                Published Bank
              </p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums">
                {totalPublished} items
              </p>
            </div>

            <div className="rounded-lg border border-white/[0.06] bg-[#181C26] p-4">
              <p className="text-xs uppercase tracking-wider text-[#9AA3B2]">
                Enabled Toolkits
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {board.toolkit_config?.scientific_calculator ? (
                  <Badge variant="default" className="gap-1">
                    <Calculator className="h-3 w-3" />
                    Calculator
                  </Badge>
                ) : null}
                {board.toolkit_config?.scratchpad ? (
                  <Badge variant="default" className="gap-1">
                    <NotebookPen className="h-3 w-3" />
                    Scratchpad
                  </Badge>
                ) : null}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 3-Day 6-Subject Overview */}
        <section className="space-y-4">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">
                3-Day Examination Schedule &amp; Subject Readiness
              </h2>
              <p className="text-sm text-[#9AA3B2]">
                Six subjects weighted equally at 16.67%, scheduled across Morning
                (AM) and Afternoon (PM) blocks.
              </p>
            </div>
            <Badge variant="muted" className="w-fit font-mono tabular-nums">
              {subjects.length} Subjects • 100 items / block
            </Badge>
          </div>

          <div className="space-y-6">
            {days.map((day) => {
              const daySubjects = subjects.filter((s) => s.exam_day === day);
              return (
                <div key={day} className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Badge variant="accent" className="font-mono">
                      Day {day}
                    </Badge>
                    <span className="text-xs text-[#9AA3B2]">
                      Morning &amp; Afternoon Sessions (420 mins total)
                    </span>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    {daySubjects.map((subject) => {
                      const readyForFullExam =
                        subject.published_question_count >= subject.item_count;
                      const hasSampleItems =
                        subject.published_question_count > 0;

                      return (
                        <Card key={subject.id} className="flex flex-col justify-between">
                          <CardHeader className="pb-3">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-xs font-medium text-[#A8C6E8]">
                                {subject.session_block} Session • {subject.code}
                              </span>
                              {readyForFullExam ? (
                                <Badge variant="success" className="gap-1">
                                  <CheckCircle2 className="h-3 w-3" />
                                  Full 100-Item Ready
                                </Badge>
                              ) : hasSampleItems ? (
                                <Badge variant="warning" className="gap-1">
                                  <AlertCircle className="h-3 w-3" />
                                  {subject.published_question_count} /{" "}
                                  {subject.item_count} Published
                                </Badge>
                              ) : (
                                <Badge variant="muted">Awaiting Questions</Badge>
                              )}
                            </div>

                            <CardTitle className="pt-1 text-base">
                              {subject.name}
                            </CardTitle>
                            <CardDescription className="text-xs leading-relaxed">
                              {subject.description}
                            </CardDescription>
                          </CardHeader>

                          <CardContent className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-4 text-xs">
                            <div className="flex flex-wrap items-center gap-4 font-mono text-[#9AA3B2] tabular-nums">
                              <span>
                                Weight:{" "}
                                <strong className="text-[#F3F5F8]">
                                  {Number(subject.weight_percentage).toFixed(2)}%
                                </strong>
                              </span>
                              <span>
                                Target:{" "}
                                <strong className="text-[#F3F5F8]">
                                  {subject.item_count} items
                                </strong>
                              </span>
                              <span>
                                Time:{" "}
                                <strong className="text-[#F3F5F8]">
                                  {formatMinutesAsHours(
                                    subject.duration_minutes
                                  )}
                                </strong>
                              </span>
                            </div>

                            <Button asChild variant="ghost" size="sm">
                              <Link href={`/exam/practice?subject=${subject.code}`}>
                                Practice
                              </Link>
                            </Button>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <PrcDisclaimer variant="footer" />
    </div>
  );
}
