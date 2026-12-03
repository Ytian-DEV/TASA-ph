import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { ProfileRow } from "@/types/database";

export async function getAuthenticatedProfile(): Promise<{
  userId: string | null;
  profile: ProfileRow | null;
}> {
  if (!isSupabaseConfigured()) {
    return { userId: null, profile: null };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { userId: null, profile: null };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  return {
    userId: user.id,
    profile: profile ?? null,
  };
}

export async function requireAdmin(): Promise<
  | {
      ok: true;
      userId: string;
      profile: ProfileRow;
      supabase: Awaited<ReturnType<typeof createClient>>;
    }
  | {
      ok: false;
      status: 401 | 403 | 503;
      error: string;
    }
> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      status: 503,
      error: "Supabase environment variables are not configured.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      status: 401,
      error: "Authentication required.",
    };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || profile.role !== "admin") {
    return {
      ok: false,
      status: 403,
      error: "Administrator role required.",
    };
  }

  return {
    ok: true,
    userId: user.id,
    profile,
    supabase,
  };
}
