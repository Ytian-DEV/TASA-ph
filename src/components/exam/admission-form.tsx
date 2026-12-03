"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Play,
  RefreshCw,
  ShieldAlert,
  Loader2,
  Calculator,
  NotebookPen,
  CheckSquare,
} from "lucide-react";
import { generateExamCode } from "@/lib/exam/grading";
import { formatMinutesAsHours } from "@/lib/constants/agle";
import type { SubjectWithBankCount } from "@/lib/data/board";
import type { BookletSet, ExamBoardRow } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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

interface AdmissionFormProps {
  board: ExamBoardRow;
  subjects: SubjectWithBankCount[];
  defaultName: string;
  initialMode: "full_simulation" | "subject_practice";
  initialSubjectCode?: string;
}

const ITEM_COUNT_OPTIONS = [10, 25, 50, 100] as const;

export function AdmissionForm({
  board,
  subjects,
  defaultName,
  initialMode,
  initialSubjectCode,
}: AdmissionFormProps) {
  const router = useRouter();

  const initialSubject =
    subjects.find((s) => s.code === initialSubjectCode) ?? subjects[0];

  const [examineeName, setExamineeName] = useState(defaultName);
  const [examCode, setExamCode] = useState(() => generateExamCode(board.code));
  const [mode, setMode] = useState<"full_simulation" | "subject_practice">(
    initialMode
  );
  const [selectedSubjectId, setSelectedSubjectId] = useState(
    initialSubject?.id ?? ""
  );
  const [itemCount, setItemCount] = useState<10 | 25 | 50 | 100>(25);
  const [bookletSet, setBookletSet] = useState<BookletSet>("Set A");

  const [ackFullscreen, setAckFullscreen] = useState(false);
  const [ackTabSwitch, setAckTabSwitch] = useState(false);
  const [ackAutoSubmit, setAckAutoSubmit] = useState(false);
  const [ackSubjectLock, setAckSubjectLock] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedSubject = useMemo(
    () => subjects.find((s) => s.id === selectedSubjectId) ?? subjects[0],
    [subjects, selectedSubjectId]
  );

  const startingSubject =
    mode === "full_simulation" ? subjects[0] : selectedSubject;
  const availablePool = startingSubject?.published_question_count ?? 0;

  const effectiveItemCount =
    mode === "full_simulation"
      ? Math.min(startingSubject?.item_count ?? 100, availablePool)
      : Math.min(itemCount, availablePool);

  const allRulesChecked =
    ackFullscreen && ackTabSwitch && ackAutoSubmit && ackSubjectLock;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!allRulesChecked) {
      setError(
        "Acknowledge all four examination proctor rules before proceeding."
      );
      return;
    }

    if (availablePool === 0) {
      setError(
        `No published questions exist yet for ${startingSubject?.name ?? "this subject"}. Publish questions in Admin Studio first.`
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/exam/attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          boardId: board.id,
          examineeName: examineeName.trim(),
          examCode: examCode.trim(),
          mode,
          bookletSet,
          subjectId: mode === "subject_practice" ? selectedSubject?.id : null,
          itemCount: mode === "subject_practice" ? itemCount : undefined,
          acknowledgedRules: true,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to initialize exam session.");
        setSubmitting(false);
        return;
      }

      router.push(`/exam/${data.attemptId}/${data.sessionId}`);
    } catch {
      setError("Network error while starting examination.");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Admission Blocked</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {/* Examinee Credentials & Booklet Card */}
      <Card>
        <CardHeader className="border-b border-white/[0.06]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge variant="accent">{board.short_name}</Badge>
            <Badge variant="muted">{board.legal_basis}</Badge>
          </div>
          <CardTitle className="pt-2 text-2xl">
            Notice of Admission &amp; Examination Briefing
          </CardTitle>
          <CardDescription>
            Confirm your examinee credentials, select your simulation mode and
            test booklet set, and acknowledge proctor rules.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6 pt-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="examinee-name">Examinee Full Name</Label>
              <Input
                id="examinee-name"
                value={examineeName}
                onChange={(e) => setExamineeName(e.target.value)}
                placeholder="SURNAME, First Name M.I."
                required
                minLength={2}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="exam-code">Admission / Exam Code</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="exam-code"
                  value={examCode}
                  onChange={(e) => setExamCode(e.target.value.toUpperCase())}
                  className="font-mono uppercase"
                  required
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="icon"
                  onClick={() => setExamCode(generateExamCode(board.code))}
                  title="Regenerate Exam Code"
                  aria-label="Regenerate Exam Code"
                >
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* Mode Selector */}
          <div className="space-y-2">
            <Label>Examination Mode</Label>
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setMode("full_simulation")}
                className={cn(
                  "rounded-xl border p-4 text-left transition-colors cursor-pointer",
                  mode === "full_simulation"
                    ? "border-[#3B6EA5] bg-[#3B6EA5]/10"
                    : "border-white/[0.08] bg-[#181C26] hover:border-white/20"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#F3F5F8]">
                    Full Board Simulation
                  </span>
                  <Badge variant="accent" className="font-mono text-[11px]">
                    {board.total_days} Days • {subjects.length} Subjects
                  </Badge>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#9AA3B2]">
                  Sequential 6-subject AgLE marathon starting with Day 1 AM (
                  {subjects[0]?.name}). Computes GWA and 50.00% floor verdict.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setMode("subject_practice")}
                className={cn(
                  "rounded-xl border p-4 text-left transition-colors cursor-pointer",
                  mode === "subject_practice"
                    ? "border-[#3B6EA5] bg-[#3B6EA5]/10"
                    : "border-white/[0.08] bg-[#181C26] hover:border-white/20"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#F3F5F8]">
                    Single Subject Drill
                  </span>
                  <Badge variant="muted" className="font-mono text-[11px]">
                    10 / 25 / 50 / 100 Items
                  </Badge>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#9AA3B2]">
                  Targeted timed sitting for any single AgLE subject with
                  proportional timer pacing and OMR review.
                </p>
              </button>
            </div>
          </div>

          {/* Single Subject Controls */}
          {mode === "subject_practice" ? (
            <div className="grid gap-4 rounded-xl border border-white/[0.08] bg-[#181C26] p-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Target AgLE Subject</Label>
                <Select
                  value={selectedSubjectId}
                  onValueChange={setSelectedSubjectId}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {subjects.map((subj) => (
                      <SelectItem key={subj.id} value={subj.id}>
                        Day {subj.exam_day} {subj.session_block} • {subj.name} (
                        {subj.published_question_count} published)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Item Count</Label>
                <div className="grid grid-cols-4 gap-2">
                  {ITEM_COUNT_OPTIONS.map((count) => (
                    <Button
                      key={count}
                      type="button"
                      size="sm"
                      variant={itemCount === count ? "default" : "secondary"}
                      onClick={() => setItemCount(count)}
                      className="font-mono tabular-nums"
                    >
                      {count}
                    </Button>
                  ))}
                </div>
                <p className="text-[11px] text-[#9AA3B2] tabular-nums">
                  Published pool: {availablePool} item
                  {availablePool === 1 ? "" : "s"} &rarr; draws{" "}
                  <strong className="text-[#F3F5F8]">
                    {effectiveItemCount}
                  </strong>{" "}
                  randomized item{effectiveItemCount === 1 ? "" : "s"}.
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-white/[0.08] bg-[#181C26] p-4 text-xs text-[#9AA3B2]">
              <p className="font-medium text-[#F3F5F8]">
                First Sitting: Day 1 AM — {subjects[0]?.name}
              </p>
              <p className="mt-1 tabular-nums">
                Official target: {subjects[0]?.item_count ?? 100} items •{" "}
                {formatMinutesAsHours(subjects[0]?.duration_minutes ?? 210)} •
                Currently draws{" "}
                <strong className="text-[#F3F5F8]">{effectiveItemCount}</strong>{" "}
                available published item{effectiveItemCount === 1 ? "" : "s"} in
                the bank.
              </p>
            </div>
          )}

          {/* Test Booklet Set + Toolkits */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Test Booklet Set</Label>
              <div className="grid grid-cols-2 gap-2">
                {(["Set A", "Set B"] as const).map((setOption) => (
                  <button
                    key={setOption}
                    type="button"
                    onClick={() => setBookletSet(setOption)}
                    className={cn(
                      "rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors cursor-pointer",
                      bookletSet === setOption
                        ? "border-[#3B6EA5] bg-[#3B6EA5]/15 text-[#F3F5F8]"
                        : "border-white/10 bg-[#181C26] text-[#9AA3B2] hover:text-[#F3F5F8]"
                    )}
                  >
                    {setOption}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label>Board-Permitted Toolkits</Label>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {board.toolkit_config?.scientific_calculator ? (
                  <Badge variant="default" className="gap-1.5 py-1.5">
                    <Calculator className="h-3.5 w-3.5 text-[#A8C6E8]" />
                    Non-Programmable Calculator
                  </Badge>
                ) : null}
                {board.toolkit_config?.scratchpad ? (
                  <Badge variant="default" className="gap-1.5 py-1.5">
                    <NotebookPen className="h-3.5 w-3.5 text-[#A8C6E8]" />
                    Digital Scratchpad
                  </Badge>
                ) : null}
              </div>
            </div>
          </div>

          {/* Mandatory Proctor Rules Acknowledgment */}
          <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#181C26] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F3F5F8]">
              <CheckSquare className="h-4 w-4 text-[#A8C6E8]" />
              Mandatory Examination Proctor Rules
            </div>

            <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-[#9AA3B2]">
              <input
                type="checkbox"
                checked={ackFullscreen}
                onChange={(e) => setAckFullscreen(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-white/20 bg-[#13161F] accent-[#3B6EA5]"
              />
              <span>
                <strong className="text-[#F3F5F8]">
                  Fullscreen Testing Environment:
                </strong>{" "}
                I will keep the exam workspace in fullscreen mode throughout the
                sitting; exiting fullscreen is logged for proctor review.
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-[#9AA3B2]">
              <input
                type="checkbox"
                checked={ackTabSwitch}
                onChange={(e) => setAckTabSwitch(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-white/20 bg-[#13161F] accent-[#3B6EA5]"
              />
              <span>
                <strong className="text-[#F3F5F8]">
                  Tab-Switch &amp; Focus Monitoring:
                </strong>{" "}
                Leaving the exam tab or switching windows increments my session
                tab-switch counter.
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-[#9AA3B2]">
              <input
                type="checkbox"
                checked={ackAutoSubmit}
                onChange={(e) => setAckAutoSubmit(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-white/20 bg-[#13161F] accent-[#3B6EA5]"
              />
              <span>
                <strong className="text-[#F3F5F8]">
                  Hard Auto-Submit (&ldquo;Pencils Up!&rdquo;):
                </strong>{" "}
                When the countdown reaches <code>00:00:00</code>, all inputs
                lock and my shaded OMR sheet is submitted automatically.
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-[#9AA3B2]">
              <input
                type="checkbox"
                checked={ackSubjectLock}
                onChange={(e) => setAckSubjectLock(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-white/20 bg-[#13161F] accent-[#3B6EA5]"
              />
              <span>
                <strong className="text-[#F3F5F8]">
                  Irreversible Subject Locking:
                </strong>{" "}
                Once a subject session is submitted, it is permanently locked
                and cannot be reopened or modified.
              </span>
            </label>
          </div>

          <div className="flex flex-col justify-between gap-4 border-t border-white/[0.06] pt-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2 text-xs text-[#9AA3B2]">
              <ShieldAlert className="h-4 w-4 shrink-0 text-[#B5893D]" />
              <span>
                {availablePool === 0
                  ? "Publish at least 1 question for the selected subject to begin."
                  : `Ready: ${effectiveItemCount} item${effectiveItemCount === 1 ? "" : "s"} • ${bookletSet}`}
              </span>
            </div>

            <Button
              type="submit"
              size="lg"
              disabled={submitting || !allRulesChecked || availablePool === 0}
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-4 w-4" />
              )}
              {submitting ? "Preparing Answer Sheet..." : "Begin Examination"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
