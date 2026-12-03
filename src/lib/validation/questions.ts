import { z } from "zod";

export const questionOptionEnum = z.enum(["A", "B", "C", "D"]);
export const questionDifficultyEnum = z.enum(["easy", "medium", "hard"]);
export const questionStatusEnum = z.enum(["draft", "published"]);

export const createQuestionSchema = z.object({
  subject_id: z.string().uuid("Select a valid subject."),
  source_document_id: z.string().uuid().nullable().optional(),
  stem: z.string().trim().min(10, "Question stem must be at least 10 characters."),
  choice_a: z.string().trim().min(1, "Choice A is required."),
  choice_b: z.string().trim().min(1, "Choice B is required."),
  choice_c: z.string().trim().min(1, "Choice C is required."),
  choice_d: z.string().trim().min(1, "Choice D is required."),
  correct_option: questionOptionEnum,
  rationalization: z
    .string()
    .trim()
    .min(10, "Detailed rationalization must be at least 10 characters."),
  tos_topic: z.string().trim().max(160).nullable().optional(),
  difficulty: questionDifficultyEnum.default("medium"),
  status: questionStatusEnum.default("draft"),
});

export const updateQuestionSchema = createQuestionSchema.partial().extend({
  subject_id: z.string().uuid().optional(),
});

export const bulkQuestionRowSchema = z.object({
  stem: z.string().trim().min(10, "Stem must be at least 10 characters."),
  choice_a: z.string().trim().min(1, "Choice A is required."),
  choice_b: z.string().trim().min(1, "Choice B is required."),
  choice_c: z.string().trim().min(1, "Choice C is required."),
  choice_d: z.string().trim().min(1, "Choice D is required."),
  correct_option: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .pipe(questionOptionEnum),
  rationalization: z
    .string()
    .trim()
    .min(10, "Rationalization must be at least 10 characters."),
  tos_topic: z
    .string()
    .trim()
    .max(160)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  difficulty: z
    .string()
    .trim()
    .optional()
    .default("medium")
    .transform((v) => (v ? v.toLowerCase() : "medium"))
    .pipe(questionDifficultyEnum),
  status: z
    .string()
    .trim()
    .optional()
    .default("draft")
    .transform((v) => (v ? v.toLowerCase() : "draft"))
    .pipe(questionStatusEnum),
});

export const bulkQuestionImportSchema = z.object({
  subject_id: z.string().uuid("Select a valid subject."),
  source_document_id: z.string().uuid().nullable().optional(),
  questions: z
    .array(bulkQuestionRowSchema)
    .min(1, "Provide at least 1 valid question.")
    .max(250, "Maximum 250 questions per bulk import batch."),
});

export type CreateQuestionInput = z.infer<typeof createQuestionSchema>;
export type BulkQuestionRow = z.infer<typeof bulkQuestionRowSchema>;

export interface ParsedBulkResult {
  validRows: BulkQuestionRow[];
  errors: Array<{ row: number; message: string }>;
}

/**
 * RFC-4180-compatible CSV parser supporting quoted fields, embedded commas,
 * escaped double quotes (""), and CRLF/LF newlines.
 */
function parseCsvMatrix(raw: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  const text = raw.replace(/^\uFEFF/, "");

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field.trim());
      field = "";
    } else if (ch === "\r" && next === "\n") {
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = "";
      i += 1;
    } else if (ch === "\n" || ch === "\r") {
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => cell.length > 0));
}

export function parseQuestionsCsv(rawCsv: string): ParsedBulkResult {
  const matrix = parseCsvMatrix(rawCsv);
  if (matrix.length < 2) {
    return {
      validRows: [],
      errors: [
        {
          row: 1,
          message:
            "CSV must include a header row and at least one question row.",
        },
      ],
    };
  }

  const headers = matrix[0].map((h) => h.toLowerCase().trim());
  const requiredCols = [
    "stem",
    "choice_a",
    "choice_b",
    "choice_c",
    "choice_d",
    "correct_option",
    "rationalization",
  ];
  const missing = requiredCols.filter((c) => !headers.includes(c));
  if (missing.length > 0) {
    return {
      validRows: [],
      errors: [
        {
          row: 1,
          message: `Missing required CSV columns: ${missing.join(", ")}`,
        },
      ],
    };
  }

  const validRows: BulkQuestionRow[] = [];
  const errors: Array<{ row: number; message: string }> = [];

  for (let i = 1; i < matrix.length; i += 1) {
    const cells = matrix[i];
    const record: Record<string, string> = {};
    headers.forEach((header, idx) => {
      record[header] = cells[idx] ?? "";
    });

    const parsed = bulkQuestionRowSchema.safeParse(record);
    if (parsed.success) {
      validRows.push(parsed.data);
    } else {
      const msg = parsed.error.issues
        .map((issue) => `${issue.path.join(".") || "row"}: ${issue.message}`)
        .join("; ");
      errors.push({ row: i + 1, message: msg });
    }
  }

  return { validRows, errors };
}

export function parseQuestionsJson(rawJson: string): ParsedBulkResult {
  let decoded: unknown;
  try {
    decoded = JSON.parse(rawJson);
  } catch {
    return {
      validRows: [],
      errors: [{ row: 1, message: "Invalid JSON syntax." }],
    };
  }

  const list = Array.isArray(decoded)
    ? decoded
    : typeof decoded === "object" &&
        decoded !== null &&
        "questions" in decoded &&
        Array.isArray((decoded as { questions: unknown }).questions)
      ? (decoded as { questions: unknown[] }).questions
      : null;

  if (!list) {
    return {
      validRows: [],
      errors: [
        {
          row: 1,
          message:
            'JSON must be an array of question objects or { "questions": [...] }.',
        },
      ],
    };
  }

  const validRows: BulkQuestionRow[] = [];
  const errors: Array<{ row: number; message: string }> = [];

  list.forEach((item, idx) => {
    const parsed = bulkQuestionRowSchema.safeParse(item);
    if (parsed.success) {
      validRows.push(parsed.data);
    } else {
      const msg = parsed.error.issues
        .map((issue) => `${issue.path.join(".") || "item"}: ${issue.message}`)
        .join("; ");
      errors.push({ row: idx + 1, message: msg });
    }
  });

  return { validRows, errors };
}

export const SAMPLE_JSON_TEMPLATE = JSON.stringify(
  [
    {
      stem: "Which soil texture class exhibits the highest water-holding capacity and cation exchange capacity (CEC) under typical tropical upland conditions?",
      choice_a: "Coarse sand",
      choice_b: "Loamy sand",
      choice_c: "Clay loam",
      choice_d: "Gravelly silt",
      correct_option: "C",
      rationalization:
        "Clay loam contains a balanced mixture of clay, silt, and sand particles, providing abundant micropores for water retention and negatively charged clay colloids for high CEC.",
      tos_topic: "Soil Physical & Chemical Properties",
      difficulty: "medium",
      status: "draft",
    },
  ],
  null,
  2
);

export const SAMPLE_CSV_TEMPLATE = [
  "stem,choice_a,choice_b,choice_c,choice_d,correct_option,rationalization,tos_topic,difficulty,status",
  '"Which plant hormone primarily promotes apical dominance and phototropic curvature in shoots?","Cytokinin","Auxin (IAA)","Abscisic acid","Ethylene","B","Indole-3-acetic acid (IAA) produced in the shoot apex inhibits lateral bud outgrowth (apical dominance) and redistributes to the shaded side during phototropism.","Crop Physiology & Growth Regulators","easy","draft"',
].join("\n");
