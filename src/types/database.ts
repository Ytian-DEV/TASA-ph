export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = "examinee" | "admin";
export type SessionBlock = "AM" | "PM";
export type DocumentScope = "admin_reference" | "user_private";
export type ExtractionStatus = "pending" | "completed" | "manual_paste" | "failed";
export type QuestionBankScope = "public_bank" | "user_private";
export type QuestionOption = "A" | "B" | "C" | "D";
export type QuestionDifficulty = "easy" | "medium" | "hard";
export type QuestionStatus = "draft" | "published";
export type AttemptMode = "full_simulation" | "subject_practice";
export type AttemptStatus = "admitted" | "in_progress" | "completed" | "abandoned";
export type BookletSet = "Set A" | "Set B";
export type AttemptVerdict =
  | "PASSED"
  | "CONDITIONAL"
  | "FAILED"
  | "passed"
  | "failed_gwa"
  | "failed_floor"
  | "failed_both"
  | "incomplete";
export type SubjectSessionStatus =
  | "pending"
  | "in_progress"
  | "submitted"
  | "timed_out";

export type ToolkitConfig = {
  scientific_calculator?: boolean;
  scratchpad?: boolean;
  periodic_table?: boolean;
};

export type ExamBoardRow = {
  id: string;
  code: string;
  name: string;
  short_name: string;
  legal_basis: string;
  description: string | null;
  passing_gwa: number;
  min_subject_floor: number;
  total_days: number;
  blocks_per_day: number;
  toolkit_config: ToolkitConfig;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type ProfileRow = {
  id: string;
  email: string;
  full_name: string | null;
  role: UserRole;
  active_board_id: string | null;
  school_name: string | null;
  target_exam_date: string | null;
  created_at: string;
  updated_at: string;
};

export type SubjectRow = {
  id: string;
  board_id: string;
  code: string;
  name: string;
  description: string | null;
  exam_day: number;
  session_block: SessionBlock;
  display_order: number;
  item_count: number;
  weight_percentage: number;
  duration_minutes: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type SourceDocumentRow = {
  id: string;
  subject_id: string;
  owner_id: string;
  scope: DocumentScope;
  title: string;
  file_name: string;
  bucket_name: "admin-pdfs" | "user-pdfs";
  storage_path: string;
  file_size_bytes: number;
  mime_type: string;
  page_count: number | null;
  extracted_text: string | null;
  extraction_status: ExtractionStatus;
  created_at: string;
  updated_at: string;
};

export type QuestionRow = {
  id: string;
  subject_id: string;
  source_document_id: string | null;
  author_id: string | null;
  bank_scope: QuestionBankScope;
  stem: string;
  choice_a: string;
  choice_b: string;
  choice_c: string;
  choice_d: string;
  correct_option: QuestionOption;
  rationalization: string;
  tos_topic: string | null;
  difficulty: QuestionDifficulty;
  status: QuestionStatus;
  created_at: string;
  updated_at: string;
};

export type ExamAttemptRow = {
  id: string;
  user_id: string;
  board_id: string;
  mode: AttemptMode;
  examinee_name: string | null;
  exam_code: string | null;
  booklet_set: BookletSet;
  status: AttemptStatus;
  computed_gwa: number | null;
  lowest_subject_score: number | null;
  verdict: AttemptVerdict | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type SubjectSessionRow = {
  id: string;
  attempt_id: string;
  user_id: string;
  subject_id: string;
  status: SubjectSessionStatus;
  allocated_seconds: number;
  remaining_seconds: number;
  total_items: number;
  correct_items: number;
  score_percentage: number | null;
  tab_switches: number;
  fullscreen_exits: number;
  scratchpad_notes: string | null;
  started_at: string | null;
  submitted_at: string | null;
  locked_at: string | null;
  created_at: string;
  updated_at: string;
};

export type AttemptAnswerRow = {
  id: string;
  session_id: string;
  user_id: string;
  question_id: string;
  item_number: number;
  selected_option: QuestionOption | null;
  is_flagged: boolean;
  is_correct: boolean | null;
  time_spent_sec: number;
  answered_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Database = {
  public: {
    Tables: {
      exam_boards: {
        Row: ExamBoardRow;
        Insert: {
          id?: string;
          code: string;
          name: string;
          short_name: string;
          legal_basis: string;
          description?: string | null;
          passing_gwa?: number;
          min_subject_floor?: number;
          total_days?: number;
          blocks_per_day?: number;
          toolkit_config?: ToolkitConfig;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          code?: string;
          name?: string;
          short_name?: string;
          legal_basis?: string;
          description?: string | null;
          passing_gwa?: number;
          min_subject_floor?: number;
          total_days?: number;
          blocks_per_day?: number;
          toolkit_config?: ToolkitConfig;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: ProfileRow;
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          role?: UserRole;
          active_board_id?: string | null;
          school_name?: string | null;
          target_exam_date?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string | null;
          role?: UserRole;
          active_board_id?: string | null;
          school_name?: string | null;
          target_exam_date?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      subjects: {
        Row: SubjectRow;
        Insert: {
          id?: string;
          board_id: string;
          code: string;
          name: string;
          description?: string | null;
          exam_day: number;
          session_block: SessionBlock;
          display_order: number;
          item_count?: number;
          weight_percentage: number;
          duration_minutes?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          board_id?: string;
          code?: string;
          name?: string;
          description?: string | null;
          exam_day?: number;
          session_block?: SessionBlock;
          display_order?: number;
          item_count?: number;
          weight_percentage?: number;
          duration_minutes?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      source_documents: {
        Row: SourceDocumentRow;
        Insert: {
          id?: string;
          subject_id: string;
          owner_id: string;
          scope: DocumentScope;
          title: string;
          file_name: string;
          bucket_name: "admin-pdfs" | "user-pdfs";
          storage_path: string;
          file_size_bytes: number;
          mime_type?: string;
          page_count?: number | null;
          extracted_text?: string | null;
          extraction_status?: ExtractionStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          subject_id?: string;
          owner_id?: string;
          scope?: DocumentScope;
          title?: string;
          file_name?: string;
          bucket_name?: "admin-pdfs" | "user-pdfs";
          storage_path?: string;
          file_size_bytes?: number;
          mime_type?: string;
          page_count?: number | null;
          extracted_text?: string | null;
          extraction_status?: ExtractionStatus;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      questions: {
        Row: QuestionRow;
        Insert: {
          id?: string;
          subject_id: string;
          source_document_id?: string | null;
          author_id?: string | null;
          bank_scope?: QuestionBankScope;
          stem: string;
          choice_a: string;
          choice_b: string;
          choice_c: string;
          choice_d: string;
          correct_option: QuestionOption;
          rationalization: string;
          tos_topic?: string | null;
          difficulty?: QuestionDifficulty;
          status?: QuestionStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          subject_id?: string;
          source_document_id?: string | null;
          author_id?: string | null;
          bank_scope?: QuestionBankScope;
          stem?: string;
          choice_a?: string;
          choice_b?: string;
          choice_c?: string;
          choice_d?: string;
          correct_option?: QuestionOption;
          rationalization?: string;
          tos_topic?: string | null;
          difficulty?: QuestionDifficulty;
          status?: QuestionStatus;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      exam_attempts: {
        Row: ExamAttemptRow;
        Insert: {
          id?: string;
          user_id: string;
          board_id: string;
          mode: AttemptMode;
          examinee_name?: string | null;
          exam_code?: string | null;
          booklet_set?: BookletSet;
          status?: AttemptStatus;
          computed_gwa?: number | null;
          lowest_subject_score?: number | null;
          verdict?: AttemptVerdict | null;
          started_at?: string | null;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          board_id?: string;
          mode?: AttemptMode;
          examinee_name?: string | null;
          exam_code?: string | null;
          booklet_set?: BookletSet;
          status?: AttemptStatus;
          computed_gwa?: number | null;
          lowest_subject_score?: number | null;
          verdict?: AttemptVerdict | null;
          started_at?: string | null;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      subject_sessions: {
        Row: SubjectSessionRow;
        Insert: {
          id?: string;
          attempt_id: string;
          user_id: string;
          subject_id: string;
          status?: SubjectSessionStatus;
          allocated_seconds: number;
          remaining_seconds: number;
          total_items: number;
          correct_items?: number;
          score_percentage?: number | null;
          tab_switches?: number;
          fullscreen_exits?: number;
          scratchpad_notes?: string | null;
          started_at?: string | null;
          submitted_at?: string | null;
          locked_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          attempt_id?: string;
          user_id?: string;
          subject_id?: string;
          status?: SubjectSessionStatus;
          allocated_seconds?: number;
          remaining_seconds?: number;
          total_items?: number;
          correct_items?: number;
          score_percentage?: number | null;
          tab_switches?: number;
          fullscreen_exits?: number;
          scratchpad_notes?: string | null;
          started_at?: string | null;
          submitted_at?: string | null;
          locked_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      attempt_answers: {
        Row: AttemptAnswerRow;
        Insert: {
          id?: string;
          session_id: string;
          user_id: string;
          question_id: string;
          item_number: number;
          selected_option?: QuestionOption | null;
          is_flagged?: boolean;
          is_correct?: boolean | null;
          time_spent_sec?: number;
          answered_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          session_id?: string;
          user_id?: string;
          question_id?: string;
          item_number?: number;
          selected_option?: QuestionOption | null;
          is_flagged?: boolean;
          is_correct?: boolean | null;
          time_spent_sec?: number;
          answered_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
