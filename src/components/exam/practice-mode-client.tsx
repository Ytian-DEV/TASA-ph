"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Play,
  CheckCircle2,
  XCircle,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Loader2,
  FileText,
  Clock,
} from "lucide-react";
import type { SubjectWithBankCount } from "@/lib/data/board";
import type { QuestionDifficulty, QuestionOption } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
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

export interface PracticeQuestion {
  id: string;
  subject_id: string;
  stem: string;
  choice_a: string;
  choice_b: string;
  choice_c: string;
  choice_d: string;
  correct_option: QuestionOption;
  rationalization: string;
  tos_topic: string | null;
  difficulty: QuestionDifficulty;
}

interface PracticeModeClientProps {
  boardShortName: string;
  subjects: SubjectWithBankCount[];
  topicsBySubject: Record<string, string[]>;
  initialSubjectCode?: string;
}

const PRACTICE_COUNTS = [5, 10, 25, 50] as const;

export function PracticeModeClient({
  boardShortName,
  subjects,
  topicsBySubject,
  initialSubjectCode,
}: PracticeModeClientProps) {
  const initialSubject =
    subjects.find((s) => s.code === initialSubjectCode) ??
    subjects.find((s) => s.published_question_count > 0) ??
    subjects[0];

  // Setup state
  const [selectedSubjectId, setSelectedSubjectId] = useState(
    initialSubject?.id ?? ""
  );
  const [selectedTopic, setSelectedTopic] = useState("all");
  const [itemCount, setItemCount] = useState<5 | 10 | 25 | 50>(10);
  const [instantFeedback, setInstantFeedback] = useState(true);

  // Active session state
  const [phase, setPhase] = useState<"setup" | "active" | "summary">("setup");
  const [questions, setQuestions] = useState<PracticeQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, QuestionOption>>({});
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeSubject = useMemo(
    () => subjects.find((s) => s.id === selectedSubjectId) ?? subjects[0],
    [subjects, selectedSubjectId]
  );

  const availableTopics = useMemo(
    () => topicsBySubject[selectedSubjectId] ?? [],
    [topicsBySubject, selectedSubjectId]
  );

  function handleSubjectChange(nextId: string) {
    setSelectedSubjectId(nextId);
    setSelectedTopic("all");
    setError(null);
  }

  async function startPractice() {
    if (!activeSubject) return;
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        subjectId: activeSubject.id,
        count: String(itemCount),
      });
      if (selectedTopic !== "all") {
        params.set("tosTopic", selectedTopic);
      }

      const res = await fetch(`/api/practice/questions?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to load practice questions.");
        return;
      }

      setQuestions(data.questions ?? []);
      setCurrentIndex(0);
      setAnswers({});
      setCheckedMap({});
      setPhase("active");
    } catch {
      setError("Network error while loading practice questions.");
    } finally {
      setLoading(false);
    }
  }

  function finishSession() {
    // Mark all items checked for summary view
    const allChecked: Record<string, boolean> = {};
    for (const q of questions) {
      allChecked[q.id] = true;
    }
    setCheckedMap(allChecked);
    setPhase("summary");
  }

  function retryMissed() {
    const missed = questions.filter(
      (q) => answers[q.id] !== q.correct_option
    );
    if (missed.length === 0) return;
    setQuestions(missed);
    setCurrentIndex(0);
    setAnswers({});
    setCheckedMap({});
    setPhase("active");
  }

  const checkedCount = Object.keys(checkedMap).length;
  const liveCorrectCount = questions.filter(
    (q) => checkedMap[q.id] && answers[q.id] === q.correct_option
  ).length;

  const summaryStats = useMemo(() => {
    const total = questions.length;
    const correct = questions.filter(
      (q) => answers[q.id] === q.correct_option
    ).length;
    const missed = questions.filter(
      (q) => answers[q.id] !== q.correct_option
    );
    const accuracyPct =
      total > 0 ? Number(((correct / total) * 100).toFixed(1)) : 0;
    return { total, correct, missed, accuracyPct };
  }, [questions, answers]);

  if (phase === "setup") {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight">
              Instant-Feedback Subject Practice Mode
            </h1>
            <p className="text-sm text-[#9AA3B2]">
              Low-pressure study mode for {boardShortName} with no fullscreen
              locks or tab-switch penalties.
            </p>
          </div>
          <Button asChild variant="secondary" size="sm">
            <Link
              href={`/exam/admission?mode=practice&subject=${activeSubject?.code ?? ""}`}
            >
              <Clock className="h-3.5 w-3.5" />
              Switch to Timed Exam Mode
            </Link>
          </Button>
        </div>

        {error ? (
          <Alert variant="destructive">
            <AlertTitle>Cannot Start Practice</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <Card>
          <CardHeader className="border-b border-white/[0.06]">
            <CardTitle className="text-lg">Configure Practice Set</CardTitle>
            <CardDescription>
              Select a subject, optional TOS topic filter, and whether to reveal
              rationalizations immediately after each question.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6 pt-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>AgLE Subject</Label>
                <Select
                  value={selectedSubjectId}
                  onValueChange={handleSubjectChange}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {subjects.map((subj) => (
                      <SelectItem key={subj.id} value={subj.id}>
                        {subj.code} — {subj.name} (
                        {subj.published_question_count} published)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>TOS Topic Filter (Optional)</Label>
                <Select value={selectedTopic} onValueChange={setSelectedTopic}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All TOS Topics</SelectItem>
                    {availableTopics.map((topic) => (
                      <SelectItem key={topic} value={topic}>
                        {topic}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Item Count</Label>
                <div className="grid grid-cols-4 gap-2">
                  {PRACTICE_COUNTS.map((count) => (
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
                <p className="text-xs text-[#9AA3B2] tabular-nums">
                  {activeSubject?.published_question_count ?? 0} published items
                  available in {activeSubject?.name}.
                </p>
              </div>

              <div className="flex items-center justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#181C26] px-4 py-3">
                <div className="space-y-0.5">
                  <p className="text-sm font-medium text-[#F3F5F8]">
                    Instant Feedback &amp; Rationalization
                  </p>
                  <p className="text-xs text-[#9AA3B2]">
                    Show Check Answer button to reveal explanations item-by-item.
                  </p>
                </div>
                <Switch
                  checked={instantFeedback}
                  onCheckedChange={setInstantFeedback}
                  aria-label="Toggle instant feedback"
                />
              </div>
            </div>

            <div className="flex justify-end border-t border-white/[0.06] pt-4">
              <Button
                type="button"
                size="lg"
                disabled={
                  loading ||
                  (activeSubject?.published_question_count ?? 0) === 0
                }
                onClick={startPractice}
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Play className="h-4 w-4" />
                )}
                {loading ? "Drawing Questions..." : "Start Practice Set"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (phase === "summary") {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader className="border-b border-white/[0.06]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge variant="accent" className="font-mono">
                {activeSubject?.code} • Practice Complete
              </Badge>
              <Badge
                variant={
                  summaryStats.accuracyPct >= 75
                    ? "success"
                    : summaryStats.accuracyPct >= 50
                      ? "warning"
                      : "destructive"
                }
                className="font-mono"
              >
                {summaryStats.accuracyPct.toFixed(1)}% Accuracy
              </Badge>
            </div>
            <CardTitle className="pt-2 text-2xl">
              {activeSubject?.name} — Practice Summary
            </CardTitle>
            <CardDescription>
              You answered {summaryStats.correct} out of {summaryStats.total}{" "}
              items correctly.
            </CardDescription>
          </CardHeader>

          <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-5">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setPhase("setup")}
            >
              Configure New Practice Set
            </Button>
            {summaryStats.missed.length > 0 ? (
              <Button type="button" onClick={retryMissed}>
                <RotateCcw className="h-4 w-4" />
                Retry {summaryStats.missed.length} Missed Item
                {summaryStats.missed.length === 1 ? "" : "s"}
              </Button>
            ) : null}
          </CardContent>
        </Card>

        {summaryStats.missed.length > 0 ? (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">
              Missed Items Review ({summaryStats.missed.length})
            </h2>
            {summaryStats.missed.map((q, idx) => (
              <Card key={q.id}>
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="destructive">
                      Missed #{idx + 1}
                    </Badge>
                    {q.tos_topic ? (
                      <Badge variant="muted">{q.tos_topic}</Badge>
                    ) : null}
                  </div>
                  <CardTitle className="pt-2 text-base font-normal leading-relaxed">
                    {q.stem}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-xs">
                  <div className="flex flex-wrap gap-3 font-mono">
                    <span className="text-[#E69A9A]">
                      Your Answer: {answers[q.id] ?? "Unanswered"}
                    </span>
                    <span className="text-[#7FD1B8]">
                      Correct Answer: {q.correct_option}
                    </span>
                  </div>
                  <div className="rounded-lg border border-white/[0.08] bg-[#181C26] p-3.5 text-xs leading-relaxed text-[#F3F5F8]">
                    <p className="mb-1 font-semibold uppercase tracking-wider text-[#A8C6E8]">
                      Rationalization
                    </p>
                    <p>{q.rationalization}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Alert variant="success">
            <CheckCircle2 className="h-4 w-4" />
            <AlertTitle>Perfect Practice Set</AlertTitle>
            <AlertDescription>
              All {summaryStats.total} items answered correctly.
            </AlertDescription>
          </Alert>
        )}
      </div>
    );
  }

  // Active Practice Runner
  const currentQ = questions[currentIndex];
  const selected = currentQ ? answers[currentQ.id] ?? null : null;
  const isChecked = currentQ ? Boolean(checkedMap[currentQ.id]) : false;

  if (!currentQ) {
    return null;
  }

  const choices: Array<{ key: QuestionOption; text: string }> = [
    { key: "A", text: currentQ.choice_a },
    { key: "B", text: currentQ.choice_b },
    { key: "C", text: currentQ.choice_c },
    { key: "D", text: currentQ.choice_d },
  ];

  return (
    <div className="space-y-6">
      {/* Study Mode Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#13161F] px-4 py-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="accent" className="font-mono">
            {activeSubject?.code}
          </Badge>
          <span className="font-mono text-[#9AA3B2] tabular-nums">
            Item {currentIndex + 1} of {questions.length}
          </span>
        </div>

        <div className="flex items-center gap-3">
          {checkedCount > 0 ? (
            <span className="font-mono text-[#7FD1B8] tabular-nums">
              Checked Accuracy: {liveCorrectCount}/{checkedCount}
            </span>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setPhase("setup")}
          >
            Exit Practice
          </Button>
        </div>
      </div>

      {/* Question Card */}
      <Card className="border-white/[0.08] bg-[#13161F]">
        <CardHeader className="border-b border-white/[0.06] pb-4">
          <div className="flex flex-wrap items-center gap-2">
            {currentQ.tos_topic ? (
              <Badge variant="muted">{currentQ.tos_topic}</Badge>
            ) : null}
            <Badge variant="muted" className="capitalize">
              {currentQ.difficulty}
            </Badge>
          </div>
          <p className="pt-3 text-base leading-relaxed text-[#F3F5F8] sm:text-lg whitespace-pre-wrap">
            {currentQ.stem}
          </p>
        </CardHeader>

        <CardContent className="space-y-4 pt-6">
          <div className="space-y-3">
            {choices.map((choice) => {
              const isSelected = selected === choice.key;
              const isCorrectChoice = choice.key === currentQ.correct_option;
              const showCorrect = isChecked && isCorrectChoice;
              const showWrong = isChecked && isSelected && !isCorrectChoice;

              return (
                <button
                  key={choice.key}
                  type="button"
                  disabled={isChecked}
                  onClick={() =>
                    setAnswers((prev) => ({
                      ...prev,
                      [currentQ.id]: choice.key,
                    }))
                  }
                  className={cn(
                    "flex w-full items-start justify-between gap-3 rounded-xl border p-4 text-left transition-colors cursor-pointer disabled:cursor-default",
                    showCorrect
                      ? "border-[#2E8B6E]/70 bg-[#2E8B6E]/12"
                      : showWrong
                        ? "border-[#B84A4A]/70 bg-[#B84A4A]/12"
                        : isSelected
                          ? "border-[#3B6EA5] bg-[#3B6EA5]/15"
                          : "border-white/[0.08] bg-[#181C26] hover:border-white/20"
                  )}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={cn(
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border font-mono text-xs font-semibold",
                        showCorrect
                          ? "border-[#2E8B6E] bg-[#2E8B6E] text-[#F3F5F8]"
                          : showWrong
                            ? "border-[#B84A4A] bg-[#B84A4A] text-[#F3F5F8]"
                            : isSelected
                              ? "border-[#3B6EA5] bg-[#3B6EA5] text-[#F3F5F8]"
                              : "border-white/15 bg-[#13161F] text-[#9AA3B2]"
                      )}
                    >
                      {choice.key}
                    </span>
                    <span className="pt-0.5 text-sm leading-relaxed text-[#F3F5F8]">
                      {choice.text}
                    </span>
                  </div>

                  {showCorrect ? (
                    <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#2E8B6E]" />
                  ) : showWrong ? (
                    <XCircle className="mt-1 h-4 w-4 shrink-0 text-[#B84A4A]" />
                  ) : null}
                </button>
              );
            })}
          </div>

          {instantFeedback && !isChecked ? (
            <div className="pt-2">
              <Button
                type="button"
                disabled={!selected}
                onClick={() =>
                  setCheckedMap((prev) => ({ ...prev, [currentQ.id]: true }))
                }
              >
                Check Answer
              </Button>
            </div>
          ) : null}

          {isChecked ? (
            <div className="rounded-lg border border-white/[0.08] bg-[#181C26] p-4">
              <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#A8C6E8]">
                <FileText className="h-3.5 w-3.5" />
                {selected === currentQ.correct_option
                  ? "Correct — Rationalization"
                  : `Incorrect (Answer: ${currentQ.correct_option}) — Rationalization`}
              </div>
              <p className="text-xs leading-relaxed text-[#F3F5F8] sm:text-sm whitespace-pre-wrap">
                {currentQ.rationalization}
              </p>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Navigation */}
      <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#13161F] px-4 py-3">
        <Button
          type="button"
          variant="secondary"
          disabled={currentIndex === 0}
          onClick={() => setCurrentIndex((prev) => prev - 1)}
        >
          <ChevronLeft className="h-4 w-4" />
          Previous
        </Button>

        {currentIndex < questions.length - 1 ? (
          <Button
            type="button"
            onClick={() => setCurrentIndex((prev) => prev + 1)}
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </Button>
        ) : (
          <Button type="button" variant="success" onClick={finishSession}>
            Finish Practice Set
          </Button>
        )}
      </div>
    </div>
  );
}
