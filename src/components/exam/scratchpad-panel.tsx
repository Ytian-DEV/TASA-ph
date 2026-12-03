"use client";

import { X, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

interface ScratchpadPanelProps {
  open: boolean;
  onClose: () => void;
  notes: string;
  onChangeNotes: (notes: string) => void;
  disabled?: boolean;
}

export function ScratchpadPanel({
  open,
  onClose,
  notes,
  onChangeNotes,
  disabled = false,
}: ScratchpadPanelProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-label="Digital Scratchpad"
      className="fixed bottom-6 left-6 z-40 w-[calc(100%-3rem)] max-w-sm rounded-xl border border-white/12 bg-[#13161F] shadow-2xl"
    >
      <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
        <div>
          <h3 className="text-sm font-semibold text-[#F3F5F8]">
            Digital Scratchpad
          </h3>
          <p className="text-[11px] text-[#9AA3B2]">
            Auto-saved locally &amp; synced with your session
          </p>
        </div>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-[#9AA3B2] hover:text-[#E69A9A]"
            disabled={disabled || !notes}
            onClick={() => onChangeNotes("")}
            aria-label="Clear scratchpad"
            title="Clear scratchpad"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={onClose}
            aria-label="Close Scratchpad"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="p-3">
        <Textarea
          value={notes}
          disabled={disabled}
          onChange={(e) => onChangeNotes(e.target.value)}
          placeholder="Work out fertilizer computations, FCR ratios, marketing margins, or formulas here..."
          className="min-h-[220px] resize-y font-mono text-xs leading-relaxed"
        />
      </div>
    </div>
  );
}
