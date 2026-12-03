import Link from "next/link";
import { Lock, ArrowLeft, CheckCircle2, Clock, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface LockedSessionViewProps {
  attemptId: string;
  sessionId: string;
  examCode: string | null;
  bookletSet: string;
  subjectCode: string;
  subjectName: string;
  status: "submitted" | "timed_out";
  correctItems: number;
  totalItems: number;
  scorePercentage: number | null;
  tabSwitches: number;
  fullscreenExits: number;
  submittedAt: string | null;
}

export function LockedSessionView({
  attemptId,
  sessionId,
  examCode,
  bookletSet,
  subjectCode,
  subjectName,
  status,
  correctItems,
  totalItems,
  scorePercentage,
  tabSwitches,
  fullscreenExits,
  submittedAt,
}: LockedSessionViewProps) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#0B0D12] px-4 py-12">
      <Card className="w-full max-w-xl border-white/10 bg-[#13161F]">
        <CardHeader className="border-b border-white/[0.06]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge variant="muted" className="gap-1.5 font-mono">
              <Lock className="h-3 w-3 text-[#7FD1B8]" />
              Subject Locked ({status === "timed_out" ? "Timed Out" : "Submitted"})
            </Badge>
            <span className="font-mono text-xs text-[#9AA3B2]">
              {examCode || "EXAM"} &bull; {bookletSet}
            </span>
          </div>
          <CardTitle className="pt-2 text-xl">
            {subjectCode} — {subjectName}
          </CardTitle>
          <CardDescription>
            This answer sheet has been finalized and permanently locked.
            Submitted sessions cannot be reopened or altered.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5 pt-6">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-white/[0.06] bg-[#181C26] p-4">
              <p className="text-[11px] uppercase tracking-wider text-[#9AA3B2]">
                Preliminary Score
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#F3F5F8] tabular-nums">
                {scorePercentage !== null
                  ? `${Number(scorePercentage).toFixed(2)}%`
                  : "—"}
              </p>
            </div>

            <div className="rounded-lg border border-white/[0.06] bg-[#181C26] p-4">
              <p className="text-[11px] uppercase tracking-wider text-[#9AA3B2]">
                Correct Items
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#F3F5F8] tabular-nums">
                {correctItems} / {totalItems}
              </p>
            </div>

            <div className="rounded-lg border border-white/[0.06] bg-[#181C26] p-4">
              <p className="text-[11px] uppercase tracking-wider text-[#9AA3B2]">
                Proctor Events
              </p>
              <p className="mt-1 font-mono text-sm font-medium text-[#9AA3B2] tabular-nums">
                {tabSwitches} tab switch{tabSwitches === 1 ? "" : "es"}
                <br />
                {fullscreenExits} fullscreen exit
                {fullscreenExits === 1 ? "" : "s"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/[0.06] bg-[#181C26] px-4 py-3 text-xs text-[#9AA3B2]">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#2E8B6E]" />
              {submittedAt
                ? `Submitted at ${new Date(submittedAt).toLocaleString()}`
                : "Submission recorded"}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#A8C6E8]">
              <Clock className="h-3.5 w-3.5" />
              Diagnostic slip &amp; review ready
            </span>
          </div>

          {tabSwitches > 0 ? (
            <div className="flex items-start gap-2.5 rounded-lg border border-[#B5893D]/40 bg-[#B5893D]/10 px-4 py-3 text-xs text-[#EEDBB3]">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Proctor log recorded {tabSwitches} focus/tab switch event
                {tabSwitches === 1 ? "" : "s"} during this sitting.
              </span>
            </div>
          ) : null}

          <div className="flex flex-wrap justify-end gap-2.5 pt-2">
            <Button asChild variant="secondary">
              <Link href={`/exam/${attemptId}/results`}>
                View Rating Slip
              </Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href={`/exam/${attemptId}/${sessionId}/review`}>
                Review Rationalizations
              </Link>
            </Button>
            <Button asChild>
              <Link href={`/exam/${attemptId}`}>
                <ArrowLeft className="h-4 w-4" />
                Attempt Hub
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
