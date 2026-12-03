"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  MinusCircle,
  Flag,
  Clock,
  FileText,
} from "lucide-react";
import { formatDurationShort } from "@/lib/exam/analytics";
import type { QuestionDifficulty, QuestionOption } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export interface ReviewItem {
  answerId: string;
  itemNumber: number;
  stem: string;
  choiceA: string;
  choiceB: string;
  choiceC: string;
  choiceD: string;
  correctOption: QuestionOption;
  selectedOption: QuestionOption | null;
  isCorrect: boolean;
  isFlagged: boolean;
  timeSpentSec: number;
  tosTopic: string | null;
  difficulty: QuestionDifficulty;
  rationalization: string;
}

interface SessionReviewClientProps {
  attemptId: string;
  examCode: string;
  bookletSet: string;
  subjectCode: string;
  subjectName: string;
  correctItems: number;
  totalItems: number;
  scorePercentage: number;
  items: ReviewItem[];
}

type ReviewFilter = "all" | "incorrect" | "flagged" | "unanswered";

export function SessionReviewClient({
  attemptId,
  examCode,
  bookletSet,
  subjectCode,
  subjectName,
  correctItems,
  totalItems,
  scorePercentage,
  items,
}: SessionReviewClientProps) {
  const [filter, setFilter] = useState<ReviewFilter>("all");

  const counts = useMemo(
    () => ({
      all: items.length,
      incorrect: items.filter(
        (i) => i.selectedOption !== null && !i.isCorrect
      ).length,
      flagged: items.filter((i) => i.isFlagged).length,
      unanswered: items.filter((i) => i.selectedOption === null).length,
    }),
    [items]
  );

  const filteredItems = useMemo(() => {
    switch (filter) {
      case "incorrect":
        return items.filter((i) => i.selectedOption !== null && !i.isCorrect);
      case "flagged":
        return items.filter((i) => i.isFlagged);
      case "unanswered":
        return items.filter((i) => i.selectedOption === null);
      default:
        return items;
    }
  }, [filter, items]);

  const filterButtons: Array<{
    key: ReviewFilter;
    label: string;
    count: number;
  }> = [
    { key: "all", label: "All Items", count: counts.all },
    { key: "incorrect", label: "Incorrect Only", count: counts.incorrect },
    { key: "flagged", label: "Flagged", count: counts.flagged },
    { key: "unanswered", label: "Unanswered", count: counts.unanswered },
  ];

  return (
    <div className="space-y-6">
      {/* Top Navigation & Summary Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="ghost" size="sm">
            <Link href={`/exam/${attemptId}/results`}>
              <ArrowLeft className="h-4 w-4" />
              Diagnostic Rating Slip
            </Link>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link href={`/exam/${attemptId}`}>Attempt Hub</Link>
          </Button>
        </div>
        <Badge variant="muted" className="font-mono">
          {examCode} &bull; {bookletSet}
        </Badge>
      </div>

      <Card>
        <CardHeader className="border-b border-white/[0.06]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <Badge variant="accent" className="font-mono">
                {subjectCode}
              </Badge>
              <CardTitle className="pt-2 text-2xl">
                {subjectName} — Rationalization Review
              </CardTitle>
              <CardDescription>
                Locked post-submission answer key and detailed rationalizations.
              </CardDescription>
            </div>
            <div className="rounded-lg border border-white/[0.08] bg-[#181C26] px-4 py-2.5 text-right font-mono tabular-nums">
              <p className="text-[11px] uppercase tracking-wider text-[#9AA3B2]">
                Session Score
              </p>
              <p className="text-xl font-semibold text-[#F3F5F8]">
                {scorePercentage.toFixed(2)}%{" "}
                <span className="text-xs font-normal text-[#9AA3B2]">
                  ({correctItems}/{totalItems})
                </span>
              </p>
            </div>
          </div>
        </CardHeader>

        {/* Filter Pills */}
        <CardContent className="flex flex-wrap items-center gap-2 pt-4">
          {filterButtons.map((btn) => (
            <Button
              key={btn.key}
              type="button"
              size="sm"
              variant={filter === btn.key ? "default" : "secondary"}
              onClick={() => setFilter(btn.key)}
            >
              {btn.label}
              <span className="ml-1 font-mono text-xs opacity-80 tabular-nums">
                ({btn.count})
              </span>
            </Button>
          ))}
        </CardContent>
      </Card>

      {/* Question Review Cards */}
      {filteredItems.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-[#9AA3B2]">
            No items match the selected filter.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-5">
          {filteredItems.map((item) => {
            const choices: Array<{ key: QuestionOption; text: string }> = [
              { key: "A", text: item.choiceA },
              { key: "B", text: item.choiceB },
              { key: "C", text: item.choiceC },
              { key: "D", text: item.choiceD },
            ];

            return (
              <Card key={item.answerId} className="border-white/[0.08] bg-[#13161F]">
                <CardHeader className="border-b border-white/[0.06] pb-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#A8C6E8] tabular-nums">
                        ITEM #{String(item.itemNumber).padStart(3, "0")}
                      </span>
                      {item.isCorrect ? (
                        <Badge variant="success" className="gap-1">
                          <CheckCircle2 className="h-3 w-3" />
                          Correct
                        </Badge>
                      ) : item.selectedOption === null ? (
                        <Badge variant="muted" className="gap-1">
                          <MinusCircle className="h-3 w-3" />
                          Unanswered
                        </Badge>
                      ) : (
                        <Badge variant="destructive" className="gap-1">
                          <XCircle className="h-3 w-3" />
                          Incorrect
                        </Badge>
                      )}
                      {item.isFlagged ? (
                        <Badge variant="warning" className="gap-1">
                          <Flag className="h-3 w-3" />
                          Flagged
                        </Badge>
                      ) : null}
                      {item.tosTopic ? (
                        <Badge variant="muted">{item.tosTopic}</Badge>
                      ) : null}
                      <Badge variant="muted" className="capitalize">
                        {item.difficulty}
                      </Badge>
                    </div>

                    <span className="inline-flex items-center gap-1 font-mono text-xs text-[#9AA3B2] tabular-nums">
                      <Clock className="h-3.5 w-3.5" />
                      {formatDurationShort(item.timeSpentSec)}
                    </span>
                  </div>
                </CardHeader>

                <CardContent className="space-y-5 pt-5">
                  <p className="text-sm leading-relaxed text-[#F3F5F8] sm:text-base whitespace-pre-wrap">
                    {item.stem}
                  </p>

                  <div className="space-y-2.5">
                    {choices.map((choice) => {
                      const isCorrectOpt = choice.key === item.correctOption;
                      const isSelectedOpt = choice.key === item.selectedOption;
                      const isWrongSelected = isSelectedOpt && !isCorrectOpt;

                      return (
                        <div
                          key={choice.key}
                          className={cn(
                            "flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-sm",
                            isCorrectOpt
                              ? "border-[#2E8B6E]/60 bg-[#2E8B6E]/12 text-[#F3F5F8]"
                              : isWrongSelected
                                ? "border-[#B84A4A]/60 bg-[#B84A4A]/12 text-[#F3F5F8]"
                                : "border-white/[0.07] bg-[#181C26] text-[#9AA3B2]"
                          )}
                        >
                          <div className="flex items-start gap-3">
                            <span
                              className={cn(
                                "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-mono text-xs font-semibold",
                                isCorrectOpt
                                  ? "border-[#2E8B6E] bg-[#2E8B6E] text-[#F3F5F8]"
                                  : isWrongSelected
                                    ? "border-[#B84A4A] bg-[#B84A4A] text-[#F3F5F8]"
                                    : "border-white/15 bg-[#13161F] text-[#9AA3B2]"
                              )}
                            >
                              {choice.key}
                            </span>
                            <span className="leading-relaxed">
                              {choice.text}
                            </span>
                          </div>

                          <div className="shrink-0">
                            {isCorrectOpt && isSelectedOpt ? (
                              <Badge variant="success" className="text-[10px]">
                                Your Answer • Correct
                              </Badge>
                            ) : isCorrectOpt ? (
                              <Badge variant="success" className="text-[10px]">
                                Correct Answer
                              </Badge>
                            ) : isWrongSelected ? (
                              <Badge
                                variant="destructive"
                                className="text-[10px]"
                              >
                                Your Answer
                              </Badge>
                            ) : null}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Full Rationalization Panel */}
                  <div className="rounded-lg border border-white/[0.08] bg-[#181C26] p-4">
                    <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#A8C6E8]">
                      <FileText className="h-3.5 w-3.5" />
                      Rationalization
                    </div>
                    <p className="text-xs leading-relaxed text-[#F3F5F8] sm:text-sm whitespace-pre-wrap">
                      {item.rationalization}
                    </p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
