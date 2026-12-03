"use client";

import { useRef, useState } from "react";
import { GripHorizontal, X, Delete } from "lucide-react";
import { evaluateMathExpression, type AngleUnit } from "@/lib/exam/calculator";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ScientificCalculatorProps {
  open: boolean;
  onClose: () => void;
}

export function ScientificCalculator({
  open,
  onClose,
}: ScientificCalculatorProps) {
  const [expression, setExpression] = useState("");
  const [displayResult, setDisplayResult] = useState("0");
  const [errorText, setErrorText] = useState<string | null>(null);
  const [angleUnit, setAngleUnit] = useState<AngleUnit>("DEG");

  // Drag offset state
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragOrigin = useRef<{
    startX: number;
    startY: number;
    baseX: number;
    baseY: number;
  } | null>(null);

  if (!open) return null;

  function appendToken(token: string) {
    setErrorText(null);
    setExpression((prev) => prev + token);
  }

  function handleClearEntry() {
    setErrorText(null);
    setExpression((prev) => prev.slice(0, -1));
  }

  function handleAllClear() {
    setErrorText(null);
    setExpression("");
    setDisplayResult("0");
  }

  function handleEvaluate() {
    if (!expression.trim()) return;
    try {
      const value = evaluateMathExpression(expression, angleUnit);
      const formatted = String(value);
      setDisplayResult(formatted);
      setExpression(formatted);
      setErrorText(null);
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : "Syntax Error");
    }
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    dragOrigin.current = {
      startX: e.clientX,
      startY: e.clientY,
      baseX: offset.x,
      baseY: offset.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragOrigin.current) return;
    const dx = e.clientX - dragOrigin.current.startX;
    const dy = e.clientY - dragOrigin.current.startY;
    setOffset({
      x: dragOrigin.current.baseX + dx,
      y: dragOrigin.current.baseY + dy,
    });
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    dragOrigin.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  }

  const scientificKeys = [
    { label: "sin", insert: "sin(" },
    { label: "cos", insert: "cos(" },
    { label: "tan", insert: "tan(" },
    { label: "log", insert: "log(" },
    { label: "ln", insert: "ln(" },
    { label: "√", insert: "sqrt(" },
    { label: "x²", insert: "^2" },
    { label: "xʸ", insert: "^" },
    { label: "(", insert: "(" },
    { label: ")", insert: ")" },
  ];

  const mainKeys = [
    { label: "7", action: () => appendToken("7") },
    { label: "8", action: () => appendToken("8") },
    { label: "9", action: () => appendToken("9") },
    { label: "÷", action: () => appendToken("/"), accent: true },
    { label: "4", action: () => appendToken("4") },
    { label: "5", action: () => appendToken("5") },
    { label: "6", action: () => appendToken("6") },
    { label: "×", action: () => appendToken("*"), accent: true },
    { label: "1", action: () => appendToken("1") },
    { label: "2", action: () => appendToken("2") },
    { label: "3", action: () => appendToken("3") },
    { label: "-", action: () => appendToken("-"), accent: true },
    { label: "0", action: () => appendToken("0") },
    { label: ".", action: () => appendToken(".") },
    { label: "%", action: () => appendToken("%") },
    { label: "+", action: () => appendToken("+"), accent: true },
  ];

  return (
    <div
      role="dialog"
      aria-label="Scientific Calculator"
      style={{ transform: `translate(${offset.x}px, ${offset.y}px)` }}
      className="fixed bottom-6 right-6 z-40 w-80 rounded-xl border border-white/12 bg-[#13161F] shadow-2xl"
    >
      {/* Drag Handle Header */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className="flex cursor-grab items-center justify-between border-b border-white/[0.08] px-3.5 py-2.5 active:cursor-grabbing select-none"
      >
        <div className="flex items-center gap-2 text-xs font-medium text-[#9AA3B2]">
          <GripHorizontal className="h-4 w-4 text-[#646E80]" />
          <span>Scientific Calculator</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              setAngleUnit((prev) => (prev === "DEG" ? "RAD" : "DEG"))
            }
            className="rounded border border-white/10 bg-[#181C26] px-2 py-0.5 font-mono text-[10px] font-medium text-[#A8C6E8] hover:border-white/25 cursor-pointer"
          >
            {angleUnit}
          </button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={onClose}
            aria-label="Close Calculator"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Screen */}
      <div className="border-b border-white/[0.08] bg-[#181C26] px-4 py-3 text-right">
        <div className="min-h-[18px] truncate font-mono text-xs text-[#9AA3B2]">
          {expression || "0"}
        </div>
        <div className="mt-1 truncate font-mono text-2xl font-semibold text-[#F3F5F8] tabular-nums">
          {errorText ? (
            <span className="text-sm text-[#E69A9A]">{errorText}</span>
          ) : (
            displayResult
          )}
        </div>
      </div>

      {/* Keypad */}
      <div className="space-y-2 p-3">
        {/* Scientific row */}
        <div className="grid grid-cols-5 gap-1.5">
          {scientificKeys.map((key) => (
            <button
              key={key.label}
              type="button"
              onClick={() => appendToken(key.insert)}
              className="h-8 rounded-md border border-white/[0.08] bg-[#181C26] font-mono text-xs text-[#A8C6E8] hover:bg-[#202634] cursor-pointer"
            >
              {key.label}
            </button>
          ))}
        </div>

        {/* Control row */}
        <div className="grid grid-cols-4 gap-1.5">
          <button
            type="button"
            onClick={() => appendToken("pi")}
            className="h-9 rounded-md border border-white/[0.08] bg-[#181C26] font-mono text-xs text-[#9AA3B2] hover:bg-[#202634] cursor-pointer"
          >
            π
          </button>
          <button
            type="button"
            onClick={handleClearEntry}
            className="flex h-9 items-center justify-center rounded-md border border-white/[0.08] bg-[#181C26] text-[#9AA3B2] hover:bg-[#202634] cursor-pointer"
            aria-label="Backspace"
          >
            <Delete className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleAllClear}
            className="h-9 rounded-md border border-[#B84A4A]/40 bg-[#B84A4A]/15 font-mono text-xs font-medium text-[#E69A9A] hover:bg-[#B84A4A]/25 cursor-pointer"
          >
            AC
          </button>
          <button
            type="button"
            onClick={handleEvaluate}
            className="h-9 rounded-md border border-[#4A7EB5]/40 bg-[#3B6EA5] font-mono text-sm font-semibold text-[#F3F5F8] hover:bg-[#4A7EB5] cursor-pointer"
          >
            =
          </button>
        </div>

        {/* Standard digits & operators */}
        <div className="grid grid-cols-4 gap-1.5">
          {mainKeys.map((key) => (
            <button
              key={key.label}
              type="button"
              onClick={key.action}
              className={cn(
                "h-10 rounded-md border font-mono text-sm font-medium transition-colors cursor-pointer",
                key.accent
                  ? "border-white/12 bg-[#1D2330] text-[#A8C6E8] hover:bg-[#252D3D]"
                  : "border-white/[0.08] bg-[#181C26] text-[#F3F5F8] hover:bg-[#202634]"
              )}
            >
              {key.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
