"use client";

import { useMemo, useState } from "react";
import { Upload, FileJson, FileSpreadsheet, Loader2, CheckCircle2 } from "lucide-react";
import {
  parseQuestionsCsv,
  parseQuestionsJson,
  SAMPLE_CSV_TEMPLATE,
  SAMPLE_JSON_TEMPLATE,
} from "@/lib/validation/questions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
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

interface BulkQuestionImporterProps {
  subjectId: string;
  subjectName: string;
  selectedDocId: string | null;
  onImported: (count: number) => void;
}

export function BulkQuestionImporter({
  subjectId,
  subjectName,
  selectedDocId,
  onImported,
}: BulkQuestionImporterProps) {
  const [format, setFormat] = useState<"json" | "csv">("json");
  const [rawInput, setRawInput] = useState("");
  const [importing, setImporting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [successCount, setSuccessCount] = useState<number | null>(null);

  const parsed = useMemo(() => {
    if (!rawInput.trim()) {
      return { validRows: [], errors: [] };
    }
    return format === "json"
      ? parseQuestionsJson(rawInput)
      : parseQuestionsCsv(rawInput);
  }, [format, rawInput]);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    if (file.name.toLowerCase().endsWith(".csv")) {
      setFormat("csv");
    } else if (file.name.toLowerCase().endsWith(".json")) {
      setFormat("json");
    }
    setRawInput(text);
    setSuccessCount(null);
    setServerError(null);
  }

  async function handleImport() {
    if (parsed.validRows.length === 0) return;
    setImporting(true);
    setServerError(null);
    setSuccessCount(null);

    try {
      const res = await fetch("/api/admin/questions/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject_id: subjectId,
          source_document_id: selectedDocId,
          questions: parsed.validRows,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setServerError(data.error || "Bulk import failed.");
        return;
      }

      const count = Number(data.insertedCount ?? parsed.validRows.length);
      setSuccessCount(count);
      setRawInput("");
      onImported(count);
    } catch {
      setServerError("Network error while importing questions.");
    } finally {
      setImporting(false);
    }
  }

  return (
    <Card>
      <CardHeader className="pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base">
              JSON / CSV Bulk Question Importer
            </CardTitle>
            <CardDescription className="text-xs">
              Rapidly load vetted questions into{" "}
              <span className="text-[#F3F5F8]">{subjectName}</span> (up to 250
              items per batch).
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant={format === "json" ? "default" : "secondary"}
              onClick={() => setFormat("json")}
            >
              <FileJson className="h-3.5 w-3.5" />
              JSON
            </Button>
            <Button
              type="button"
              size="sm"
              variant={format === "csv" ? "default" : "secondary"}
              onClick={() => setFormat("csv")}
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              CSV
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {serverError ? (
          <Alert variant="destructive">
            <AlertDescription>{serverError}</AlertDescription>
          </Alert>
        ) : null}

        {successCount !== null ? (
          <Alert variant="success">
            <CheckCircle2 className="h-4 w-4" />
            <AlertTitle>Batch Imported</AlertTitle>
            <AlertDescription>
              Successfully inserted {successCount} questions into {subjectName}.
            </AlertDescription>
          </Alert>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/10 bg-[#181C26] px-3 py-1.5 text-xs font-medium text-[#F3F5F8] hover:bg-[#202634]">
            <Upload className="h-3.5 w-3.5" />
            Load .json or .csv file
            <input
              type="file"
              accept=".json,.csv,application/json,text/csv"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() =>
              setRawInput(
                format === "json" ? SAMPLE_JSON_TEMPLATE : SAMPLE_CSV_TEMPLATE
              )
            }
          >
            Load {format.toUpperCase()} Sample Template
          </Button>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="bulk-payload">
            {format.toUpperCase()} Payload
          </Label>
          <Textarea
            id="bulk-payload"
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            placeholder={
              format === "json"
                ? 'Paste JSON array [{ "stem": "...", "choice_a": "...", ... }]'
                : "Paste CSV with header: stem,choice_a,choice_b,choice_c,choice_d,correct_option,rationalization,tos_topic,difficulty,status"
            }
            className="min-h-[220px] font-mono text-xs leading-relaxed"
          />
        </div>

        {/* Live Validation Summary */}
        {rawInput.trim() ? (
          <div className="space-y-2 rounded-lg border border-white/[0.08] bg-[#181C26] p-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium text-[#F3F5F8]">
                Validation Preview
              </span>
              <div className="flex items-center gap-2">
                <Badge variant="success" className="font-mono">
                  {parsed.validRows.length} valid
                </Badge>
                {parsed.errors.length > 0 ? (
                  <Badge variant="destructive" className="font-mono">
                    {parsed.errors.length} invalid
                  </Badge>
                ) : null}
              </div>
            </div>

            {parsed.errors.length > 0 ? (
              <ul className="max-h-28 space-y-1 overflow-y-auto pt-1 font-mono text-[11px] text-[#E69A9A]">
                {parsed.errors.slice(0, 10).map((err, i) => (
                  <li key={i}>
                    Row {err.row}: {err.message}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}

        <Button
          type="button"
          className="w-full"
          disabled={
            importing ||
            parsed.validRows.length === 0 ||
            parsed.errors.length > 0
          }
          onClick={handleImport}
        >
          {importing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Upload className="h-4 w-4" />
          )}
          {importing
            ? "Importing Batch..."
            : `Import ${parsed.validRows.length} Valid Question${
                parsed.validRows.length === 1 ? "" : "s"
              }`}
        </Button>
      </CardContent>
    </Card>
  );
}
