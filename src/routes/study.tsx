import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useSearch } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/AppShell";
import { TopicPicker, useTopics } from "@/components/TopicPicker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { analyzeMaterial, generateExplanation } from "@/lib/learnify.functions";
import { errorMessage, type Level } from "@/lib/learnify";

export const Route = createFileRoute("/study")({
  validateSearch: (search: Record<string, unknown>): { topic?: string } =>
    typeof search["topic"] === "string" ? { topic: search["topic"] as string } : {},
  head: () => ({
    meta: [
      { title: "Study material — Learnify AI" },
      {
        name: "description",
        content: "Paste your notes and get an AI learning plan plus an explanation at your level.",
      },
      { property: "og:title", content: "Study material — Learnify AI" },
      {
        property: "og:description",
        content: "Turn any study material into a personalized learning plan.",
      },
    ],
  }),
  component: StudyPage,
});

type Plan = { summary: string; key_concepts: string[]; plan: Array<{ step: string; detail: string }> };

function StudyPage() {
  const search = useSearch({ from: "/study" });
  const { user } = useAuth();
  const { data: topics = [] } = useTopics();
  const runAnalyze = useServerFn(analyzeMaterial);
  const runExplain = useServerFn(generateExplanation);

  const [topicId, setTopicId] = useState<string | undefined>(search.topic);
  const [content, setContent] = useState("");
  const [plan, setPlan] = useState<Plan | null>(null);
  const [explanation, setExplanation] = useState("");
  const [busy, setBusy] = useState<"plan" | "explain" | null>(null);

  useEffect(() => {
    if (search.topic) setTopicId(search.topic);
  }, [search.topic]);

  const topic = topics.find((t) => t.id === topicId);

  const { data: context } = useQuery({
    queryKey: ["study-context", user?.id, topicId],
    enabled: Boolean(user?.id && topicId),
    queryFn: async () => {
      const [progress, weak] = await Promise.all([
        supabase
          .from("learning_progress")
          .select("understanding_level")
          .eq("topic_id", topicId!)
          .maybeSingle(),
        supabase
          .from("weak_concepts")
          .select("concept")
          .eq("topic_id", topicId!)
          .eq("status", "weak"),
      ]);
      return {
        level: (progress.data?.understanding_level ?? "beginner") as Level,
        weak: (weak.data ?? []).map((w) => w.concept),
      };
    },
  });

  const level = context?.level ?? "beginner";
  const weakConcepts = context?.weak ?? [];

  async function handleAnalyze() {
    if (!topic || !user) {
      toast.error("Pick a topic first.");
      return;
    }
    setBusy("plan");
    try {
      const result = (await runAnalyze({
        data: { topic: topic.title, content, level },
      })) as Plan;
      setPlan(result);
      await supabase.from("study_materials").insert({
        user_id: user.id,
        topic_id: topic.id,
        title: topic.title,
        content,
        source_type: content ? "text" : "topic",
        summary: result.summary,
        learning_plan: result as unknown as Record<string, unknown>,
      });
      toast.success("Learning plan ready.");
    } catch (error) {
      toast.error(errorMessage(error, "Could not analyze this material."));
    } finally {
      setBusy(null);
    }
  }

  async function handleExplain() {
    if (!topic) {
      toast.error("Pick a topic first.");
      return;
    }
    setBusy("explain");
    try {
      const result = (await runExplain({
        data: { topic: topic.title, level, weakConcepts, material: content },
      })) as { explanation: string };
      setExplanation(result.explanation);
    } catch (error) {
      toast.error(errorMessage(error, "Could not create the explanation."));
    } finally {
      setBusy(null);
    }
  }

  return (
    <AppShell title="Study material" description="Paste notes or pick a topic — AI does the rest.">
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>What are you studying?</CardTitle>
            <CardDescription>
              Your current level for this topic: <strong>{level}</strong>
              {weakConcepts.length > 0 && ` · focusing on ${weakConcepts.join(", ")}`}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <TopicPicker value={topicId} onChange={setTopicId} />
            <div className="space-y-2">
              <Label htmlFor="content">Paste study material (optional)</Label>
              <Textarea
                id="content"
                rows={10}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Paste your notes, a textbook section or lecture transcript…"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={handleAnalyze} disabled={busy !== null}>
                {busy === "plan" ? "Analyzing…" : "Create learning plan"}
              </Button>
              <Button variant="outline" onClick={handleExplain} disabled={busy !== null}>
                {busy === "explain" ? "Writing…" : "Explain this to me"}
              </Button>
              {topicId && (
                <Button asChild variant="ghost">
                  <Link to="/quiz" search={{ topic: topicId }}>
                    Take a quiz
                  </Link>
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle>Learning plan</CardTitle>
              <CardDescription>Ordered steps built from your material.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {busy === "plan" ? (
                <Skeleton className="h-40 w-full" />
              ) : plan ? (
                <>
                  <p className="text-sm">{plan.summary}</p>
                  <div className="flex flex-wrap gap-2">
                    {plan.key_concepts.map((c) => (
                      <Badge key={c} variant="secondary">
                        {c}
                      </Badge>
                    ))}
                  </div>
                  <ol className="space-y-3">
                    {plan.plan.map((step, i) => (
                      <li key={i} className="rounded-lg border p-3">
                        <p className="text-sm font-semibold">
                          {i + 1}. {step.step}
                        </p>
                        <p className="text-muted-foreground text-sm">{step.detail}</p>
                      </li>
                    ))}
                  </ol>
                </>
              ) : (
                <p className="text-muted-foreground text-sm">
                  Pick a topic and press “Create learning plan”.
                </p>
              )}
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardHeader>
              <CardTitle>Personalized explanation</CardTitle>
              <CardDescription>Written for a {level} student.</CardDescription>
            </CardHeader>
            <CardContent>
              {busy === "explain" ? (
                <Skeleton className="h-40 w-full" />
              ) : explanation ? (
                <p className="whitespace-pre-wrap text-sm leading-relaxed">{explanation}</p>
              ) : (
                <p className="text-muted-foreground text-sm">
                  Press “Explain this to me” for a lesson at your level.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
