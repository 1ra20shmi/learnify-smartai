import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Flame, Layers, ListChecks, Target, Video } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { levelLabel, type Level } from "@/lib/learnify";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — Learnify AI" },
      {
        name: "description",
        content: "Your progress, quiz performance, weak concepts and next steps in one place.",
      },
      { property: "og:title", content: "Dashboard — Learnify AI" },
      {
        property: "og:description",
        content: "Track quizzes, weak concepts, videos and streaks in your Learnify AI dashboard.",
      },
    ],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  const { user } = useAuth();
  const uid = user?.id;

  const { data, isLoading } = useQuery({
    queryKey: ["dashboard", uid],
    enabled: Boolean(uid),
    queryFn: async () => {
      const [profile, attempts, weak, progress, videos, flashcards, recs] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", uid!).maybeSingle(),
        supabase
          .from("quiz_attempts")
          .select("id, percentage, score, total, created_at, understanding_level, topic_id")
          .order("created_at", { ascending: true }),
        supabase.from("weak_concepts").select("concept, status, severity, topic_id"),
        supabase.from("learning_progress").select("*, topics(title)"),
        supabase
          .from("videos")
          .select("id, title, created_at, weak_concepts")
          .order("created_at", { ascending: false })
          .limit(3),
        supabase.from("flashcards").select("id, status"),
        supabase
          .from("recommendations")
          .select("*")
          .eq("done", false)
          .order("priority")
          .limit(4),
      ]);
      return {
        profile: profile.data,
        attempts: attempts.data ?? [],
        weak: weak.data ?? [],
        progress: (progress.data ?? []) as Array<{
          mastery: number;
          understanding_level: string;
          topics: { title: string } | null;
        }>,
        videos: videos.data ?? [],
        flashcards: flashcards.data ?? [],
        recs: recs.data ?? [],
      };
    },
  });

  const attempts = data?.attempts ?? [];
  const avg = attempts.length
    ? Math.round(attempts.reduce((s, a) => s + (a.percentage ?? 0), 0) / attempts.length)
    : 0;
  const level = (attempts.at(-1)?.understanding_level ?? "beginner") as Level;
  const weakList = (data?.weak ?? []).filter((w) => w.status === "weak");
  const strongList = (data?.progress ?? []).filter((p) => (p.mastery ?? 0) >= 70);

  return (
    <AppShell
      title={`Welcome back, ${data?.profile?.name || user?.email?.split("@")[0] || "student"}!`}
      description="Here is where you stand today."
    >
      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              icon={<Target className="size-4" />}
              label="Average quiz score"
              value={`${avg}%`}
              hint={`${attempts.length} quizzes taken`}
            />
            <StatCard
              icon={<Flame className="size-4" />}
              label="Learning streak"
              value={`${data?.profile?.streak_count ?? 0} days`}
              hint={`Level: ${levelLabel[level]}`}
            />
            <StatCard
              icon={<Video className="size-4" />}
              label="Personalized videos"
              value={String(data?.videos.length ?? 0)}
              hint="Built around your weak areas"
            />
            <StatCard
              icon={<Layers className="size-4" />}
              label="Flashcards"
              value={String(data?.flashcards.length ?? 0)}
              hint={`${(data?.flashcards ?? []).filter((f) => f.status === "difficult").length} marked difficult`}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="shadow-card lg:col-span-2">
              <CardHeader>
                <CardTitle>Quiz performance over time</CardTitle>
                <CardDescription>Every attempt, newest on the right.</CardDescription>
              </CardHeader>
              <CardContent className="h-64">
                {attempts.length === 0 ? (
                  <EmptyState
                    text="No quizzes yet. Take your first quiz so we can find your level."
                    to="/quiz"
                    label="Start a quiz"
                  />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={attempts.map((a, i) => ({
                        name: `#${i + 1}`,
                        score: a.percentage ?? 0,
                      }))}
                    >
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis dataKey="name" fontSize={12} />
                      <YAxis domain={[0, 100]} fontSize={12} />
                      <Tooltip />
                      <Line
                        type="monotone"
                        dataKey="score"
                        stroke="var(--primary)"
                        strokeWidth={3}
                        dot
                      />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card className="shadow-card">
              <CardHeader>
                <CardTitle>Recommended next</CardTitle>
                <CardDescription>AI picks based on your results.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {(data?.recs ?? []).length === 0 ? (
                  <EmptyState
                    text="No recommendations yet."
                    to="/recommendations"
                    label="Generate them"
                  />
                ) : (
                  data!.recs.map((rec) => (
                    <div key={rec.id} className="rounded-lg border p-3">
                      <p className="text-sm font-semibold">{rec.title}</p>
                      <p className="text-muted-foreground text-xs">{rec.body}</p>
                    </div>
                  ))
                )}
                <Button asChild variant="outline" className="w-full">
                  <Link to="/recommendations">See all next steps</Link>
                </Button>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle>Weak concepts</CardTitle>
                <CardDescription>What to fix first.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {weakList.length === 0 ? (
                  <p className="text-muted-foreground text-sm">Nothing flagged yet.</p>
                ) : (
                  weakList
                    .slice(0, 12)
                    .map((w, i) => (
                      <Badge key={`${w.concept}-${i}`} variant="destructive">
                        {w.concept}
                      </Badge>
                    ))
                )}
              </CardContent>
            </Card>

            <Card className="shadow-card">
              <CardHeader>
                <CardTitle>Topic progress</CardTitle>
                <CardDescription>Mastery per topic.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {(data?.progress ?? []).length === 0 ? (
                  <EmptyState text="Study a topic to start tracking." to="/topics" label="Browse topics" />
                ) : (
                  data!.progress.slice(0, 5).map((p, i) => (
                    <div key={i} className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span>{p.topics?.title ?? "Topic"}</span>
                        <span className="text-muted-foreground">{p.mastery}%</span>
                      </div>
                      <Progress value={p.mastery} />
                    </div>
                  ))
                )}
                {strongList.length > 0 && (
                  <p className="text-muted-foreground text-xs">
                    Strong topics: {strongList.map((s) => s.topics?.title).join(", ")}
                  </p>
                )}
              </CardContent>
            </Card>

            <Card className="shadow-card">
              <CardHeader>
                <CardTitle>Recent videos</CardTitle>
                <CardDescription>Lessons made for your weak areas.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {(data?.videos ?? []).length === 0 ? (
                  <EmptyState text="No videos yet." to="/videos" label="Generate one" />
                ) : (
                  data!.videos.map((v) => (
                    <Link
                      key={v.id}
                      to="/videos"
                      className="hover:bg-secondary block rounded-lg border p-3 transition-colors"
                    >
                      <p className="text-sm font-semibold">{v.title}</p>
                      <p className="text-muted-foreground text-xs">
                        {(v.weak_concepts ?? []).join(", ") || "Personalized lesson"}
                      </p>
                    </Link>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          <Card className="shadow-card">
            <CardContent className="flex flex-wrap items-center gap-3 py-5">
              <ListChecks className="text-primary size-5" />
              <p className="text-sm font-medium">Ready for the next round?</p>
              <Button asChild size="sm">
                <Link to="/quiz">Take an adaptive quiz</Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link to="/study">Study new material</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </AppShell>
  );
}

function StatCard({
  icon,
  label,
  value,
  hint,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <Card className="shadow-card">
      <CardContent className="py-5">
        <div className="text-muted-foreground flex items-center gap-2 text-xs font-medium">
          {icon}
          {label}
        </div>
        <p className="font-display mt-2 text-2xl font-bold">{value}</p>
        <p className="text-muted-foreground text-xs">{hint}</p>
      </CardContent>
    </Card>
  );
}

function EmptyState({
  text,
  to,
  label,
}: {
  text: string;
  to: "/quiz" | "/topics" | "/videos" | "/recommendations";
  label: string;
}) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 py-6 text-center">
      <p className="text-muted-foreground text-sm">{text}</p>
      <Button asChild size="sm" variant="outline">
        <Link to={to}>{label}</Link>
      </Button>
    </div>
  );
}
