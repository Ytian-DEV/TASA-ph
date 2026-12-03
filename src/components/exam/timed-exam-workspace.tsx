"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Calculator,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Grid3X3,
  Loader2,
  Maximize2,
  NotebookPen,
  Send,
  ShieldAlert,
  AlertTriangle,
} from "lucide-react";
import { formatClock } from "@/lib/exam/grading";
import type { QuestionOption, ToolkitConfig } from "@/types/database";
import { OmrDrawer, type OmrItemState } from "./omr-drawer";
import { ScientificCalculator } from "./scientific-calculator";
import { ScratchpadPanel } from "./scratchpad-panel";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export interface ExamQuestionItem {
  answerId: string;
  questionId: string;
  itemNumber: number;
  stem: string;
  choiceA: string;
  choiceB: string;
  choiceC: string;
  choiceD: string;
  tosTopic: string | null;
  selectedOption: QuestionOption | null;
  isFlagged: boolean;
  timeSpentSec: number;
}

interface TimedExamWorkspaceProps {
  attemptId: string;
  sessionId: string;
  examCode: string;
  bookletSet: string;
  subjectCode: string;
  subjectName: string;
  toolkitConfig: ToolkitConfig;
  initialRemainingSeconds: number;
  initialTabSwitches: number;
  initialFullscreenExits: number;
  initialScratchpadNotes: string;
  initialItems: ExamQuestionItem[];
}

export function TimedExamWorkspace({
  attemptId,
  sessionId,
  examCode,
  bookletSet,
  subjectCode,
  subjectName,
  toolkitConfig,
  initialRemainingSeconds,
  initialTabSwitches,
  initialFullscreenExits,
  initialScratchpadNotes,
  initialItems,
}: TimedExamWorkspaceProps) {
  const router = useRouter();

  const [items, setItems] = useState<ExamQuestionItem[]>(initialItems);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(
    initialRemainingSeconds
  );
  const [tabSwitches, setTabSwitches] = useState(initialTabSwitches);
  const [fullscreenExits, setFullscreenExits] = useState(
    initialFullscreenExits
  );

  // Fullscreen & proctor UI states
  const [showStartFullscreenPrompt, setShowStartFullscreenPrompt] =
    useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [exitedFullscreenNotice, setExitedFullscreenNotice] = useState(false);
  const [proctorBanner, setProctorBanner] = useState<string | null>(null);

  // Drawers & toolkits
  const [omrOpen, setOmrOpen] = useState(false);
  const [calcOpen, setCalcOpen] = useState(false);
  const [scratchpadOpen, setScratchpadOpen] = useState(false);
  const [scratchpadNotes, setScratchpadNotes] = useState(() => {
    if (typeof window !== "undefined") {
      const saved = window.sessionStorage.getItem(`tasa_scratchpad_${sessionId}`);
      if (saved !== null) return saved;
    }
    return initialScratchpadNotes;
  });

  // Submission states
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [pencilsUpOpen, setPencilsUpOpen] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Refs for accurate intervals & debouncing without stale closures
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const remainingRef = useRef(remainingSeconds);
  remainingRef.current = remainingSeconds;
  const tabSwitchesRef = useRef(tabSwitches);
  tabSwitchesRef.current = tabSwitches;
  const fullscreenExitsRef = useRef(fullscreenExits);
  fullscreenExitsRef.current = fullscreenExits;
  const scratchpadRef = useRef(scratchpadNotes);
  scratchpadRef.current = scratchpadNotes;
  const currentIndexRef = useRef(currentIndex);
  currentIndexRef.current = currentIndex;
  const dirtyAnswerIdsRef = useRef<Set<string>>(new Set());
  const isLockedRef = useRef(false);
  const lastFocusLossAtRef = useRef(0);
  const wasFullscreenRef = useRef(false);

  const currentItem = items[currentIndex];

  // Persist scratchpad to sessionStorage
  useEffect(() => {
    try {
      window.sessionStorage.setItem(
        `tasa_scratchpad_${sessionId}`,
        scratchpadNotes
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [sessionId, scratchpadNotes]);

  // Helper to sync state to server
  const syncSessionToServer = useCallback(
    async (includeAllAnswers = false) => {
      if (isLockedRef.current) return;

      const dirtyIds = Array.from(dirtyAnswerIdsRef.current);
      const currentAns = itemsRef.current[currentIndexRef.current];
      if (currentAns && !dirtyIds.includes(currentAns.answerId)) {
        dirtyIds.push(currentAns.answerId);
      }

      const answersToSync = (
        includeAllAnswers
          ? itemsRef.current
          : itemsRef.current.filter((i) => dirtyIds.includes(i.answerId))
      ).map((i) => ({
        answerId: i.answerId,
        selectedOption: i.selectedOption,
        isFlagged: i.isFlagged,
        timeSpentSec: i.timeSpentSec,
      }));

      dirtyAnswerIdsRef.current.clear();

      try {
        await fetch(`/api/exam/sessions/${sessionId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            remainingSeconds: remainingRef.current,
            tabSwitches: tabSwitchesRef.current,
            fullscreenExits: fullscreenExitsRef.current,
            scratchpadNotes: scratchpadRef.current,
            answers: answersToSync,
          }),
        });
      } catch {
        // Silent retry on next periodic tick
      }
    },
    [sessionId]
  );

  // Finalize & submit session (manual or hard auto-submit)
  const submitSession = useCallback(
    async (timedOut: boolean) => {
      if (isLockedRef.current) return;
      isLockedRef.current = true;
      setSubmitting(true);
      setSubmitError(null);

      if (timedOut) {
        setConfirmSubmitOpen(false);
        setPencilsUpOpen(true);
      }

      try {
        const res = await fetch(`/api/exam/sessions/${sessionId}/submit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            timedOut,
            remainingSeconds: timedOut ? 0 : remainingRef.current,
            tabSwitches: tabSwitchesRef.current,
            fullscreenExits: fullscreenExitsRef.current,
            scratchpadNotes: scratchpadRef.current,
            answers: itemsRef.current.map((i) => ({
              answerId: i.answerId,
              selectedOption: i.selectedOption,
              isFlagged: i.isFlagged,
              timeSpentSec: i.timeSpentSec,
            })),
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          if (!timedOut) {
            isLockedRef.current = false;
            setSubmitting(false);
            setSubmitError(data.error || "Unable to submit session.");
            return;
          }
        }

        if (document.fullscreenElement) {
          await document.exitFullscreen().catch(() => {});
        }

        router.push(`/exam/${attemptId}`);
        router.refresh();
      } catch {
        if (!timedOut) {
          isLockedRef.current = false;
          setSubmitting(false);
          setSubmitError("Network error while submitting answer sheet.");
        } else {
          router.push(`/exam/${attemptId}`);
        }
      }
    },
    [attemptId, router, sessionId]
  );

  // Strict 1-second countdown + per-question time_spent_sec accumulator
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (isLockedRef.current) return;

      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          void submitSession(true);
          return 0;
        }
        return prev - 1;
      });

      setItems((prev) => {
        const idx = currentIndexRef.current;
        const target = prev[idx];
        if (!target) return prev;
        dirtyAnswerIdsRef.current.add(target.answerId);
        const next = [...prev];
        next[idx] = { ...target, timeSpentSec: target.timeSpentSec + 1 };
        return next;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [submitSession]);

  // Periodic background sync every 15 seconds
  useEffect(() => {
    const syncTimer = window.setInterval(() => {
      void syncSessionToServer(false);
    }, 15000);

    return () => window.clearInterval(syncTimer);
  }, [syncSessionToServer]);

  // Fullscreen listener
  useEffect(() => {
    function handleFullscreenChange() {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      if (active) {
        wasFullscreenRef.current = true;
        setShowStartFullscreenPrompt(false);
        setExitedFullscreenNotice(false);
      } else if (wasFullscreenRef.current && !isLockedRef.current) {
        setExitedFullscreenNotice(true);
        setFullscreenExits((prev) => {
          const next = prev + 1;
          fullscreenExitsRef.current = next;
          return next;
        });
        void syncSessionToServer(false);
      }
    }

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, [syncSessionToServer]);

  // Tab-switch & focus-loss tracker
  useEffect(() => {
    function recordFocusLoss(source: string) {
      if (isLockedRef.current) return;
      const now = Date.now();
      if (now - lastFocusLossAtRef.current < 1500) return;
      lastFocusLossAtRef.current = now;

      setTabSwitches((prev) => {
        const next = prev + 1;
        tabSwitchesRef.current = next;
        setProctorBanner(
          `Proctor notice: Focus loss detected (${source}). Tab-switch count: ${next}. Stay inside the exam window.`
        );
        return next;
      });
      void syncSessionToServer(false);
    }

    function handleVisibilityChange() {
      if (document.hidden) {
        recordFocusLoss("tab switch");
      }
    }

    function handleWindowBlur() {
      recordFocusLoss("window blur");
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleWindowBlur);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleWindowBlur);
    };
  }, [syncSessionToServer]);

  async function requestExamFullscreen() {
    setShowStartFullscreenPrompt(false);
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Browser may block if gesture rejected; non-blocking reminder remains available
    }
  }

  const selectOption = useCallback(
    (index: number, option: QuestionOption) => {
      if (isLockedRef.current) return;
      setItems((prev) => {
        const target = prev[index];
        if (!target) return prev;
        dirtyAnswerIdsRef.current.add(target.answerId);
        const next = [...prev];
        next[index] = {
          ...target,
          selectedOption: target.selectedOption === option ? null : option,
        };
        return next;
      });
    },
    []
  );

  const toggleFlag = useCallback((index: number) => {
    if (isLockedRef.current) return;
    setItems((prev) => {
      const target = prev[index];
      if (!target) return prev;
      dirtyAnswerIdsRef.current.add(target.answerId);
      const next = [...prev];
      next[index] = { ...target, isFlagged: !target.isFlagged };
      return next;
    });
  }, []);

  const navigateTo = useCallback(
    (nextIdx: number) => {
      if (nextIdx < 0 || nextIdx >= itemsRef.current.length) return;
      setCurrentIndex(nextIdx);
      void syncSessionToServer(false);
    },
    [syncSessionToServer]
  );

  // Keyboard shortcuts (ignored when typing inside scratchpad/inputs)
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (isLockedRef.current) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "TEXTAREA" ||
          target.tagName === "INPUT" ||
          target.isContentEditable)
      ) {
        return;
      }

      const key = e.key.toUpperCase();
      if (key === "1" || key === "A") selectOption(currentIndexRef.current, "A");
      else if (key === "2" || key === "B")
        selectOption(currentIndexRef.current, "B");
      else if (key === "3" || key === "C")
        selectOption(currentIndexRef.current, "C");
      else if (key === "4" || key === "D")
        selectOption(currentIndexRef.current, "D");
      else if (key === "F") toggleFlag(currentIndexRef.current);
      else if (e.key === "ArrowLeft") navigateTo(currentIndexRef.current - 1);
      else if (e.key === "ArrowRight") navigateTo(currentIndexRef.current + 1);
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [navigateTo, selectOption, toggleFlag]);

  const omrItems: OmrItemState[] = useMemo(
    () =>
      items.map((item) => ({
        answerId: item.answerId,
        itemNumber: item.itemNumber,
        selectedOption: item.selectedOption,
        isFlagged: item.isFlagged,
      })),
    [items]
  );

  const answeredCount = useMemo(
    () => items.filter((i) => i.selectedOption !== null).length,
    [items]
  );
  const flaggedCount = useMemo(
    () => items.filter((i) => i.isFlagged).length,
    [items]
  );

  const isCritical10Min = remainingSeconds <= 600;
  const isWarning30Min = !isCritical10Min && remainingSeconds <= 1800;

  if (!currentItem) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B0D12] p-6 text-sm text-[#9AA3B2]">
        No items found for this subject session.
      </div>
    );
  }

  const choiceList: Array<{ key: QuestionOption; text: string }> = [
    { key: "A", text: currentItem.choiceA },
    { key: "B", text: currentItem.choiceB },
    { key: "C", text: currentItem.choiceC },
    { key: "D", text: currentItem.choiceD },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#0B0D12] text-[#F3F5F8]">
      {/* Translucent Liquid Glass Floating Exam HUD */}
      <header className="glass-hud sticky top-0 z-30 border-b border-white/10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-3">
            <Badge variant="accent" className="font-mono">
              {subjectCode}
            </Badge>
            <div className="hidden sm:block">
              <p className="text-sm font-semibold leading-tight text-[#F3F5F8]">
                {subjectName}
              </p>
              <p className="font-mono text-[11px] text-[#9AA3B2]">
                {examCode} &bull; {bookletSet} &bull; Item{" "}
                {currentItem.itemNumber} of {items.length}
              </p>
            </div>
          </div>

          {/* Center Countdown Clock */}
          <div
            className={cn(
              "flex items-center gap-2 rounded-lg border px-3 py-1.5 font-mono text-sm font-semibold tabular-nums",
              isCritical10Min
                ? "border-[#B84A4A]/60 bg-[#B84A4A]/20 text-[#F1C4C4]"
                : isWarning30Min
                  ? "border-[#B5893D]/60 bg-[#B5893D]/20 text-[#EEDBB3]"
                  : "border-white/10 bg-[#181C26]/90 text-[#F3F5F8]"
            )}
          >
            <Clock className="h-4 w-4" />
            <span>{formatClock(remainingSeconds)}</span>
            {isCritical10Min ? (
              <span className="text-[10px] uppercase tracking-wider">
                &le;10m
              </span>
            ) : isWarning30Min ? (
              <span className="text-[10px] uppercase tracking-wider">
                &le;30m
              </span>
            ) : null}
          </div>

          {/* Right HUD Controls */}
          <div className="flex items-center gap-2">
            {toolkitConfig.scientific_calculator ? (
              <Button
                type="button"
                variant={calcOpen ? "default" : "secondary"}
                size="sm"
                onClick={() => setCalcOpen((prev) => !prev)}
                title="Scientific Calculator"
              >
                <Calculator className="h-4 w-4" />
                <span className="hidden md:inline">Calculator</span>
              </Button>
            ) : null}

            {toolkitConfig.scratchpad ? (
              <Button
                type="button"
                variant={scratchpadOpen ? "default" : "secondary"}
                size="sm"
                onClick={() => setScratchpadOpen((prev) => !prev)}
                title="Digital Scratchpad"
              >
                <NotebookPen className="h-4 w-4" />
                <span className="hidden md:inline">Scratchpad</span>
              </Button>
            ) : null}

            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setOmrOpen(true)}
            >
              <Grid3X3 className="h-4 w-4" />
              <span className="hidden sm:inline">OMR</span>
              <span className="font-mono text-xs text-[#A8C6E8] tabular-nums">
                {answeredCount}/{items.length}
              </span>
            </Button>

            {!isFullscreen ? (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={requestExamFullscreen}
                title="Enter Fullscreen"
                aria-label="Enter Fullscreen"
              >
                <Maximize2 className="h-4 w-4" />
              </Button>
            ) : null}

            <Button
              type="button"
              size="sm"
              disabled={submitting}
              onClick={() => setConfirmSubmitOpen(true)}
            >
              <Send className="h-3.5 w-3.5" />
              Submit
            </Button>
          </div>
        </div>
      </header>

      {/* Non-Intrusive Proctor Banners */}
      <div className="mx-auto w-full max-w-4xl space-y-2 px-4 pt-4 sm:px-6">
        {exitedFullscreenNotice ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#B5893D]/40 bg-[#13161F] px-4 py-2.5 text-xs text-[#EEDBB3]">
            <span className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#B5893D]" />
              You exited fullscreen mode ({fullscreenExits} exit
              {fullscreenExits === 1 ? "" : "s"} logged). Return to fullscreen
              for standard testing conditions.
            </span>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={requestExamFullscreen}
            >
              Re-enter Fullscreen
            </Button>
          </div>
        ) : null}

        {proctorBanner ? (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-[#B5893D]/40 bg-[#13161F] px-4 py-2.5 text-xs text-[#EEDBB3]">
            <span className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 shrink-0 text-[#B5893D]" />
              {proctorBanner}
            </span>
            <button
              type="button"
              onClick={() => setProctorBanner(null)}
              className="text-[11px] text-[#9AA3B2] hover:text-[#F3F5F8] cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        ) : null}
      </div>

      {/* Main Question Reading Canvas (Strictly Solid Matte Surfaces) */}
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-between gap-6 px-4 py-6 sm:px-6">
        <article className="rounded-xl border border-white/[0.08] bg-[#13161F] p-6 sm:p-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-sm font-semibold text-[#A8C6E8] tabular-nums">
                ITEM {String(currentItem.itemNumber).padStart(3, "0")} /{" "}
                {String(items.length).padStart(3, "0")}
              </span>
              {currentItem.tosTopic ? (
                <Badge variant="muted">{currentItem.tosTopic}</Badge>
              ) : null}
            </div>

            <Button
              type="button"
              size="sm"
              variant={currentItem.isFlagged ? "secondary" : "ghost"}
              disabled={submitting}
              onClick={() => toggleFlag(currentIndex)}
              className={
                currentItem.isFlagged
                  ? "border-[#B5893D]/50 bg-[#B5893D]/15 text-[#E3C17D]"
                  : ""
              }
            >
              <Flag className="h-3.5 w-3.5" />
              {currentItem.isFlagged ? "Flagged for Review" : "Flag Item"}
            </Button>
          </div>

          <p className="text-base leading-relaxed text-[#F3F5F8] sm:text-lg sm:leading-relaxed whitespace-pre-wrap">
            {currentItem.stem}
          </p>

          <div className="mt-7 space-y-3">
            {choiceList.map((choice) => {
              const selected = currentItem.selectedOption === choice.key;
              return (
                <button
                  key={choice.key}
                  type="button"
                  disabled={submitting}
                  onClick={() => selectOption(currentIndex, choice.key)}
                  className={cn(
                    "flex w-full items-start gap-4 rounded-xl border p-4 text-left transition-colors cursor-pointer disabled:cursor-not-allowed",
                    selected
                      ? "border-[#3B6EA5] bg-[#3B6EA5]/15"
                      : "border-white/[0.08] bg-[#181C26] hover:border-white/20 hover:bg-[#1E2330]"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border font-mono text-xs font-semibold",
                      selected
                        ? "border-[#3B6EA5] bg-[#3B6EA5] text-[#F3F5F8]"
                        : "border-white/15 bg-[#13161F] text-[#9AA3B2]"
                    )}
                  >
                    {choice.key}
                  </span>
                  <span className="pt-0.5 text-sm leading-relaxed text-[#F3F5F8] sm:text-[15px]">
                    {choice.text}
                  </span>
                </button>
              );
            })}
          </div>
        </article>

        {/* Bottom Navigation Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#13161F] px-5 py-3.5">
          <Button
            type="button"
            variant="secondary"
            disabled={currentIndex === 0 || submitting}
            onClick={() => navigateTo(currentIndex - 1)}
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </Button>

          <span className="hidden font-mono text-xs text-[#646E80] sm:inline">
            Shortcuts: A–D answer &bull; F flag &bull; &larr;/&rarr; navigate
          </span>

          {currentIndex < items.length - 1 ? (
            <Button
              type="button"
              disabled={submitting}
              onClick={() => navigateTo(currentIndex + 1)}
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              type="button"
              variant="success"
              disabled={submitting}
              onClick={() => setConfirmSubmitOpen(true)}
            >
              <Send className="h-4 w-4" />
              Review &amp; Submit
            </Button>
          )}
        </div>
      </main>

      {/* Initial Fullscreen Prompt Modal */}
      <Dialog
        open={showStartFullscreenPrompt}
        onOpenChange={setShowStartFullscreenPrompt}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Enter Proctor Fullscreen Mode</DialogTitle>
            <DialogDescription>
              Your timer is running for {subjectName}. Enter fullscreen mode to
              eliminate distractions under standard board testing conditions.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setShowStartFullscreenPrompt(false)}
            >
              Continue Windowed
            </Button>
            <Button type="button" onClick={requestExamFullscreen}>
              <Maximize2 className="h-4 w-4" />
              Enter Fullscreen
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Manual Submit Confirmation Modal */}
      <Dialog open={confirmSubmitOpen} onOpenChange={setConfirmSubmitOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Submit {subjectName}?</DialogTitle>
            <DialogDescription>
              Once submitted, this subject session is permanently locked and
              scored. You cannot return to edit your answers.
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-3 gap-2 rounded-lg border border-white/[0.08] bg-[#181C26] p-3 text-center text-xs">
            <div>
              <p className="text-[#9AA3B2]">Answered</p>
              <p className="mt-1 font-mono text-base font-semibold text-[#7FD1B8] tabular-nums">
                {answeredCount}
              </p>
            </div>
            <div>
              <p className="text-[#9AA3B2]">Flagged</p>
              <p className="mt-1 font-mono text-base font-semibold text-[#E3C17D] tabular-nums">
                {flaggedCount}
              </p>
            </div>
            <div>
              <p className="text-[#9AA3B2]">Unanswered</p>
              <p className="mt-1 font-mono text-base font-semibold text-[#F3F5F8] tabular-nums">
                {items.length - answeredCount}
              </p>
            </div>
          </div>

          {submitError ? (
            <p className="text-xs text-[#E69A9A]">{submitError}</p>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              disabled={submitting}
              onClick={() => setConfirmSubmitOpen(false)}
            >
              Return to Exam
            </Button>
            <Button
              type="button"
              disabled={submitting}
              onClick={() => submitSession(false)}
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              {submitting ? "Grading & Locking..." : "Confirm Final Submit"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Hard Auto-Submit ("Pencils Up!") Modal */}
      <Dialog open={pencilsUpOpen}>
        <DialogContent className="max-w-md [&>button]:hidden">
          <DialogHeader>
            <DialogTitle>Pencils Up! Time Has Expired</DialogTitle>
            <DialogDescription>
              Pencils Up! Submitting your answer sheet...
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center gap-3 rounded-lg border border-white/[0.08] bg-[#181C26] p-4 text-xs text-[#9AA3B2]">
            <Loader2 className="h-4 w-4 animate-spin text-[#A8C6E8]" />
            <span>
              All inputs are locked. Recording final OMR responses and
              computing your subject rating.
            </span>
          </div>
        </DialogContent>
      </Dialog>

      {/* OMR Slide-Over Drawer */}
      <OmrDrawer
        open={omrOpen}
        onClose={() => setOmrOpen(false)}
        items={omrItems}
        currentIndex={currentIndex}
        onJumpToItem={navigateTo}
        onSelectBubble={selectOption}
        disabled={submitting}
      />

      {/* Config-Driven Toolkits */}
      {toolkitConfig.scientific_calculator ? (
        <ScientificCalculator
          open={calcOpen}
          onClose={() => setCalcOpen(false)}
        />
      ) : null}

      {toolkitConfig.scratchpad ? (
        <ScratchpadPanel
          open={scratchpadOpen}
          onClose={() => setScratchpadOpen(false)}
          notes={scratchpadNotes}
          onChangeNotes={setScratchpadNotes}
          disabled={submitting}
        />
      ) : null}
    </div>
  );
}
