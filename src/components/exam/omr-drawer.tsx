"use client";

import { Flag, X } from "lucide-react";
import type { QuestionOption } from "@/types/database";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface OmrItemState {
  answerId: string;
  itemNumber: number;
  selectedOption: QuestionOption | null;
  isFlagged: boolean;
}

interface OmrDrawerProps {
  open: boolean;
  onClose: () => void;
  items: OmrItemState[];
  currentIndex: number;
  onJumpToItem: (index: number) => void;
  onSelectBubble: (index: number, option: QuestionOption) => void;
  disabled?: boolean;
}

const OPTIONS: QuestionOption[] = ["A", "B", "C", "D"];

export function OmrDrawer({
  open,
  onClose,
  items,
  currentIndex,
  onJumpToItem,
  onSelectBubble,
  disabled = false,
}: OmrDrawerProps) {
  if (!open) return null;

  const answeredCount = items.filter((i) => i.selectedOption !== null).length;
  const flaggedCount = items.filter((i) => i.isFlagged).length;
  const unansweredCount = items.length - answeredCount;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close OMR Drawer"
        onClick={onClose}
        className="fixed inset-0 bg-black/60 cursor-pointer"
      />

      {/* Translucent Liquid Glass Slide-Over Drawer */}
      <aside
        aria-label="OMR Answer Sheet Drawer"
        className="glass-hud relative z-10 flex h-full w-full max-w-md flex-col border-l border-white/10 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-[#F3F5F8]">
              OMR / Scantron Answer Sheet
            </h2>
            <p className="text-xs text-[#9AA3B2] tabular-nums">
              {answeredCount}/{items.length} shaded &bull; {flaggedCount}{" "}
              flagged &bull; {unansweredCount} blank
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Close OMR Drawer"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-3 border-b border-white/[0.08] px-5 py-2.5 text-[11px] text-[#9AA3B2]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#3B6EA5]" />
            Current
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#2E8B6E]" />
            Answered
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#B5893D]" />
            Flagged
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border border-white/25 bg-[#181C26]" />
            Unanswered
          </span>
        </div>

        {/* Scrollable OMR Bubble Rows */}
        <div className="flex-1 space-y-1.5 overflow-y-auto px-4 py-3">
          {items.map((item, idx) => {
            const isCurrent = idx === currentIndex;
            const isAnswered = item.selectedOption !== null;

            return (
              <div
                key={item.answerId}
                className={cn(
                  "flex items-center justify-between gap-2 rounded-lg border px-3 py-2 transition-colors",
                  isCurrent
                    ? "border-[#3B6EA5] bg-[#3B6EA5]/15"
                    : item.isFlagged
                      ? "border-[#B5893D]/45 bg-[#B5893D]/10"
                      : isAnswered
                        ? "border-[#2E8B6E]/35 bg-[#13161F]/90"
                        : "border-white/[0.07] bg-[#13161F]/70"
                )}
              >
                <button
                  type="button"
                  onClick={() => {
                    onJumpToItem(idx);
                    onClose();
                  }}
                  className="flex min-w-[74px] items-center gap-2 text-left font-mono text-xs font-medium text-[#F3F5F8] hover:text-[#A8C6E8] cursor-pointer tabular-nums"
                >
                  <span>#{String(item.itemNumber).padStart(3, "0")}</span>
                  {item.isFlagged ? (
                    <Flag className="h-3 w-3 text-[#E3C17D]" />
                  ) : null}
                </button>

                <div className="flex items-center gap-2">
                  {OPTIONS.map((opt) => {
                    const shaded = item.selectedOption === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={disabled}
                        onClick={() => onSelectBubble(idx, opt)}
                        aria-label={`Item ${item.itemNumber} Option ${opt}`}
                        className={cn(
                          "flex h-7 w-7 items-center justify-center rounded-full border font-mono text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed",
                          shaded
                            ? "border-[#3B6EA5] bg-[#3B6EA5] text-[#F3F5F8]"
                            : "border-white/15 bg-[#181C26] text-[#9AA3B2] hover:border-white/35 hover:text-[#F3F5F8]"
                        )}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </aside>
    </div>
  );
}
