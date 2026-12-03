import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { shuffleArray } from "@/lib/exam/grading";

const ALLOWED_COUNTS = new Set([5, 10, 25, 50]);

export async function GET(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(request.url);
  const subjectId = searchParams.get("subjectId");
  const tosTopic = searchParams.get("tosTopic")?.trim();
  const rawCount = Number(searchParams.get("count") ?? "10");
  const requestedCount = ALLOWED_COUNTS.has(rawCount) ? rawCount : 10;

  if (!subjectId) {
    return NextResponse.json(
      { error: "subjectId is required." },
      { status: 400 }
    );
  }

  let query = supabase
    .from("questions")
    .select(
      "id, subject_id, stem, choice_a, choice_b, choice_c, choice_d, correct_option, rationalization, tos_topic, difficulty"
    )
    .eq("subject_id", subjectId)
    .eq("bank_scope", "public_bank")
    .eq("status", "published");

  if (tosTopic && tosTopic !== "all") {
    query = query.eq("tos_topic", tosTopic);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const pool = data ?? [];
  if (pool.length === 0) {
    return NextResponse.json(
      {
        error:
          "No published questions match the selected subject and TOS topic.",
      },
      { status: 404 }
    );
  }

  const drawn = shuffleArray(pool).slice(
    0,
    Math.min(requestedCount, pool.length)
  );

  return NextResponse.json({
    questions: drawn,
    totalAvailable: pool.length,
  });
}
