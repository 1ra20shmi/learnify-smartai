import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { generateRecommendations } from "@/lib/learnify.functions";
import { errorMessage, levelFromPercentage, type Level } from "@/lib/learnify";

type Recommendation = {
  title: string;
  body: string;
  action_label?: string;
  action_route?: string;
  priority?: number;
};

const ROUTES = ["/study", "/quiz", "/flashcards", "/videos", "/progress"] as const;
type KnownRoute = (typeof ROUTES)[number];

export const Route = createFileRoute("/recommendations")({
  head: () => ({
    meta: [
      { title: "Next steps — Learnify AI" },
      {
        name: "description",
        content: "Get a short, concrete study plan based on your quiz scores and weak concepts.",
      },
      { property: "og:title", content: "Next steps — Learnify AI" },
      { property: "og:description", content: "Your personalized study plan for today." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RecommendationsPage,
});

function RecommendationsPage() {
  const { user } = useAuth();
  const runGenerate = useServerFn(generateRecommendations);
  const [items, setItems] = useState<Recommendation[]>([]);
  const [busy, setBusy] = useState(false);

  const { data: snapshot, isLoading } = useQuery({
    queryKey: ["recommendation-snapshot", user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const [attempts, weak, topics, videos, cards] = await Promise.all([
        supabase
          .from("quiz_attempts")
          .select("topic_id, percentage")
          .order("created_at", { ascending: false })
          .limit(10),
        supabase.from("weak_concepts").select("concept, status"),
        supabase.from("topics").select("id, title"),
        supabase.from("videos").select("id"),
        supabase.from("flashcards").select("id").eq("status", "difficult"),
      ]);
      const titles = new Map((topics.data ?? []).map((t) => [t.id, t.title]));
      const recentScores = (attempts.data ?? []).map((a) => ({
        topic: a.topic_id ? (titles.get(a.topic_id) ?? "Topic") : "General",
        percentage: a.percentage,
      }));
      const average = recentScores.length
        ? Math.round(recentScores.reduce((sum, s) => sum + s.percentage, 0) / recentScores.length)
        : 0;
      return {
        recentScores,
        level: levelFromPercentage(average) as Level,
        weakConcepts: (weak.data ?? []).filter((w) => w.status === "weak").map((w) => w.concept),
        strongTopics: recentScores.filter((s) => s.percentage >= 80).map((s) => s.topic),
        videosGenerated: (videos.data ?? []).length,
        difficultFlashcards: (cards.data ?? []).length,
      };
    },
  });

  async function handleGenerate() {
    if (!snapshot) return;
    setBusy(true);
    try {
      const result = (await runGenerate({
        data: {
          level: snapshot.level,
          recentScores: snapshot.recentScores.slice(0, 20),
          weakConcepts: snapshot.weakConcepts.slice(0, 20),
          strongTopics: [...new Set(snapshot.strongTopics)].slice(0, 20),
          videosGenerated: snapshot.videosGenerated,
          difficultFlashcards: snapshot.difficultFlashcards,
        },
      })) as { recommendations: Recommendation[] };
      setItems(result.recommendations ?? []);
      if (!result.recommendations?.length) toast.error("No suggestions came back. Try again.");
    } catch (error) {
      toast.error(errorMessage(error, "Could not build your study plan."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell title="Next steps" description="A short plan built from how you have been doing.">
      <Card className="shadow-card mb-6">
        <CardHeader>
          <CardTitle>Your study plan</CardTitle>
          <CardDescription>
            {isLoading || !snapshot
              ? "Loading your activity…"
              : `Level ${snapshot.level} · ${snapshot.weakConcepts.length} weak concepts · ${snapshot.recentScores.length} recent quizzes`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={handleGenerate} disabled={busy || !snapshot}>
            {busy ? "Thinking…" : "Suggest what to do next"}
          </Button>
        </CardContent>
      </Card>

      {busy ? (
        <Skeleton className="h-48 w-full" />
      ) : items.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          No suggestions yet — press the button above.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((item, index) => {
            const route = ROUTES.includes(item.action_route as KnownRoute)
              ? (item.action_route as KnownRoute)
              : null;
            return (
              <Card key={`${item.title}-${index}`} className="shadow-card">
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base">{item.title}</CardTitle>
                    {item.priority ? <Badge variant="secondary">#{item.priority}</Badge> : null}
                  </div>
                  <CardDescription>{item.body}</CardDescription>
                </CardHeader>
                {route && (
                  <CardContent>
                    <Button asChild variant="outline" size="sm">
                      <Link to={route}>{item.action_label ?? "Open"}</Link>
                    </Button>
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
