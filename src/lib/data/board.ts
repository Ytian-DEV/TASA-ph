import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  AGLE_BOARD_FALLBACK,
  AGLE_SUBJECTS_FALLBACK,
} from "@/lib/constants/agle";
import type { ExamBoardRow, SubjectRow } from "@/types/database";

export interface SubjectWithBankCount extends SubjectRow {
  published_question_count: number;
}

export interface BoardOverviewData {
  board: ExamBoardRow;
  subjects: SubjectWithBankCount[];
  configured: boolean;
}

export async function getActiveBoardOverview(
  boardCode = "AGLE"
): Promise<BoardOverviewData> {
  const fallbackNow = new Date().toISOString();
  const fallbackBoard: ExamBoardRow = {
    ...AGLE_BOARD_FALLBACK,
    id: "fallback-agle-board",
    created_at: fallbackNow,
    updated_at: fallbackNow,
  };
  const fallbackSubjects: SubjectWithBankCount[] = AGLE_SUBJECTS_FALLBACK.map(
    (s, idx) => ({
      ...s,
      id: `fallback-subject-${idx + 1}`,
      board_id: fallbackBoard.id,
      created_at: fallbackNow,
      updated_at: fallbackNow,
      published_question_count: 2,
    })
  );

  if (!isSupabaseConfigured()) {
    return {
      board: fallbackBoard,
      subjects: fallbackSubjects,
      configured: false,
    };
  }

  try {
    const supabase = await createClient();

    const { data: boardData } = await supabase
      .from("exam_boards")
      .select("*")
      .eq("code", boardCode)
      .maybeSingle();

    const board = boardData ?? fallbackBoard;

    if (!boardData) {
      return {
        board: fallbackBoard,
        subjects: fallbackSubjects,
        configured: true,
      };
    }

    const { data: subjectRows } = await supabase
      .from("subjects")
      .select("*")
      .eq("board_id", board.id)
      .eq("is_active", true)
      .order("display_order", { ascending: true });

    const subjectsList = subjectRows ?? [];
    if (subjectsList.length === 0) {
      return {
        board,
        subjects: fallbackSubjects,
        configured: true,
      };
    }

    const subjectIds = subjectsList.map((s) => s.id);
    const { data: questionRows } = await supabase
      .from("questions")
      .select("subject_id")
      .in("subject_id", subjectIds)
      .eq("bank_scope", "public_bank")
      .eq("status", "published");

    const counts = new Map<string, number>();
    for (const row of questionRows ?? []) {
      counts.set(row.subject_id, (counts.get(row.subject_id) ?? 0) + 1);
    }

    const subjects: SubjectWithBankCount[] = subjectsList.map((subject) => ({
      ...subject,
      published_question_count: counts.get(subject.id) ?? 0,
    }));

    return {
      board,
      subjects,
      configured: true,
    };
  } catch {
    return {
      board: fallbackBoard,
      subjects: fallbackSubjects,
      configured: isSupabaseConfigured(),
    };
  }
}
