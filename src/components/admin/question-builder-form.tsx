"use client";

import { useState } from "react";
import { Loader2, PlusCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type {
  QuestionDifficulty,
  QuestionOption,
  QuestionRow,
  QuestionStatus,
  SourceDocumentRow,
} from "@/types/database";

interface QuestionBuilderFormProps {
  subjectId: string;
  subjectName: string;
  sourceDocuments: SourceDocumentRow[];
  selectedDocId: string | null;
  onQuestionCreated: (question: QuestionRow) => void;
}

export function QuestionBuilderForm({
  subjectId,
  subjectName,
  sourceDocuments,
  selectedDocId,
  onQuestionCreated,
}: QuestionBuilderFormProps) {
  const [stem, setStem] = useState("");
  const [choiceA, setChoiceA] = useState("");
  const [choiceB, setChoiceB] = useState("");
  const [choiceC, setChoiceC] = useState("");
  const [choiceD, setChoiceD] = useState("");
  const [correctOption, setCorrectOption] = useState<QuestionOption>("A");
  const [rationalization, setRationalization] = useState("");
  const [tosTopic, setTosTopic] = useState("");
  const [difficulty, setDifficulty] = useState<QuestionDifficulty>("medium");
  const [status, setStatus] = useState<QuestionStatus>("published");
  const [linkedDocId, setLinkedDocId] = useState<string>(
    selectedDocId ?? "none"
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const subjectDocs = sourceDocuments.filter((d) => d.subject_id === subjectId);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/admin/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject_id: subjectId,
          source_document_id:
            linkedDocId && linkedDocId !== "none" ? linkedDocId : null,
          stem,
          choice_a: choiceA,
          choice_b: choiceB,
          choice_c: choiceC,
          choice_d: choiceD,
          correct_option: correctOption,
          rationalization,
          tos_topic: tosTopic.trim() || null,
          difficulty,
          status,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save question.");
        return;
      }

      onQuestionCreated(data.question);
      setStem("");
      setChoiceA("");
      setChoiceB("");
      setChoiceC("");
      setChoiceD("");
      setRationalization("");
      setSuccessMsg(
        `Saved original ${subjectName} question as "${status}".`
      );
    } catch {
      setError("Network error while saving question.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle className="text-base">
          Original TOS-Aligned MCQ Builder
        </CardTitle>
        <CardDescription className="text-xs">
          Author original questions for{" "}
          <span className="text-[#F3F5F8]">{subjectName}</span> while
          cross-checking your extracted reference material on the left.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error ? (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          {successMsg ? (
            <Alert variant="success">
              <CheckCircle2 className="h-4 w-4" />
              <AlertTitle>Question Added</AlertTitle>
              <AlertDescription>{successMsg}</AlertDescription>
            </Alert>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="q-stem">Question Stem</Label>
            <Textarea
              id="q-stem"
              value={stem}
              onChange={(e) => setStem(e.target.value)}
              placeholder="Write a clear, original licensure-level scenario or technical stem..."
              className="min-h-[100px]"
              required
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="choice-a">Choice A</Label>
              <Input
                id="choice-a"
                value={choiceA}
                onChange={(e) => setChoiceA(e.target.value)}
                placeholder="Option A"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="choice-b">Choice B</Label>
              <Input
                id="choice-b"
                value={choiceB}
                onChange={(e) => setChoiceB(e.target.value)}
                placeholder="Option B"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="choice-c">Choice C</Label>
              <Input
                id="choice-c"
                value={choiceC}
                onChange={(e) => setChoiceC(e.target.value)}
                placeholder="Option C"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="choice-d">Choice D</Label>
              <Input
                id="choice-d"
                value={choiceD}
                onChange={(e) => setChoiceD(e.target.value)}
                placeholder="Option D"
                required
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Correct Answer</Label>
              <Select
                value={correctOption}
                onValueChange={(v) => setCorrectOption(v as QuestionOption)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="A">Option A</SelectItem>
                  <SelectItem value="B">Option B</SelectItem>
                  <SelectItem value="C">Option C</SelectItem>
                  <SelectItem value="D">Option D</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Difficulty</Label>
              <Select
                value={difficulty}
                onValueChange={(v) => setDifficulty(v as QuestionDifficulty)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="easy">Easy</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="hard">Hard</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Publish Status</Label>
              <Select
                value={status}
                onValueChange={(v) => setStatus(v as QuestionStatus)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="published">Published</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="tos-topic">TOS Topic Tag</Label>
              <Input
                id="tos-topic"
                value={tosTopic}
                onChange={(e) => setTosTopic(e.target.value)}
                placeholder="e.g., Soil Fertility & Liming"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Linked Source Reference (Optional)</Label>
              <Select value={linkedDocId} onValueChange={setLinkedDocId}>
                <SelectTrigger>
                  <SelectValue placeholder="None" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {subjectDocs.map((doc) => (
                    <SelectItem key={doc.id} value={doc.id}>
                      {doc.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="q-rationalization">Detailed Rationalization</Label>
            <Textarea
              id="q-rationalization"
              value={rationalization}
              onChange={(e) => setRationalization(e.target.value)}
              placeholder="Explain why the correct answer holds and why distractors are incorrect..."
              className="min-h-[96px]"
              required
            />
          </div>

          <Button type="submit" disabled={submitting} className="w-full">
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <PlusCircle className="h-4 w-4" />
            )}
            {submitting ? "Saving Question..." : "Save Question to Bank"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
