import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Play } from "lucide-react";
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

  return (
    <div className="flex min-h-screen flex-col bg-[#0B0D12]">
      <AppNavbar
        email={profile?.email ?? "examinee@tasa.local"}
        fullName={profile?.full_name ?? null}
        role={profile?.role ?? "examinee"}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Button asChild variant="ghost" size="sm">
            <Link href="/dashboard">
              <ArrowLeft className="h-4 w-4" />
              Back to Dashboard
            </Link>
          </Button>
          <Badge variant="accent">{board.short_name} • Subject Drills</Badge>
        </div>

        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            Single Subject Timed Drills
          </h1>
          <p className="text-sm text-[#9AA3B2]">
            Select any {board.short_name} subject to configure a 10, 25, 50, or
            100-item timed practice sitting with OMR drawer and toolkits.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {subjects.map((subject) => {
            const isSelected = selectedCode === subject.code;
            const hasQuestions = subject.published_question_count > 0;
            return (
              <Card
                key={subject.id}
                className={
                  isSelected
                    ? "border-[#3B6EA5] bg-[#13161F]"
                    : "border-white/[0.08] bg-[#13161F]"
                }
              >
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <Badge variant="muted" className="font-mono">
                      Day {subject.exam_day} {subject.session_block}
                    </Badge>
                    <span className="font-mono text-xs text-[#A8C6E8] tabular-nums">
                      {subject.published_question_count} published
                    </span>
                  </div>
                  <CardTitle className="pt-2 text-base">{subject.name}</CardTitle>
                  <CardDescription className="text-xs">
                    {subject.description}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex items-center justify-between border-t border-white/[0.06] pt-4 text-xs text-[#9AA3B2]">
                  <span className="font-mono tabular-nums">
                    {subject.item_count} items &bull;{" "}
                    {formatMinutesAsHours(subject.duration_minutes)}
                  </span>
                  {hasQuestions ? (
                    <Button asChild size="sm">
                      <Link
                        href={`/exam/admission?mode=practice&subject=${subject.code}`}
                      >
                        <Play className="h-3.5 w-3.5" />
                        Start Drill
                      </Link>
                    </Button>
                  ) : (
                    <Button size="sm" variant="secondary" disabled>
                      No Items
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </main>

      <PrcDisclaimer variant="footer" />
    </div>
  );
}
