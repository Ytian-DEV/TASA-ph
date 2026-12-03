"use client";

import { useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
} from "recharts";
import { Clock, Flag, Gauge, Target } from "lucide-react";
import {
  buildPacingAnalytics,
  formatDurationShort,
  type AnalyticsAnswerInput,
} from "@/lib/exam/analytics";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export interface SubjectPerformanceDatum {
  sessionId: string;
  subjectCode: string;
  subjectName: string;
  scorePercentage: number;
  weightPercentage: number;
}

interface ResultsAnalyticsChartsProps {
  subjects: SubjectPerformanceDatum[];
  answers: AnalyticsAnswerInput[];
  passingGwa: number;
  minSubjectFloor: number;
}

interface TooltipPayloadEntry {
  name?: string;
  value?: number;
  payload?: Record<string, unknown>;
}

function SubjectChartTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TooltipPayloadEntry[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload as SubjectPerformanceDatum | undefined;
  if (!row) return null;

  return (
    <div className="rounded-lg border border-white/12 bg-[#13161F] px-3 py-2 text-xs shadow-xl">
      <p className="font-semibold text-[#F3F5F8]">{row.subjectName}</p>
      <p className="mt-1 font-mono text-[#A8C6E8] tabular-nums">
        Rating: {row.scorePercentage.toFixed(2)}%
      </p>
      <p className="font-mono text-[#9AA3B2] tabular-nums">
        Weight: {row.weightPercentage.toFixed(2)}%
      </p>
    </div>
  );
}

function PacingChartTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TooltipPayloadEntry[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload as
    | {
        itemLabel?: string;
        subjectCode?: string;
        timeSpentSec?: number;
        outcome?: string;
        tosTopic?: string | null;
      }
    | undefined;
  if (!row) return null;

  return (
    <div className="max-w-xs rounded-lg border border-white/12 bg-[#13161F] px-3 py-2 text-xs shadow-xl">
      <p className="font-mono font-semibold text-[#F3F5F8]">
        {row.subjectCode} • {row.itemLabel}
      </p>
      <p className="mt-1 font-mono text-[#A8C6E8] tabular-nums">
        Time Spent: {formatDurationShort(row.timeSpentSec ?? 0)}
      </p>
      <p className="text-[#9AA3B2]">Outcome: {row.outcome}</p>
      {row.tosTopic ? (
        <p className="mt-0.5 truncate text-[#646E80]">{row.tosTopic}</p>
      ) : null}
    </div>
  );
}

export function ResultsAnalyticsCharts({
  subjects,
  answers,
  passingGwa,
  minSubjectFloor,
}: ResultsAnalyticsChartsProps) {
  const [pacingSubjectFilter, setPacingSubjectFilter] = useState<string>("all");

  const filteredAnswers = useMemo(() => {
    if (pacingSubjectFilter === "all") return answers;
    return answers.filter((a) => a.subjectCode === pacingSubjectFilter);
  }, [answers, pacingSubjectFilter]);

  const pacing = useMemo(
    () => buildPacingAnalytics(filteredAnswers),
    [filteredAnswers]
  );

  const pacingChartData = useMemo(
    () =>
      filteredAnswers.map((item) => ({
        itemLabel: `#${item.itemNumber}`,
        subjectCode: item.subjectCode,
        timeSpentSec: item.timeSpentSec,
        outcome:
          item.selectedOption === null
            ? "Unanswered"
            : item.isCorrect
              ? "Correct"
              : "Incorrect",
        tosTopic: item.tosTopic,
        fillColor:
          item.selectedOption === null
            ? "#646E80"
            : item.isCorrect
              ? "#2E8B6E"
              : "#B84A4A",
      })),
    [filteredAnswers]
  );

  // Official AgLE pace: 210 mins (12600s) / 100 items = 126s/item
  const targetPaceSec = 126;

  return (
    <div className="space-y-6 no-print">
      {/* Pacing & Integrity KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Gauge className="h-3.5 w-3.5 text-[#A8C6E8]" />
              Average Time / Item
            </CardDescription>
            <CardTitle className="font-mono text-2xl tabular-nums">
              {formatDurationShort(pacing.avgTimeSec)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-[#9AA3B2] tabular-nums">
            Board target pace: {formatDurationShort(targetPaceSec)} / item
            (210m / 100 items)
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[#A8C6E8]" />
              Total Recorded Time
            </CardDescription>
            <CardTitle className="font-mono text-2xl tabular-nums">
              {formatDurationShort(pacing.totalTimeSec)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-[#9AA3B2] tabular-nums">
            Across {pacing.totalItems} graded item
            {pacing.totalItems === 1 ? "" : "s"}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Flag className="h-3.5 w-3.5 text-[#E3C17D]" />
              Flagged Item Accuracy
            </CardDescription>
            <CardTitle className="font-mono text-2xl tabular-nums">
              {pacing.flaggedAccuracyPct !== null
                ? `${pacing.flaggedAccuracyPct.toFixed(1)}%`
                : "No Flags"}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-[#9AA3B2] tabular-nums">
            {pacing.flaggedTotal > 0
              ? `${pacing.flaggedCorrect} of ${pacing.flaggedTotal} flagged items answered correctly`
              : "Use Flag Item during sittings to audit uncertain guesses"}
          </CardContent>
        </Card>
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* 1. Subject Performance vs Floor & Target */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Subject Performance vs. RA 12215 Thresholds
            </CardTitle>
            <CardDescription className="text-xs">
              Dashed reference lines mark the {minSubjectFloor.toFixed(0)}%
              subject floor and {passingGwa.toFixed(0)}% passing GWA target.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={subjects}
                  margin={{ top: 12, right: 12, left: -12, bottom: 8 }}
                >
                  <CartesianGrid
                    stroke="rgba(255,255,255,0.06)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="subjectCode"
                    tick={{ fill: "#9AA3B2", fontSize: 11 }}
                    axisLine={{ stroke: "rgba(255,255,255,0.1)" }}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fill: "#9AA3B2", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    unit="%"
                  />
                  <Tooltip
                    content={<SubjectChartTooltip />}
                    cursor={{ fill: "rgba(255,255,255,0.04)" }}
                  />
                  <ReferenceLine
                    y={minSubjectFloor}
                    stroke="#B5893D"
                    strokeDasharray="4 4"
                  />
                  <ReferenceLine
                    y={passingGwa}
                    stroke="#2E8B6E"
                    strokeDasharray="4 4"
                  />
                  <Bar dataKey="scorePercentage" radius={[4, 4, 0, 0]} maxBarSize={44}>
                    {subjects.map((entry) => {
                      const fill =
                        entry.scorePercentage >= passingGwa
                          ? "#2E8B6E"
                          : entry.scorePercentage >= minSubjectFloor
                            ? "#3B6EA5"
                            : "#B84A4A";
                      return <Cell key={entry.sessionId} fill={fill} />;
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* 2. Pacing Bottleneck Chart */}
        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <CardTitle className="text-base">
                Per-Item Pacing &amp; Accuracy
              </CardTitle>
              <CardDescription className="text-xs">
                Seconds spent per question (Green = Correct, Red = Incorrect,
                Slate = Blank).
              </CardDescription>
            </div>
            {subjects.length > 1 ? (
              <div className="w-40 shrink-0">
                <Select
                  value={pacingSubjectFilter}
                  onValueChange={setPacingSubjectFilter}
                >
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Subjects</SelectItem>
                    {subjects.map((s) => (
                      <SelectItem key={s.sessionId} value={s.subjectCode}>
                        {s.subjectCode}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}
          </CardHeader>
          <CardContent>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={pacingChartData}
                  margin={{ top: 12, right: 12, left: -12, bottom: 8 }}
                >
                  <CartesianGrid
                    stroke="rgba(255,255,255,0.06)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="itemLabel"
                    tick={{ fill: "#9AA3B2", fontSize: 10 }}
                    axisLine={{ stroke: "rgba(255,255,255,0.1)" }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: "#9AA3B2", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    unit="s"
                  />
                  <Tooltip
                    content={<PacingChartTooltip />}
                    cursor={{ fill: "rgba(255,255,255,0.04)" }}
                  />
                  <ReferenceLine
                    y={targetPaceSec}
                    stroke="#3B6EA5"
                    strokeDasharray="4 4"
                  />
                  <Bar dataKey="timeSpentSec" radius={[3, 3, 0, 0]} maxBarSize={28}>
                    {pacingChartData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.fillColor} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Slowest 5 Questions + TOS Topic Mastery Breakdown */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Slowest 5 Questions */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Slowest 5 Questions (Time Bottlenecks)
            </CardTitle>
            <CardDescription className="text-xs">
              Questions consuming the longest dwell time in this sitting.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {pacing.slowestFive.length === 0 ? (
              <p className="text-xs text-[#646E80]">No item timing recorded.</p>
            ) : (
              pacing.slowestFive.map((item) => (
                <div
                  key={item.answerId}
                  className="flex items-start justify-between gap-3 rounded-lg border border-white/[0.06] bg-[#181C26] p-3 text-xs"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="muted" className="font-mono text-[10px]">
                        {item.subjectCode} #{item.itemNumber}
                      </Badge>
                      <Badge
                        variant={
                          item.isCorrect
                            ? "success"
                            : item.selectedOption === null
                              ? "muted"
                              : "destructive"
                        }
                        className="text-[10px]"
                      >
                        {item.isCorrect
                          ? "Correct"
                          : item.selectedOption === null
                            ? "Blank"
                            : "Incorrect"}
                      </Badge>
                      {item.tosTopic ? (
                        <span className="truncate text-[11px] text-[#9AA3B2]">
                          {item.tosTopic}
                        </span>
                      ) : null}
                    </div>
                    <p className="line-clamp-2 text-[#F3F5F8]">{item.stem}</p>
                  </div>
                  <span className="shrink-0 font-mono text-sm font-semibold text-[#E3C17D] tabular-nums">
                    {formatDurationShort(item.timeSpentSec)}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* TOS Topic Mastery Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Target className="h-4 w-4 text-[#A8C6E8]" />
              TOS Topic Mastery Breakdown
            </CardTitle>
            <CardDescription className="text-xs">
              Grouped by Table of Specifications topic, ordered from weakest to
              strongest accuracy.
            </CardDescription>
          </CardHeader>
          <CardContent className="max-h-96 space-y-3 overflow-y-auto pr-1">
            {pacing.tosMastery.length === 0 ? (
              <p className="text-xs text-[#646E80]">No TOS topics recorded.</p>
            ) : (
              pacing.tosMastery.map((topic) => (
                <div
                  key={topic.key}
                  className="space-y-1.5 rounded-lg border border-white/[0.06] bg-[#181C26] p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-mono text-[10px] text-[#A8C6E8]">
                        {topic.subjectCode}
                      </span>
                      <p className="truncate font-medium text-[#F3F5F8]">
                        {topic.tosTopic}
                      </p>
                    </div>
                    <div className="shrink-0 text-right font-mono tabular-nums">
                      <span
                        className={cn(
                          "font-semibold",
                          topic.accuracyPct >= passingGwa
                            ? "text-[#7FD1B8]"
                            : topic.accuracyPct >= minSubjectFloor
                              ? "text-[#A8C6E8]"
                              : "text-[#E69A9A]"
                        )}
                      >
                        {topic.accuracyPct.toFixed(1)}%
                      </span>
                      <span className="ml-1.5 text-[11px] text-[#9AA3B2]">
                        ({topic.correctItems}/{topic.totalItems})
                      </span>
                    </div>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0B0D12]">
                    <div
                      className={cn(
                        "h-full rounded-full",
                        topic.accuracyPct >= passingGwa
                          ? "bg-[#2E8B6E]"
                          : topic.accuracyPct >= minSubjectFloor
                            ? "bg-[#3B6EA5]"
                            : "bg-[#B84A4A]"
                      )}
                      style={{ width: `${Math.min(100, topic.accuracyPct)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
