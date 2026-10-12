import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/AppShell";
import { TopicPicker, useTopics } from "@/components/TopicPicker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { generateVideoLesson } from "@/lib/learnify.functions";
import { startVideoJob, useVideoJob } from "@/lib/video-jobs";
import { Progress } from "@/components/ui/progress";
import { errorMessage, recordProgress, type Level } from "@/lib/learnify";

export const Route = createFileRoute("/videos")({
  head: () => ({
    meta: [
      { title: "Personalized videos — Learnify AI" },
      {
        name: "description",
        content:
          "Generate a narrated lesson that explains exactly the concepts you got wrong in your last quiz.",
      },
      { property: "og:title", content: "Personalized videos — Learnify AI" },
      { property: "og:description", content: "Narrated lessons built around your weak concepts." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: VideosPage,
});

function VideosPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data: topics = [] } = useTopics();
  const runGenerate = useServerFn(generateVideoLesson);

  const [topicId, setTopicId] = useState<string | undefined>(undefined);
  const [busy, setBusy] = useState(false);

  const topic = topics.find((t) => t.id === topicId);

  const { data: videos = [], isLoading } = useQuery({
    queryKey: ["videos", user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("videos")
        .select("id, title, reason, script, video_url, storage_path, status, status_message, created_at")
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return data ?? [];
    },
  });

  async function handleGenerate() {
    if (!topic || !user) {
      toast.error("Pick a topic first.");
      return;
    }
    setBusy(true);
    try {
      const progress = await supabase
        .from("learning_progress")
        .select("understanding_level")
        .eq("topic_id", topic.id)
        .maybeSingle();
      const weak = await supabase
        .from("weak_concepts")
        .select("concept")
        .eq("topic_id", topic.id)
        .eq("status", "weak");
      const weakConcepts = (weak.data ?? []).map((w) => w.concept).slice(0, 8);
      const level = (progress.data?.understanding_level ?? "beginner") as Level;

      const result = (await runGenerate({
        data: { topic: topic.title, level, weakConcepts },
      })) as {
        title: string;
        script: string;
        reason: string;
        provider: string;
        status: string;
        videoUrl?: string | null;
        message?: string | null;
      };

      const { error } = await supabase.from("videos").insert({
        user_id: user.id,
        topic_id: topic.id,
        title: result.title,
        reason: result.reason,
        weak_concepts: weakConcepts,
        understanding_level: level,
        script: result.script,
        video_url: result.videoUrl ?? null,
        provider: result.provider,
        status: result.status,
        status_message: result.message ?? null,
      });
      if (error) throw error;

      await recordProgress({ userId: user.id, topicId: topic.id, videos: 1 });
      void queryClient.invalidateQueries({ queryKey: ["videos"] });
      toast.success("Your personalized lesson is ready.");
    } catch (error) {
      toast.error(errorMessage(error, "Could not create this lesson."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell
      title="Personalized videos"
      description="A narrated lesson written for the concepts you struggle with."
    >
      <Card className="shadow-card mb-6">
        <CardHeader>
          <CardTitle>Create a lesson</CardTitle>
          <CardDescription>We use your quiz results to decide what to explain.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-4">
          <div className="min-w-64 flex-1">
            <TopicPicker value={topicId} onChange={setTopicId} />
          </div>
          <Button onClick={handleGenerate} disabled={busy}>
            {busy ? "Writing the lesson…" : "Generate lesson"}
          </Button>
        </CardContent>
      </Card>

      {isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : videos.length === 0 ? (
        <p className="text-muted-foreground text-sm">No lessons yet — generate your first one.</p>
      ) : (
        <div className="space-y-4">
          {videos.map((video) => (
            <VideoCard key={video.id} video={video} userId={user!.id} />
          ))}
        </div>
      )}
    </AppShell>
  );
}

type VideoRow = {
  id: string;
  title: string;
  reason: string;
  script: string;
  video_url: string | null;
  storage_path: string | null;
  status: string;
  status_message: string | null;
};

const STAGE_LABEL: Record<string, string> = {
  pending: "Pending — planning scenes…",
  generating: "Generating voice-over and pictures",
  composing: "Assembling the video",
  uploading: "Saving your video…",
  completed: "Completed",
};

function VideoCard({ video, userId }: { video: VideoRow; userId: string }) {
  const queryClient = useQueryClient();
  const job = useVideoJob(video.id);
  const running = job && !["completed", "failed"].includes(job.status);
  const stage = running ? job.status : null;
  const error = job?.status === "failed" ? job.error ?? null : null;

  const { data: signedUrl } = useQuery({
    queryKey: ["video-url", video.storage_path],
    enabled: Boolean(video.storage_path),
    staleTime: 50 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.storage
        .from("lesson-videos")
        .createSignedUrl(video.storage_path!, 60 * 60);
      if (error) throw error;
      return data.signedUrl;
    },
  });
  const playUrl = signedUrl ?? video.video_url;

  function handleGenerateVideo() {
    toast.message("Video generation started — you can keep using the app.");
    startVideoJob(video, userId, () => {
      void queryClient.invalidateQueries({ queryKey: ["videos"] });
      void queryClient.invalidateQueries({ queryKey: ["video-url"] });
    });
  }

  async function handleDownload() {
    if (!playUrl) return;
    try {
      const res = await fetch(playUrl);
      if (!res.ok) throw new Error(`Download failed (${res.status}).`);
      const blob = await res.blob();
      const ext = (video.storage_path ?? "").endsWith(".mp4") ? "mp4" : "webm";
      const name = `${video.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.${ext}`;
      // On phones (especially iPhone home-screen apps) the share sheet is the
      // reliable way to save a video to Photos/Files.
      const file = new File([blob], name, { type: blob.type || `video/${ext}` });
      const isTouch = window.matchMedia("(pointer: coarse)").matches;
      if (isTouch && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: video.title });
          return;
        } catch (e) {
          if ((e as Error).name === "AbortError") return;
        }
      }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } catch (err) {
      toast.error(errorMessage(err, "Could not download the video."));
    }
  }

  const statusLabel = playUrl ? "video ready" : video.status.replace(/_/g, " ");

  return (
    <Card className="shadow-card">
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <CardTitle className="text-base">{video.title}</CardTitle>
          <Badge variant={video.status === "failed" && !playUrl ? "destructive" : "secondary"}>
            {statusLabel}
          </Badge>
        </div>
        <CardDescription>{video.reason}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {playUrl ? (
          <div className="space-y-2">
            <div className="bg-muted relative aspect-video w-full overflow-hidden rounded-lg">
              <video
                src={playUrl}
                controls
                playsInline
                preload="metadata"
                controlsList="nodownload"
                className="absolute inset-0 h-full w-full object-contain"
              />
            </div>
            {(video.storage_path ?? "").endsWith(".webm") && (
              <p className="text-muted-foreground text-xs">
                This video uses an older format that may not play on some phones. Tap “Regenerate as MP4” to fix it.
              </p>
            )}
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <Button variant="outline" size="sm" onClick={handleDownload} className="w-full sm:w-auto">
                Download video
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleGenerateVideo}
                disabled={stage !== null}
                className="w-full sm:w-auto"
              >
                {(video.storage_path ?? "").endsWith(".webm") ? "Regenerate as MP4" : "Regenerate video"}
              </Button>
            </div>
          </div>
        ) : stage ? null : (
          <div className="space-y-2">
            {(error || (video.status !== "failed" && video.status_message)) && null}
            {video.status === "failed" && video.status_message && !error && (
              <p className="text-destructive text-sm">{video.status_message}</p>
            )}
            <Button onClick={handleGenerateVideo}>{video.status === "failed" || error ? "Retry video" : "Generate video"}</Button>
          </div>
        )}

        {stage && (
          <div className="space-y-2 rounded-lg border p-4">
            <p className="text-sm font-medium">{STAGE_LABEL[stage]}</p>
            {job?.detail && <p className="text-muted-foreground text-xs">{job.detail}</p>}
            <Progress value={stage === "pending" || stage === "uploading" ? undefined : job?.progress} />
          </div>
        )}
        {error && (
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-destructive text-sm">{error}</p>
            {playUrl && <Button size="sm" variant="outline" onClick={handleGenerateVideo}>Retry</Button>}
          </div>
        )}

        <details>
          <summary className="cursor-pointer text-sm font-medium">Lesson script</summary>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{video.script}</p>
        </details>
      </CardContent>
    </Card>
  );
}
