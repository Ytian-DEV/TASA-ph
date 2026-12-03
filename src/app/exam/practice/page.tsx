import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, BookOpen, Info } from "lucide-react";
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
        <div className="flex items-center justify-between gap-4">
          <Button asChild variant="ghost" size="sm">
            <Link href="/dashboard">
              <ArrowLeft className="h-4 w-4" />
              Back to Dashboard
            </Link>
          </Button>
          <Badge variant="accent">{board.short_name} • Subject Practice</Badge>
        </div>

        <Alert variant="info">
          <Info className="h-4 w-4" />
          <AlertTitle>Focused Subject Practice Runner — Sprint 2 (v0.2)</AlertTitle>
          <AlertDescription>
            Below is the live {board.short_name} subject catalog and current
            published question counts. The interactive timed practice runner and
            rationalization review unlock in Sprint 2.
          </AlertDescription>
        </Alert>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {subjects.map((subject) => {
            const isSelected = selectedCode === subject.code;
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
                  <Button size="sm" variant="secondary" disabled>
                    <BookOpen className="h-3.5 w-3.5" />
                    Sprint 2
                  </Button>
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
