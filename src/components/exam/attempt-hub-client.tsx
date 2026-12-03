"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Lock,
  Play,
  Clock,
  Loader2,
  ArrowRight,
  Award,
} from "lucide-react";
import { formatClock } from "@/lib/exam/grading";
import type { AttemptVerdict, SubjectSessionStatus } from "@/types/database";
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

export interface HubSessionItem {
  id: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  examDay: number;
  sessionBlock: "AM" | "PM";
  weightPercentage: number;
  status: SubjectSessionStatus;
  totalItems: number;
  correctItems: number;
  scorePercentage: number | null;
  remainingSeconds: number;
  tabSwitches: number;
  submittedAt: string | null;
}

interface AttemptHubClientProps {
  attemptId: string;
  boardShortName: string;
  boardLegalBasis: string;
  passingGwa: number;
  minSubjectFloor: number;
  examineeName: string;
  examCode: string;
  bookletSet: string;
  mode: "full_simulation" | "subject_practice";
  attemptStatus: string;
  computedGwa: number | null;
  lowestSubjectScore: number | null;
  verdict: AttemptVerdict | null;
  sessions: HubSessionItem[];
}

export function AttemptHubClient({
  attemptId,
  boardShortName,
  boardLegalBasis,
  passingGwa,
  minSubjectFloor,
  examineeName,
  examCode,
  bookletSet,
  mode,
  attemptStatus,
  computedGwa,
  lowestSubjectScore,
  verdict,
  sessions,
}: AttemptHubClientProps) {
  const router = useRouter();
  const [startingSessionId, setStartingSessionId] = useState<string | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  const hasActiveSession = sessions.some((s) => s.status === "in_progress");
  const nextPendingSession = sessions.find((s) => s.status === "pending");

  async function handleStartPendingSession(sessionId: string) {
    setError(null);
    setStartingSessionId(sessionId);
    try {
      const res = await fetch(`/api/exam/sessions/${sessionId}/start`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to begin subject session.");
        setStartingSessionId(null);
        return;
      }

      router.push(`/exam/${attemptId}/${sessionId}`);
    } catch {
      setError("Network error while initializing subject session.");
      setStartingSessionId(null);
    }
  }

  return (
    <div className="space-y-6">
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Unable to Start Subject</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {/* Attempt Header & Preliminary Rating Card */}
      <Card>
        <CardHeader className="border-b border-white/[0.06]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="accent">{boardShortName}</Badge>
              <Badge variant="muted" className="font-mono">
                {examCode} &bull; {bookletSet}
              </Badge>
              <Badge variant="muted">
                {mode === "full_simulation"
                  ? "Full Board Simulation"
                  : "Single Subject Drill"}
              </Badge>
            </div>
            {attemptStatus === "completed" && verdict ? (
              <Badge
                variant={
                  verdict === "PASSED" || verdict === "passed"
                    ? "success"
                    : verdict === "CONDITIONAL" || verdict === "failed_floor"
                      ? "warning"
                      : "destructive"
                }
                className="font-mono"
              >
                {verdict.toUpperCase()}
              </Badge>
            ) : (
              <Badge variant="accent">IN PROGRESS</Badge>
            )}
          </div>

          <CardTitle className="pt-2 text-2xl">
            Examination Hub — {examineeName}
          </CardTitle>
          <CardDescription>
            {boardLegalBasis} &bull; Passing GWA &ge; {passingGwa.toFixed(2)}%
            &bull; Minimum Subject Floor &ge; {minSubjectFloor.toFixed(2)}%
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-6">
          {attemptStatus === "completed" ? (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-lg border border-white/[0.06] bg-[#181C26] p-4">
                  <p className="text-xs uppercase tracking-wider text-[#9AA3B2]">
                    {mode === "full_simulation"
                      ? "Weighted Average (GWA)"
                      : "Session Rating"}
                  </p>
                  <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">
                    {computedGwa !== null
                      ? `${Number(computedGwa).toFixed(2)}%`
                      : "—"}
                  </p>
                </div>

                <div className="rounded-lg border border-white/[0.06] bg-[#181C26] p-4">
                  <p className="text-xs uppercase tracking-wider text-[#9AA3B2]">
                    Lowest Subject Score
                  </p>
                  <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">
                    {lowestSubjectScore !== null
                      ? `${Number(lowestSubjectScore).toFixed(2)}%`
                      : "—"}
                  </p>
                </div>

                <div className="rounded-lg border border-white/[0.06] bg-[#181C26] p-4">
                  <p className="text-xs uppercase tracking-wider text-[#9AA3B2]">
                    Preliminary Verdict
                  </p>
                  <p className="mt-1 font-mono text-2xl font-semibold">
                    {verdict ?? "—"}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#2E8B6E]/40 bg-[#2E8B6E]/10 px-4 py-3 text-xs text-[#C6EDE0]">
                <div className="flex items-center gap-2.5">
                  <Award className="h-4 w-4 shrink-0 text-[#7FD1B8]" />
                  <span>
                    All subject sessions are locked and graded. Open your
                    Diagnostic Rating Slip for pacing charts, TOS mastery, and
                    printable export.
                  </span>
                </div>
                <Button asChild size="sm">
                  <Link href={`/exam/${attemptId}/results`}>
                    View Diagnostic Rating Slip
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/[0.06] bg-[#181C26] px-4 py-3 text-xs text-[#9AA3B2]">
              <span>
                Complete each subject sitting sequentially. Submitted subjects
                lock permanently once finalized.
              </span>
              <div className="flex items-center gap-3">
                <span className="font-mono tabular-nums text-[#F3F5F8]">
                  {
                    sessions.filter(
                      (s) => s.status === "submitted" || s.status === "timed_out"
                    ).length
                  }{" "}
                  / {sessions.length} Completed
                </span>
                {sessions.some(
                  (s) => s.status === "submitted" || s.status === "timed_out"
                ) ? (
                  <Button asChild size="sm" variant="secondary">
                    <Link href={`/exam/${attemptId}/results`}>
                      Preliminary Rating Slip
                    </Link>
                  </Button>
                ) : null}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Subject Sessions Grid */}
      <div className="grid gap-4 md:grid-cols-2">
        {sessions.map((session) => {
          const isLocked =
            session.status === "submitted" || session.status === "timed_out";
          const isInProgress = session.status === "in_progress";
          const isNextUp =
            !hasActiveSession && nextPendingSession?.id === session.id;

          return (
            <Card
              key={session.id}
              className={
                isInProgress
                  ? "border-[#3B6EA5] bg-[#13161F]"
                  : "border-white/[0.08] bg-[#13161F]"
              }
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-medium text-[#A8C6E8]">
                    Day {session.examDay} {session.sessionBlock} &bull;{" "}
                    {session.subjectCode}
                  </span>

                  {isLocked ? (
                    <Badge variant="success" className="gap-1 font-mono">
                      <Lock className="h-3 w-3" />
                      {session.status === "timed_out" ? "Timed Out" : "Submitted"}
                    </Badge>
                  ) : isInProgress ? (
                    <Badge variant="accent" className="font-mono">
                      In Progress
                    </Badge>
                  ) : (
                    <Badge variant="muted" className="font-mono">
                      Pending
                    </Badge>
                  )}
                </div>

                <CardTitle className="pt-1 text-base">
                  {session.subjectName}
                </CardTitle>
                <CardDescription className="font-mono text-xs tabular-nums">
                  Weight: {session.weightPercentage.toFixed(2)}% &bull;{" "}
                  {session.totalItems} items
                </CardDescription>
              </CardHeader>

              <CardContent className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-4 text-xs">
                {isLocked ? (
                  <>
                    <div className="flex items-center gap-3 font-mono tabular-nums">
                      <span className="inline-flex items-center gap-1 text-[#7FD1B8]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {session.scorePercentage !== null
                          ? `${Number(session.scorePercentage).toFixed(2)}%`
                          : "—"}
                      </span>
                      <span className="text-[#9AA3B2]">
                        ({session.correctItems}/{session.totalItems})
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button asChild size="sm" variant="secondary">
                        <Link href={`/exam/${attemptId}/${session.id}/review`}>
                          Review Items
                        </Link>
                      </Button>
                      <Button asChild size="sm" variant="ghost">
                        <Link href={`/exam/${attemptId}/${session.id}`}>
                          Summary
                        </Link>
                      </Button>
                    </div>
                  </>
                ) : isInProgress ? (
                  <>
                    <span className="inline-flex items-center gap-1.5 font-mono text-[#A8C6E8] tabular-nums">
                      <Clock className="h-3.5 w-3.5" />
                      {formatClock(session.remainingSeconds)} left
                    </span>
                    <Button asChild size="sm">
                      <Link href={`/exam/${attemptId}/${session.id}`}>
                        Resume Sitting
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  </>
                ) : (
                  <>
                    <span className="font-mono text-[#646E80] tabular-nums">
                      {isNextUp
                        ? "Ready to begin"
                        : "Waiting for previous subject"}
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant={isNextUp ? "default" : "secondary"}
                      disabled={!isNextUp || startingSessionId !== null}
                      onClick={() => handleStartPendingSession(session.id)}
                    >
                      {startingSessionId === session.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Play className="h-3.5 w-3.5" />
                      )}
                      {startingSessionId === session.id
                        ? "Starting..."
                        : "Begin Subject"}
                    </Button>
                  </>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
