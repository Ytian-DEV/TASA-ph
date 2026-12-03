"use client";

import { useMemo, useRef, useState } from "react";
import {
  Upload,
  FileText,
  Trash2,
  Search,
  Edit3,
  Save,
  Loader2,
  Lock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { SourceDocumentRow } from "@/types/database";
import { cn } from "@/lib/utils";

interface PdfReferencePaneProps {
  subjectId: string;
  subjectName: string;
  documents: SourceDocumentRow[];
  selectedDocId: string | null;
  onSelectDoc: (docId: string | null) => void;
  onDocumentsChange: (docs: SourceDocumentRow[]) => void;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function PdfReferencePane({
  subjectId,
  subjectName,
  documents,
  selectedDocId,
  onSelectDoc,
  onDocumentsChange,
}: PdfReferencePaneProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [title, setTitle] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  // Inline manual text paste / edit state for scanned PDFs
  const [editingText, setEditingText] = useState(false);
  const [draftText, setDraftText] = useState("");
  const [savingText, setSavingText] = useState(false);

  const subjectDocs = useMemo(
    () => documents.filter((d) => d.subject_id === subjectId),
    [documents, subjectId]
  );

  const activeDoc = useMemo(
    () => subjectDocs.find((d) => d.id === selectedDocId) ?? subjectDocs[0] ?? null,
    [subjectDocs, selectedDocId]
  );

  const filteredLines = useMemo(() => {
    const raw = activeDoc?.extracted_text ?? "";
    if (!raw) return [];
    const lines = raw.split(/\r?\n/);
    const q = searchTerm.trim().toLowerCase();
    if (!q) return lines;
    return lines.filter((line) => line.toLowerCase().includes(q));
  }, [activeDoc?.extracted_text, searchTerm]);

  async function handleUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!selectedFile) {
      setError("Choose a PDF file to upload.");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("subjectId", subjectId);
      if (title.trim()) {
        formData.append("title", title.trim());
      }

      const res = await fetch("/api/admin/pdfs", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to upload reference PDF.");
        return;
      }

      const created: SourceDocumentRow = data.document;
      onDocumentsChange([created, ...documents]);
      onSelectDoc(created.id);
      setTitle("");
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch {
      setError("Network error while uploading PDF.");
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(docId: string) {
    setError(null);
    setDeletingId(docId);
    try {
      const res = await fetch(`/api/admin/pdfs/${docId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to delete reference PDF.");
        return;
      }
      const nextDocs = documents.filter((d) => d.id !== docId);
      onDocumentsChange(nextDocs);
      if (selectedDocId === docId) {
        const nextForSubject = nextDocs.find((d) => d.subject_id === subjectId);
        onSelectDoc(nextForSubject?.id ?? null);
      }
    } catch {
      setError("Network error while deleting reference PDF.");
    } finally {
      setDeletingId(null);
    }
  }

  function startEditingText() {
    if (!activeDoc) return;
    setDraftText(activeDoc.extracted_text ?? "");
    setEditingText(true);
  }

  async function handleSaveManualText() {
    if (!activeDoc) return;
    setError(null);
    setSavingText(true);
    try {
      const res = await fetch(`/api/admin/pdfs/${activeDoc.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          extracted_text: draftText,
          extraction_status:
            draftText.trim().length > 0 ? "manual_paste" : "failed",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to update extracted text.");
        return;
      }

      const updated: SourceDocumentRow = data.document;
      onDocumentsChange(
        documents.map((d) => (d.id === updated.id ? updated : d))
      );
      setEditingText(false);
    } catch {
      setError("Network error while saving reference text.");
    } finally {
      setSavingText(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Private Upload Card */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Lock className="h-4 w-4 text-[#A8C6E8]" />
              Subject Reference PDFs
            </CardTitle>
            <Badge variant="muted" className="font-mono text-[11px]">
              bucket: admin-pdfs (private)
            </Badge>
          </div>
          <CardDescription className="text-xs">
            Upload reference materials for{" "}
            <span className="text-[#F3F5F8]">{subjectName}</span>. Files stay
            private (RA 8293 compliant) and extract text for side-by-side
            authoring.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {error ? (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          <form onSubmit={handleUpload} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="pdf-title">Reference Title</Label>
                <Input
                  id="pdf-title"
                  placeholder="e.g., RA 12215 Crop Science TOS"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pdf-file">PDF File (max 50 MB)</Label>
                <Input
                  ref={fileInputRef}
                  id="pdf-file"
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                  className="file:mr-3 file:rounded-md file:border-0 file:bg-[#13161F] file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-[#F3F5F8]"
                />
              </div>
            </div>
            <Button
              type="submit"
              size="sm"
              disabled={uploading || !selectedFile}
              className="w-full sm:w-auto"
            >
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              {uploading ? "Uploading & Extracting..." : "Upload Reference PDF"}
            </Button>
          </form>

          {/* Document Selector List */}
          {subjectDocs.length > 0 ? (
            <div className="space-y-2 border-t border-white/[0.06] pt-3">
              <Label>Saved Subject References ({subjectDocs.length})</Label>
              <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
                {subjectDocs.map((doc) => {
                  const active = activeDoc?.id === doc.id;
                  return (
                    <div
                      key={doc.id}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs transition-colors",
                        active
                          ? "border-[#3B6EA5] bg-[#181C26]"
                          : "border-white/[0.06] bg-[#181C26]/50 hover:bg-[#181C26]"
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setEditingText(false);
                          onSelectDoc(doc.id);
                        }}
                        className="flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer"
                      >
                        <FileText className="h-3.5 w-3.5 shrink-0 text-[#A8C6E8]" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-[#F3F5F8]">
                            {doc.title}
                          </p>
                          <p className="truncate font-mono text-[11px] text-[#646E80]">
                            {formatFileSize(doc.file_size_bytes)}
                            {doc.page_count ? ` • ${doc.page_count}p` : ""} •{" "}
                            {doc.extraction_status}
                          </p>
                        </div>
                      </button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-[#9AA3B2] hover:text-[#E69A9A]"
                        disabled={deletingId === doc.id}
                        onClick={() => handleDelete(doc.id)}
                        aria-label={`Delete ${doc.title}`}
                      >
                        {deletingId === doc.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                      </Button>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-white/10 bg-[#181C26]/40 p-4 text-center text-xs text-[#646E80]">
              No PDFs uploaded yet for {subjectName}. Upload a reference PDF
              above to inspect extracted text side-by-side.
            </div>
          )}
        </CardContent>
      </Card>

      {/* Extracted Text Reader (Solid Neutral Surface) */}
      <Card className="flex-1">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">
                {activeDoc ? activeDoc.title : "Reference Text Reader"}
              </CardTitle>
              <CardDescription className="text-xs">
                {activeDoc
                  ? `Status: ${activeDoc.extraction_status}${
                      activeDoc.page_count
                        ? ` • ${activeDoc.page_count} pages`
                        : ""
                    }`
                  : "Select or upload a reference PDF to read extracted passages."}
              </CardDescription>
            </div>
            {activeDoc ? (
              <div className="flex items-center gap-2">
                {!editingText ? (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={startEditingText}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Paste / Edit Text
                  </Button>
                ) : (
                  <>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setEditingText(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleSaveManualText}
                      disabled={savingText}
                    >
                      {savingText ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Save className="h-3.5 w-3.5" />
                      )}
                      Save Text
                    </Button>
                  </>
                )}
              </div>
            ) : null}
          </div>

          {activeDoc && !editingText ? (
            <div className="relative pt-2">
              <Search className="pointer-events-none absolute left-3 top-5 h-3.5 w-3.5 text-[#646E80]" />
              <Input
                placeholder="Filter extracted lines..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="h-9 pl-8 text-xs"
              />
            </div>
          ) : null}
        </CardHeader>

        <CardContent>
          {!activeDoc ? (
            <div className="flex h-72 items-center justify-center rounded-lg border border-white/[0.06] bg-[#181C26] p-6 text-center text-xs text-[#646E80]">
              Upload a PDF or paste reference text once a document is created.
            </div>
          ) : editingText ? (
            <div className="space-y-2">
              <Label htmlFor="manual-reference-text">
                Reference Excerpt (Manual Paste / Cleanup)
              </Label>
              <Textarea
                id="manual-reference-text"
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                placeholder="Paste clean syllabus or scanned OCR text here..."
                className="min-h-[380px] font-mono text-xs leading-relaxed"
              />
            </div>
          ) : activeDoc.extracted_text ? (
            <div className="h-[420px] overflow-y-auto rounded-lg border border-white/[0.08] bg-[#181C26] p-4 font-sans text-xs leading-relaxed text-[#F3F5F8]">
              {filteredLines.length > 0 ? (
                filteredLines.map((line, idx) => (
                  <p key={idx} className="mb-1.5 whitespace-pre-wrap">
                    {line || "\u00A0"}
                  </p>
                ))
              ) : (
                <p className="text-[#646E80]">
                  No lines matched &ldquo;{searchTerm}&rdquo;.
                </p>
              )}
            </div>
          ) : (
            <div className="flex h-72 flex-col items-center justify-center gap-3 rounded-lg border border-white/[0.06] bg-[#181C26] p-6 text-center">
              <p className="text-xs text-[#9AA3B2]">
                No selectable text layer was found (this PDF may be scanned).
              </p>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={startEditingText}
              >
                <Edit3 className="h-3.5 w-3.5" />
                Paste Reference Text Manually
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
