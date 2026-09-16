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
        .select("id, title, reason, script, video_url, status, status_message, created_at")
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
            <Card key={video.id} className="shadow-card">
              <CardHeader>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <CardTitle className="text-base">{video.title}</CardTitle>
                  <Badge variant="secondary">{video.status}</Badge>
                </div>
                <CardDescription>{video.reason}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {video.video_url ? (
                  <video src={video.video_url} controls className="w-full rounded-lg" />
                ) : (
                  video.status_message && (
                    <p className="text-muted-foreground text-sm">{video.status_message}</p>
                  )
                )}
                <p className="whitespace-pre-wrap text-sm leading-relaxed">{video.script}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </AppShell>
  );
}
