"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { PdfReferencePane } from "./pdf-reference-pane";
import { QuestionBuilderForm } from "./question-builder-form";
import { BulkQuestionImporter } from "./bulk-question-importer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type {
  QuestionRow,
  SourceDocumentRow,
  SubjectRow,
} from "@/types/database";

interface AdminStudioWorkspaceProps {
  subjects: SubjectRow[];
  initialDocuments: SourceDocumentRow[];
  initialCountsBySubject: Record<string, number>;
}

export function AdminStudioWorkspace({
  subjects,
  initialDocuments,
  initialCountsBySubject,
}: AdminStudioWorkspaceProps) {
  const [activeSubjectId, setActiveSubjectId] = useState<string>(
    subjects[0]?.id ?? ""
  );
  const [documents, setDocuments] =
    useState<SourceDocumentRow[]>(initialDocuments);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(
    initialDocuments.find((d) => d.subject_id === subjects[0]?.id)?.id ?? null
  );
  const [counts, setCounts] = useState<Record<string, number>>(
    initialCountsBySubject
  );

  const activeSubject =
    subjects.find((s) => s.id === activeSubjectId) ?? subjects[0];

  function handleSubjectChange(nextSubjectId: string) {
    setActiveSubjectId(nextSubjectId);
    const matchingDoc = documents.find((d) => d.subject_id === nextSubjectId);
    setSelectedDocId(matchingDoc?.id ?? null);
  }

  function handleQuestionCreated(question: QuestionRow) {
    setCounts((prev) => ({
      ...prev,
      [question.subject_id]: (prev[question.subject_id] ?? 0) + 1,
    }));
  }

  function handleBulkImported(insertedCount: number) {
    if (!activeSubject) return;
    setCounts((prev) => ({
      ...prev,
      [activeSubject.id]: (prev[activeSubject.id] ?? 0) + insertedCount,
    }));
  }

  if (!activeSubject) {
    return (
      <div className="rounded-xl border border-white/10 bg-[#13161F] p-8 text-center text-sm text-[#9AA3B2]">
        No subjects found. Run <code>supabase/seed_agle.sql</code> first.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Studio Subject Selector Toolbar */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#13161F] p-4 sm:flex-row sm:items-end">
        <div className="w-full max-w-md space-y-1.5">
          <Label>Active AgLE Subject Workspace</Label>
          <Select value={activeSubject.id} onValueChange={handleSubjectChange}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {subjects.map((subject) => (
                <SelectItem key={subject.id} value={subject.id}>
                  Day {subject.exam_day} {subject.session_block} •{" "}
                  {subject.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Badge variant="muted" className="font-mono tabular-nums">
            {counts[activeSubject.id] ?? 0} total items in bank
          </Badge>
          <Button asChild variant="secondary" size="sm">
            <Link href="/admin/questions">
              Open Question Bank Table
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>

      {/* Side-by-Side Authoring Layout */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <PdfReferencePane
            subjectId={activeSubject.id}
            subjectName={activeSubject.name}
            documents={documents}
            selectedDocId={selectedDocId}
            onSelectDoc={setSelectedDocId}
            onDocumentsChange={setDocuments}
          />
        </div>

        <div className="lg:col-span-6">
          <Tabs defaultValue="builder" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="builder">Single Question Builder</TabsTrigger>
              <TabsTrigger value="bulk">Bulk Importer (JSON / CSV)</TabsTrigger>
            </TabsList>

            <TabsContent value="builder">
              <QuestionBuilderForm
                subjectId={activeSubject.id}
                subjectName={activeSubject.name}
                sourceDocuments={documents}
                selectedDocId={selectedDocId}
                onQuestionCreated={handleQuestionCreated}
              />
            </TabsContent>

            <TabsContent value="bulk">
              <BulkQuestionImporter
                subjectId={activeSubject.id}
                subjectName={activeSubject.name}
                selectedDocId={selectedDocId}
                onImported={handleBulkImported}
              />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
