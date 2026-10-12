/**
 * In-app background video jobs. A job keeps running while the user moves to
 * other pages of the app (state lives at module level, not in a component).
 * Scene media is generated in parallel with a small concurrency limit.
 */
import { useSyncExternalStore } from "react";

import { supabase } from "@/integrations/supabase/client";
import { generateSceneMedia, planVideoScenes } from "@/lib/learnify.functions";
import { errorMessage } from "@/lib/learnify";
import { composeLessonVideo, type ComposedScene } from "@/lib/video-composer";

export type JobStatus = "pending" | "generating" | "composing" | "uploading" | "completed" | "failed";
export type VideoJob = { status: JobStatus; progress: number; detail: string; error?: string | undefined };

const CONCURRENCY = 3;
const jobs = new Map<string, VideoJob>();
const listeners = new Set<() => void>();

function set(id: string, patch: Partial<VideoJob>) {
  const prev = jobs.get(id) ?? { status: "pending", progress: 0, detail: "" };
  jobs.set(id, { ...prev, ...patch });
  listeners.forEach((l) => l());
}

export function useVideoJob(id: string): VideoJob | undefined {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => jobs.get(id),
    () => undefined,
  );
}

function isRetryable(err: unknown) {
  const m = errorMessage(err, "").toLowerCase();
  return m.includes("busy") || m.includes("(5") || m.includes("timeout") || m.includes("failed to fetch");
}

async function withRetry<T>(fn: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (attempt >= 2 || !isRetryable(err)) throw err;
      await new Promise((r) => setTimeout(r, 1500 * 2 ** attempt + Math.random() * 500));
    }
  }
}

export function startVideoJob(video: { id: string; title: string; script: string }, userId: string, onDone: () => void) {
  const current = jobs.get(video.id);
  if (current && !["completed", "failed"].includes(current.status)) return;
  set(video.id, { status: "pending", progress: 0, detail: "Planning scenes…", error: undefined });

  void (async () => {
    try {
      const { scenes } = (await withRetry(() =>
        planVideoScenes({ data: { title: video.title, script: video.script } }),
      )) as { scenes: Array<{ heading: string; narration: string; image_prompt: string }> };

      set(video.id, { status: "generating", progress: 0, detail: `0 of ${scenes.length} scenes ready` });
      const composed: ComposedScene[] = new Array(scenes.length);
      let done = 0;
      let next = 0;
      const worker = async () => {
        while (next < scenes.length) {
          const i = next++;
          const s = scenes[i]!;
          const media = (await withRetry(() =>
            generateSceneMedia({ data: { narration: s.narration, imagePrompt: s.image_prompt } }),
          )) as { audioBase64: string; imageBase64: string; imageMime: string };
          composed[i] = { heading: s.heading, narration: s.narration, ...media };
          done++;
          set(video.id, { progress: (done / scenes.length) * 100, detail: `${done} of ${scenes.length} scenes ready` });
        }
      };
      await Promise.all(Array.from({ length: Math.min(CONCURRENCY, scenes.length) }, worker));

      set(video.id, { status: "composing", progress: 0, detail: "Recording in real time — keep the app open" });
      const { blob, mime, duration } = await composeLessonVideo(video.title, composed, (f) =>
        set(video.id, { progress: f * 100 }),
      );

      set(video.id, { status: "uploading", detail: "Saving your video…" });
      const ext = mime.includes("mp4") ? "mp4" : "webm";
      const path = `${userId}/${video.id}.${ext}`;
      const up = await supabase.storage.from("lesson-videos").upload(path, blob, { contentType: mime, upsert: true });
      if (up.error) throw new Error(`Could not save the video: ${up.error.message}`);
      const { error } = await supabase
        .from("videos")
        .update({ storage_path: path, status: "ready", provider: "learnify-ai", status_message: null, duration_seconds: Math.round(duration) })
        .eq("id", video.id);
      if (error) throw error;
      set(video.id, { status: "completed", progress: 100, detail: "" });
    } catch (err) {
      const message = errorMessage(err, "Video generation failed. Please try again.");
      set(video.id, { status: "failed", error: message, detail: "" });
      await supabase.from("videos").update({ status: "failed", status_message: message }).eq("id", video.id);
    } finally {
      onDone();
    }
  })();
}
