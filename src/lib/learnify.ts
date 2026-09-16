import { supabase } from "@/integrations/supabase/client";

export type Level = "beginner" | "basic" | "intermediate" | "advanced";

export const LEVELS: Level[] = ["beginner", "basic", "intermediate", "advanced"];

export const levelLabel: Record<Level, string> = {
  beginner: "Beginner",
  basic: "Basic",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

export function levelFromPercentage(percentage: number): Level {
  if (percentage >= 85) return "advanced";
  if (percentage >= 65) return "intermediate";
  if (percentage >= 40) return "basic";
  return "beginner";
}

export function errorMessage(error: unknown, fallback = "Something went wrong.") {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "string" && error) return error;
  return fallback;
}

/** Keeps the daily learning streak up to date for the signed-in student. */
export async function touchStreak(userId: string) {
  const { data } = await supabase
    .from("profiles")
    .select("streak_count, last_active_date")
    .eq("id", userId)
    .maybeSingle();

  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  if (!data) return;
  if (data.last_active_date === today) return;

  const next = data.last_active_date === yesterday ? (data.streak_count ?? 0) + 1 : 1;
  await supabase
    .from("profiles")
    .update({ streak_count: next, last_active_date: today })
    .eq("id", userId);
}

export async function recordProgress(params: {
  userId: string;
  topicId: string;
  level?: Level;
  masteryDelta?: number;
  mastery?: number;
  quizzes?: number;
  videos?: number;
  flashcards?: number;
}) {
  const { data: existing } = await supabase
    .from("learning_progress")
    .select("*")
    .eq("user_id", params.userId)
    .eq("topic_id", params.topicId)
    .maybeSingle();

  const base = existing ?? {
    mastery: 0,
    understanding_level: "beginner",
    quizzes_taken: 0,
    videos_generated: 0,
    flashcards_reviewed: 0,
  };

  const mastery =
    params.mastery ?? Math.max(0, Math.min(100, (base.mastery ?? 0) + (params.masteryDelta ?? 0)));

  const payload = {
    user_id: params.userId,
    topic_id: params.topicId,
    mastery,
    understanding_level: params.level ?? base.understanding_level,
    quizzes_taken: (base.quizzes_taken ?? 0) + (params.quizzes ?? 0),
    videos_generated: (base.videos_generated ?? 0) + (params.videos ?? 0),
    flashcards_reviewed: (base.flashcards_reviewed ?? 0) + (params.flashcards ?? 0),
    last_activity: new Date().toISOString(),
  };

  if (existing) {
    await supabase.from("learning_progress").update(payload).eq("id", existing.id);
  } else {
    await supabase.from("learning_progress").insert(payload);
  }
}

export async function saveWeakConcepts(params: {
  userId: string;
  topicId: string | null;
  concepts: string[];
  strengths?: string[];
}) {
  if (!params.topicId) return;

  for (const concept of params.concepts) {
    const { data: existing } = await supabase
      .from("weak_concepts")
      .select("id, severity")
      .eq("user_id", params.userId)
      .eq("topic_id", params.topicId)
      .eq("concept", concept)
      .maybeSingle();

    if (existing) {
      await supabase
        .from("weak_concepts")
        .update({
          status: "weak",
          severity: Math.min(5, (existing.severity ?? 3) + 1),
          updated_at: new Date().toISOString(),
        })
        .eq("id", existing.id);
    } else {
      await supabase.from("weak_concepts").insert({
        user_id: params.userId,
        topic_id: params.topicId,
        concept,
        status: "weak",
        severity: 3,
      });
    }
  }

  for (const strength of params.strengths ?? []) {
    await supabase
      .from("weak_concepts")
      .update({ status: "improved", updated_at: new Date().toISOString() })
      .eq("user_id", params.userId)
      .eq("topic_id", params.topicId)
      .eq("concept", strength);
  }
}
