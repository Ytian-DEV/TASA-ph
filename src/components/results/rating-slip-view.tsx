"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Printer,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  BookOpen,
} from "lucide-react";
import type { AnalyticsAnswerInput } from "@/lib/exam/analytics";
import { PRC_DISCLAIMER } from "@/lib/constants/agle";
import type { AttemptVerdict } from "@/types/database";
import {
  ResultsAnalyticsCharts,
  type SubjectPerformanceDatum,
} from "./results-analytics-charts";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export interface RatingSlipSessionRow {
  sessionId: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  examDay: number;
  sessionBlock: "AM" | "PM";
  weightPercentage: number;
  correctItems: number;
  totalItems: number;
  scorePercentage: number;
  tabSwitches: number;
  fullscreenExits: number;
  submittedAt: string | null;
}

interface RatingSlipViewProps {
  attemptId: string;
  boardName: string;
  boardShortName: string;
  boardLegalBasis: string;
  passingGwa: number;
  minSubjectFloor: number;
  examineeName: string;
  examCode: string;
  bookletSet: string;
  mode: "full_simulation" | "subject_practice";
  isAttemptCompleted: boolean;
  completedAt: string | null;
  computedGwa: number;
  lowestSubjectScore: number;
  verdict: AttemptVerdict;
  sessions: RatingSlipSessionRow[];
  answers: AnalyticsAnswerInput[];
}

export function RatingSlipView({
  attemptId,
  boardName,
  boardShortName,
  boardLegalBasis,
  passingGwa,
  minSubjectFloor,
  examineeName,
  examCode,
  bookletSet,
  mode,
  isAttemptCompleted,
  completedAt,
  computedGwa,
  lowestSubjectScore,
  verdict,
  sessions,
  answers,
}: RatingSlipViewProps) {
  const belowFloorSubjects = sessions.filter(
    (s) => s.scorePercentage < minSubjectFloor
  );
  const gwaGap = Number((passingGwa - computedGwa).toFixed(2));

  const normalizedVerdict =
    verdict === "passed"
      ? "PASSED"
      : verdict === "failed_floor"
        ? "CONDITIONAL"
        : verdict === "failed_gwa" || verdict === "failed_both"
          ? "FAILED"
          : verdict;

  const chartSubjects: SubjectPerformanceDatum[] = sessions.map((s) => ({
    sessionId: s.sessionId,
    subjectCode: s.subjectCode,
    subjectName: s.subjectName,
    scorePercentage: s.scorePercentage,
    weightPercentage: s.weightPercentage,
  }));

  return (
    <div className="print-sheet mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      {/* Top Action Toolbar (Hidden in Print) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="ghost" size="sm">
            <Link href={`/exam/${attemptId}`}>
              <ArrowLeft className="h-4 w-4" />
              Attempt Hub
            </Link>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link href="/dashboard">Dashboard</Link>
          </Button>
        </div>

        <Button
          type="button"
          variant="default"
          size="sm"
          onClick={() => window.print()}
        >
          <Printer className="h-4 w-4" />
          Print / Save Rating Slip
        </Button>
      </div>

      {/* Official-Style Diagnostic Rating Slip */}
      <Card className="print-card border-white/10 bg-[#13161F]">
        <CardHeader className="border-b border-white/[0.08]">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="accent">{boardShortName}</Badge>
                <Badge variant="muted">{boardLegalBasis}</Badge>
                <Badge variant="muted">
                  {mode === "full_simulation"
                    ? "Full Board Simulation"
                    : "Single Subject Drill"}
                </Badge>
              </div>
              <CardTitle className="pt-1 text-2xl font-semibold tracking-tight">
                Diagnostic Board Rating Slip
              </CardTitle>
              <CardDescription>{boardName}</CardDescription>
            </div>

            <div className="flex flex-col items-start gap-1.5 sm:items-end">
              <Badge
                variant={
                  normalizedVerdict === "PASSED"
                    ? "success"
                    : normalizedVerdict === "CONDITIONAL"
                      ? "warning"
                      : "destructive"
                }
                className="px-3 py-1 font-mono text-sm font-semibold"
              >
                {normalizedVerdict}
              </Badge>
              <span className="font-mono text-xs text-[#9AA3B2]">
                {isAttemptCompleted ? "Finalized" : "Preliminary (Partial)"}
              </span>
            </div>
          </div>

          {/* Examinee Metadata Grid */}
          <div className="print-muted mt-4 grid gap-3 rounded-lg border border-white/[0.08] bg-[#181C26] p-4 text-xs sm:grid-cols-4">
            <div>
              <p className="uppercase tracking-wider text-[#646E80]">
                Examinee Name
              </p>
              <p className="mt-1 font-medium text-[#F3F5F8]">{examineeName}</p>
            </div>
            <div>
              <p className="uppercase tracking-wider text-[#646E80]">
                Exam Code / Set
              </p>
              <p className="mt-1 font-mono text-[#F3F5F8]">
                {examCode} &bull; {bookletSet}
              </p>
            </div>
            <div>
              <p className="uppercase tracking-wider text-[#646E80]">
                Weighted Average (GWA)
              </p>
              <p className="mt-1 font-mono text-base font-semibold text-[#F3F5F8] tabular-nums">
                {computedGwa.toFixed(2)}%
              </p>
            </div>
            <div>
              <p className="uppercase tracking-wider text-[#646E80]">
                Completion Date
              </p>
              <p className="mt-1 font-mono text-[#F3F5F8]">
                {completedAt
                  ? new Date(completedAt).toLocaleDateString()
                  : new Date().toLocaleDateString()}
              </p>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-6 pt-6">
          {/* Dynamic Verdict / Conditional Explanation Box */}
          {normalizedVerdict === "PASSED" ? (
            <div className="print-muted flex items-start gap-3 rounded-lg border border-[#2E8B6E]/40 bg-[#2E8B6E]/10 px-4 py-3 text-xs leading-relaxed text-[#C6EDE0]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2E8B6E]" />
              <div>
                <p className="font-semibold">
                  Passed RA 12215 Threshold Requirements
                </p>
                <p className="mt-0.5">
                  Your General Weighted Average of{" "}
                  <strong className="font-mono">{computedGwa.toFixed(2)}%</strong>{" "}
                  meets the {passingGwa.toFixed(2)}% passing standard, and your
                  lowest subject rating (
                  <strong className="font-mono">
                    {lowestSubjectScore.toFixed(2)}%
                  </strong>
                  ) clears the {minSubjectFloor.toFixed(2)}% minimum floor.
                </p>
              </div>
            </div>
          ) : normalizedVerdict === "CONDITIONAL" ? (
            <div className="print-muted flex items-start gap-3 rounded-lg border border-[#B5893D]/40 bg-[#B5893D]/10 px-4 py-3 text-xs leading-relaxed text-[#EEDBB3]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B5893D]" />
              <div>
                <p className="font-semibold">
                  Conditional Rating — Subject Floor Deficiency
                </p>
                <p className="mt-0.5">
                  Although your GWA of{" "}
                  <strong className="font-mono">{computedGwa.toFixed(2)}%</strong>{" "}
                  reached {passingGwa.toFixed(2)}%, the following subject(s)
                  scored below the mandatory {minSubjectFloor.toFixed(2)}% floor
                  and must be retaken:{" "}
                  <strong className="text-[#F3F5F8]">
                    {belowFloorSubjects
                      .map(
                        (s) =>
                          `${s.subjectName} (${s.scorePercentage.toFixed(2)}%)`
                      )
                      .join(", ")}
                  </strong>
                  .
                </p>
              </div>
            </div>
          ) : (
            <div className="print-muted flex items-start gap-3 rounded-lg border border-[#B84A4A]/40 bg-[#B84A4A]/10 px-4 py-3 text-xs leading-relaxed text-[#F1C4C4]">
              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B84A4A]" />
              <div>
                <p className="font-semibold">
                  Did Not Meet Passing Threshold (Failed)
                </p>
                <p className="mt-0.5">
                  Your weighted average of{" "}
                  <strong className="font-mono">{computedGwa.toFixed(2)}%</strong>{" "}
                  is{" "}
                  <strong className="font-mono">
                    {Math.max(0, gwaGap).toFixed(2)} percentage points
                  </strong>{" "}
                  short of the {passingGwa.toFixed(2)}% passing GWA
                  {belowFloorSubjects.length > 0
                    ? `, with ${belowFloorSubjects.length} subject(s) also below the ${minSubjectFloor.toFixed(2)}% floor (${belowFloorSubjects.map((s) => s.subjectCode).join(", ")})`
                    : ""}
                  .
                </p>
              </div>
            </div>
          )}

          {/* Per-Subject Breakdown Table */}
          <div className="rounded-xl border border-white/[0.08] overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Subject</TableHead>
                  <TableHead className="text-right">Weight</TableHead>
                  <TableHead className="text-right">Raw Score</TableHead>
                  <TableHead className="text-right">Rating</TableHead>
                  <TableHead>Floor (&ge;{minSubjectFloor.toFixed(0)}%)</TableHead>
                  <TableHead>Proctor Integrity</TableHead>
                  <TableHead className="no-print text-right">Review</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sessions.map((row) => {
                  const passedFloor = row.scorePercentage >= minSubjectFloor;
                  return (
                    <TableRow key={row.sessionId}>
                      <TableCell>
                        <div className="font-mono text-[11px] text-[#A8C6E8]">
                          Day {row.examDay} {row.sessionBlock} &bull;{" "}
                          {row.subjectCode}
                        </div>
                        <div className="font-medium text-[#F3F5F8]">
                          {row.subjectName}
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums text-[#9AA3B2]">
                        {row.weightPercentage.toFixed(2)}%
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums">
                        {row.correctItems} / {row.totalItems}
                      </TableCell>
                      <TableCell className="text-right font-mono font-semibold tabular-nums">
                        {row.scorePercentage.toFixed(2)}%
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={passedFloor ? "success" : "destructive"}
                          className="font-mono text-[11px]"
                        >
                          {passedFloor ? "PASS" : "BELOW FLOOR"}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs text-[#9AA3B2] tabular-nums">
                        {row.tabSwitches} tab &bull; {row.fullscreenExits} fs
                      </TableCell>
                      <TableCell className="no-print text-right">
                        <Button asChild size="sm" variant="secondary">
                          <Link
                            href={`/exam/${attemptId}/${row.sessionId}/review`}
                          >
                            <BookOpen className="h-3.5 w-3.5" />
                            Review
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Recharts Analytics & Pacing Breakdown (Hidden in Print for clean 1-page slip) */}
      <ResultsAnalyticsCharts
        subjects={chartSubjects}
        answers={answers}
        passingGwa={passingGwa}
        minSubjectFloor={minSubjectFloor}
      />

      {/* Mandatory PRC Disclaimer (Visible on screen AND printed PDF) */}
      <div className="print-card print-muted rounded-xl border border-white/[0.08] bg-[#13161F] px-4 py-3 text-xs leading-relaxed text-[#9AA3B2]">
        <strong className="text-[#F3F5F8]">Disclaimer:</strong>{" "}
        {PRC_DISCLAIMER}
      </div>
    </div>
  );
}
