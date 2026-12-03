import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

const answerPatchSchema = z.object({
  answerId: z.string().uuid(),
  selectedOption: z.enum(["A", "B", "C", "D"]).nullable().optional(),
  isFlagged: z.boolean().optional(),
  timeSpentSec: z.number().int().min(0).max(86400).optional(),
});

const patchSessionSchema = z.object({
  remainingSeconds: z.number().int().min(0).max(86400).optional(),
  tabSwitches: z.number().int().min(0).max(10000).optional(),
  fullscreenExits: z.number().int().min(0).max(10000).optional(),
  scratchpadNotes: z.string().max(25000).nullable().optional(),
  answers: z.array(answerPatchSchema).max(200).optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ sessionId: string }> }
) {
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

  const { sessionId } = await params;

  const { data: session, error: sessionError } = await supabase
    .from("subject_sessions")
    .select("*")
    .eq("id", sessionId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (sessionError || !session) {
    return NextResponse.json(
      { error: "Subject session not found." },
      { status: 404 }
    );
  }

  if (session.status === "submitted" || session.status === "timed_out") {
    return NextResponse.json(
      { error: "Subject session is submitted and locked." },
      { status: 409 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = patchSessionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Invalid session sync payload.",
      },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const sessionUpdate: {
    remaining_seconds?: number;
    tab_switches?: number;
    fullscreen_exits?: number;
    scratchpad_notes?: string | null;
  } = {};

  if (typeof input.remainingSeconds === "number") {
    sessionUpdate.remaining_seconds = Math.max(
      0,
      Math.min(session.remaining_seconds, input.remainingSeconds)
    );
  }
  if (typeof input.tabSwitches === "number") {
    sessionUpdate.tab_switches = Math.max(
      session.tab_switches,
      input.tabSwitches
    );
  }
  if (typeof input.fullscreenExits === "number") {
    sessionUpdate.fullscreen_exits = Math.max(
      session.fullscreen_exits,
      input.fullscreenExits
    );
  }
  if (input.scratchpadNotes !== undefined) {
    sessionUpdate.scratchpad_notes = input.scratchpadNotes;
  }

  if (Object.keys(sessionUpdate).length > 0) {
    const { error: updateSessionError } = await supabase
      .from("subject_sessions")
      .update(sessionUpdate)
      .eq("id", session.id)
      .eq("user_id", user.id);

    if (updateSessionError) {
      return NextResponse.json(
        { error: updateSessionError.message },
        { status: 500 }
      );
    }
  }

  if (input.answers && input.answers.length > 0) {
    const nowIso = new Date().toISOString();
    for (const item of input.answers) {
      const answerUpdate: {
        selected_option?: "A" | "B" | "C" | "D" | null;
        is_flagged?: boolean;
        time_spent_sec?: number;
        answered_at?: string | null;
      } = {};

      if (item.selectedOption !== undefined) {
        answerUpdate.selected_option = item.selectedOption;
        answerUpdate.answered_at = item.selectedOption ? nowIso : null;
      }
      if (item.isFlagged !== undefined) {
        answerUpdate.is_flagged = item.isFlagged;
      }
      if (item.timeSpentSec !== undefined) {
        answerUpdate.time_spent_sec = item.timeSpentSec;
      }

      if (Object.keys(answerUpdate).length > 0) {
        await supabase
          .from("attempt_answers")
          .update(answerUpdate)
          .eq("id", item.answerId)
          .eq("session_id", session.id)
          .eq("user_id", user.id);
      }
    }
  }

  return NextResponse.json({ synced: true });
}
