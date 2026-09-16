import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/progress")({
  head: () => ({
    meta: [
      { title: "Your progress — Learnify AI" },
      {
        name: "description",
        content: "Track mastery per topic, quiz history and the concepts still marked weak.",
      },
      { property: "og:title", content: "Your progress — Learnify AI" },
      { property: "og:description", content: "See how your understanding improves over time." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProgressPage,
});

function ProgressPage() {
  const { user } = useAuth();

  const { data, isLoading } = useQuery({
    queryKey: ["progress-page", user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const [progress, attempts, weak, topics] = await Promise.all([
        supabase
          .from("learning_progress")
          .select("id, topic_id, mastery, understanding_level, quizzes_taken, last_activity")
          .order("last_activity", { ascending: false }),
        supabase
          .from("quiz_attempts")
          .select("id, topic_id, score, total, percentage, understanding_level, created_at")
          .order("created_at", { ascending: false })
          .limit(15),
        supabase.from("weak_concepts").select("id, concept, topic_id, severity").eq("status", "weak"),
        supabase.from("topics").select("id, title"),
      ]);
      const titles = new Map((topics.data ?? []).map((t) => [t.id, t.title]));
      return {
        progress: progress.data ?? [],
        attempts: attempts.data ?? [],
        weak: weak.data ?? [],
        title: (id: string | null) => (id ? (titles.get(id) ?? "Topic") : "General"),
      };
    },
  });

  return (
    <AppShell title="Progress" description="Where you are strong and where to focus next.">
      {isLoading || !data ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle>Mastery by topic</CardTitle>
              <CardDescription>Based on your most recent quiz score.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {data.progress.length === 0 ? (
                <p className="text-muted-foreground text-sm">Take a quiz to start tracking.</p>
              ) : (
                data.progress.map((row) => (
                  <div key={row.id} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">{data.title(row.topic_id)}</span>
                      <span className="text-muted-foreground">
                        {row.mastery}% · {row.understanding_level}
                      </span>
                    </div>
                    <Progress value={row.mastery} />
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardHeader>
              <CardTitle>Concepts to revisit</CardTitle>
              <CardDescription>Marked weak by your quiz analysis.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {data.weak.length === 0 ? (
                <p className="text-muted-foreground text-sm">Nothing flagged right now.</p>
              ) : (
                data.weak.map((w) => (
                  <Badge key={w.id} variant="destructive">
                    {w.concept}
                  </Badge>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="shadow-card lg:col-span-2">
            <CardHeader>
              <CardTitle>Quiz history</CardTitle>
              <CardDescription>Your last attempts.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {data.attempts.length === 0 ? (
                <p className="text-muted-foreground text-sm">No attempts yet.</p>
              ) : (
                data.attempts.map((a) => (
                  <div
                    key={a.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm"
                  >
                    <span className="font-medium">{data.title(a.topic_id)}</span>
                    <span className="text-muted-foreground">
                      {a.score}/{a.total} · {a.percentage}% · {a.understanding_level}
                    </span>
                    <span className="text-muted-foreground">
                      {new Date(a.created_at).toLocaleDateString()}
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </AppShell>
  );
}
