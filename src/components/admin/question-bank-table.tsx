"use client";

import { useMemo, useState } from "react";
import { Search, Pencil, Trash2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type {
  QuestionDifficulty,
  QuestionOption,
  QuestionRow,
  QuestionStatus,
  SubjectRow,
} from "@/types/database";

interface QuestionBankTableProps {
  subjects: SubjectRow[];
  initialQuestions: QuestionRow[];
}

export function QuestionBankTable({
  subjects,
  initialQuestions,
}: QuestionBankTableProps) {
  const [questions, setQuestions] = useState<QuestionRow[]>(initialQuestions);
  const [searchQuery, setSearchQuery] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [difficultyFilter, setDifficultyFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Edit Modal State
  const [editingQuestion, setEditingQuestion] = useState<QuestionRow | null>(
    null
  );
  const [editStem, setEditStem] = useState("");
  const [editChoiceA, setEditChoiceA] = useState("");
  const [editChoiceB, setEditChoiceB] = useState("");
  const [editChoiceC, setEditChoiceC] = useState("");
  const [editChoiceD, setEditChoiceD] = useState("");
  const [editCorrect, setEditCorrect] = useState<QuestionOption>("A");
  const [editRationalization, setEditRationalization] = useState("");
  const [editTosTopic, setEditTosTopic] = useState("");
  const [editDifficulty, setEditDifficulty] =
    useState<QuestionDifficulty>("medium");
  const [editStatus, setEditStatus] = useState<QuestionStatus>("published");
  const [savingEdit, setSavingEdit] = useState(false);

  const subjectMap = useMemo(() => {
    const map = new Map<string, SubjectRow>();
    subjects.forEach((s) => map.set(s.id, s));
    return map;
  }, [subjects]);

  const filteredQuestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return questions.filter((item) => {
      if (subjectFilter !== "all" && item.subject_id !== subjectFilter) {
        return false;
      }
      if (difficultyFilter !== "all" && item.difficulty !== difficultyFilter) {
        return false;
      }
      if (statusFilter !== "all" && item.status !== statusFilter) {
        return false;
      }
      if (q) {
        const haystack = `${item.stem} ${item.tos_topic ?? ""} ${item.rationalization}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [questions, searchQuery, subjectFilter, difficultyFilter, statusFilter]);

  const stats = useMemo(() => {
    const published = questions.filter((q) => q.status === "published").length;
    const drafts = questions.length - published;
    return { total: questions.length, published, drafts };
  }, [questions]);

  function openEditModal(item: QuestionRow) {
    setEditingQuestion(item);
    setEditStem(item.stem);
    setEditChoiceA(item.choice_a);
    setEditChoiceB(item.choice_b);
    setEditChoiceC(item.choice_c);
    setEditChoiceD(item.choice_d);
    setEditCorrect(item.correct_option);
    setEditRationalization(item.rationalization);
    setEditTosTopic(item.tos_topic ?? "");
    setEditDifficulty(item.difficulty);
    setEditStatus(item.status);
    setError(null);
  }

  async function handleTogglePublish(item: QuestionRow, checked: boolean) {
    const nextStatus: QuestionStatus = checked ? "published" : "draft";
    setBusyId(item.id);
    setError(null);

    try {
      const res = await fetch(`/api/admin/questions/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to update publish status.");
        return;
      }
      setQuestions((prev) =>
        prev.map((q) => (q.id === item.id ? data.question : q))
      );
    } catch {
      setError("Network error updating publish status.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleSaveEdit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editingQuestion) return;

    setSavingEdit(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/questions/${editingQuestion.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stem: editStem,
          choice_a: editChoiceA,
          choice_b: editChoiceB,
          choice_c: editChoiceC,
          choice_d: editChoiceD,
          correct_option: editCorrect,
          rationalization: editRationalization,
          tos_topic: editTosTopic.trim() || null,
          difficulty: editDifficulty,
          status: editStatus,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save question edits.");
        return;
      }

      setQuestions((prev) =>
        prev.map((q) => (q.id === editingQuestion.id ? data.question : q))
      );
      setEditingQuestion(null);
    } catch {
      setError("Network error saving question edits.");
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDelete(id: string) {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/questions/${id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to delete question.");
        return;
      }
      setQuestions((prev) => prev.filter((q) => q.id !== id));
    } catch {
      setError("Network error deleting question.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Public Bank Items</CardDescription>
            <CardTitle className="font-mono text-2xl tabular-nums">
              {stats.total}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Published &amp; Live</CardDescription>
            <CardTitle className="font-mono text-2xl text-[#7FD1B8] tabular-nums">
              {stats.published}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Drafts Pending Review</CardDescription>
            <CardTitle className="font-mono text-2xl text-[#E3C17D] tabular-nums">
              {stats.drafts}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {/* Filter Bar */}
      <Card>
        <CardContent className="grid gap-3 pt-6 md:grid-cols-4">
          <div className="relative md:col-span-1">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#646E80]" />
            <Input
              placeholder="Search stem or TOS topic..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>

          <Select value={subjectFilter} onValueChange={setSubjectFilter}>
            <SelectTrigger>
              <SelectValue placeholder="All Subjects" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Subjects</SelectItem>
              {subjects.map((subject) => (
                <SelectItem key={subject.id} value={subject.id}>
                  {subject.code} — {subject.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={difficultyFilter} onValueChange={setDifficultyFilter}>
            <SelectTrigger>
              <SelectValue placeholder="All Difficulties" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Difficulties</SelectItem>
              <SelectItem value="easy">Easy</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="hard">Hard</SelectItem>
            </SelectContent>
          </Select>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger>
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="published">Published</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Question Bank Table */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            Public Question Bank ({filteredQuestions.length})
          </CardTitle>
          <CardDescription className="text-xs">
            Toggle publish status inline, inspect TOS tags, edit choices, or
            remove outdated items.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Subject</TableHead>
                <TableHead className="min-w-[280px]">Question Stem</TableHead>
                <TableHead>TOS Topic</TableHead>
                <TableHead>Ans</TableHead>
                <TableHead>Difficulty</TableHead>
                <TableHead>Published</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredQuestions.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="py-10 text-center text-xs text-[#646E80]"
                  >
                    No questions match your current filters.
                  </TableCell>
                </TableRow>
              ) : (
                filteredQuestions.map((item) => {
                  const subj = subjectMap.get(item.subject_id);
                  const isBusy = busyId === item.id;
                  return (
                    <TableRow key={item.id}>
                      <TableCell className="whitespace-nowrap">
                        <Badge variant="accent" className="font-mono text-[11px]">
                          {subj?.code ?? "SUBJECT"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <p className="line-clamp-2 text-xs leading-relaxed text-[#F3F5F8]">
                          {item.stem}
                        </p>
                      </TableCell>
                      <TableCell className="text-xs text-[#9AA3B2]">
                        {item.tos_topic || "—"}
                      </TableCell>
                      <TableCell>
                        <Badge variant="default" className="font-mono">
                          {item.correct_option}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            item.difficulty === "hard"
                              ? "destructive"
                              : item.difficulty === "easy"
                                ? "success"
                                : "muted"
                          }
                          className="capitalize"
                        >
                          {item.difficulty}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={item.status === "published"}
                            disabled={isBusy}
                            onCheckedChange={(checked) =>
                              handleTogglePublish(item, checked)
                            }
                            aria-label={`Toggle publish for ${item.id}`}
                          />
                          <span className="text-xs text-[#9AA3B2] capitalize">
                            {item.status}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => openEditModal(item)}
                            aria-label="Edit question"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            disabled={isBusy}
                            onClick={() => handleDelete(item.id)}
                            className="text-[#9AA3B2] hover:text-[#E69A9A]"
                            aria-label="Delete question"
                          >
                            {isBusy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="h-3.5 w-3.5" />
                            )}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Inline Edit Dialog */}
      <Dialog
        open={editingQuestion !== null}
        onOpenChange={(open) => {
          if (!open) setEditingQuestion(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Question</DialogTitle>
            <DialogDescription>
              Update question stem, choices, answer key, or rationalization.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="edit-stem">Stem</Label>
              <Textarea
                id="edit-stem"
                value={editStem}
                onChange={(e) => setEditStem(e.target.value)}
                required
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="edit-a">Choice A</Label>
                <Input
                  id="edit-a"
                  value={editChoiceA}
                  onChange={(e) => setEditChoiceA(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-b">Choice B</Label>
                <Input
                  id="edit-b"
                  value={editChoiceB}
                  onChange={(e) => setEditChoiceB(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-c">Choice C</Label>
                <Input
                  id="edit-c"
                  value={editChoiceC}
                  onChange={(e) => setEditChoiceC(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-d">Choice D</Label>
                <Input
                  id="edit-d"
                  value={editChoiceD}
                  onChange={(e) => setEditChoiceD(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Correct Answer</Label>
                <Select
                  value={editCorrect}
                  onValueChange={(v) => setEditCorrect(v as QuestionOption)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="A">A</SelectItem>
                    <SelectItem value="B">B</SelectItem>
                    <SelectItem value="C">C</SelectItem>
                    <SelectItem value="D">D</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Difficulty</Label>
                <Select
                  value={editDifficulty}
                  onValueChange={(v) =>
                    setEditDifficulty(v as QuestionDifficulty)
                  }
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
                <Label>Status</Label>
                <Select
                  value={editStatus}
                  onValueChange={(v) => setEditStatus(v as QuestionStatus)}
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

            <div className="space-y-1.5">
              <Label htmlFor="edit-tos">TOS Topic</Label>
              <Input
                id="edit-tos"
                value={editTosTopic}
                onChange={(e) => setEditTosTopic(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-rat">Rationalization</Label>
              <Textarea
                id="edit-rat"
                value={editRationalization}
                onChange={(e) => setEditRationalization(e.target.value)}
                required
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setEditingQuestion(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={savingEdit}>
                {savingEdit ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : null}
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
