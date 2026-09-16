import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useSearch } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/AppShell";
import { TopicPicker, useTopics } from "@/components/TopicPicker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { generateFlashcards } from "@/lib/learnify.functions";
import { errorMessage, recordProgress, type Level } from "@/lib/learnify";

export const Route = createFileRoute("/flashcards")({
  validateSearch: (search: Record<string, unknown>) => ({
    topic: typeof search["topic"] === "string" ? (search["topic"] as string) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Flashcards — Learnify AI" },
      {
        name: "description",
        content: "Generate AI flashcards for any topic and review the concepts you find hardest.",
      },
      { property: "og:title", content: "Flashcards — Learnify AI" },
      { property: "og:description", content: "Review AI flashcards built around your weak spots." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: FlashcardsPage,
});

function FlashcardsPage() {
  const search = useSearch({ from: "/flashcards" });
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data: topics = [] } = useTopics();
  const runGenerate = useServerFn(generateFlashcards);

  const [topicId, setTopicId] = useState<string | undefined>(search.topic);
  const [busy, setBusy] = useState(false);
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (search.topic) setTopicId(search.topic);
  }, [search.topic]);

  const topic = topics.find((t) => t.id === topicId);

  const { data: cards = [], isLoading } = useQuery({
    queryKey: ["flashcards", user?.id, topicId],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      let query = supabase
        .from("flashcards")
        .select("id, front, back, difficulty, concept, status, reviewed_count")
        .order("created_at", { ascending: false })
        .limit(60);
      if (topicId) query = query.eq("topic_id", topicId);
      const { data, error } = await query;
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

      const result = (await runGenerate({
        data: {
          topic: topic.title,
          count: 8,
          level: (progress.data?.understanding_level ?? "beginner") as Level,
          concepts: (weak.data ?? []).map((w) => w.concept),
        },
      })) as { cards: Array<{ front: string; back: string; difficulty?: string; concept?: string }> };

      if (!result.cards.length) {
        toast.error("No flashcards came back. Try again.");
        return;
      }

      const { error } = await supabase.from("flashcards").insert(
        result.cards.map((c) => ({
          user_id: user.id,
          topic_id: topic.id,
          front: c.front,
          back: c.back,
          difficulty: c.difficulty ?? "easy",
          concept: c.concept ?? "",
        })),
      );
      if (error) throw error;

      await recordProgress({ userId: user.id, topicId: topic.id, flashcards: result.cards.length });
      void queryClient.invalidateQueries({ queryKey: ["flashcards"] });
      toast.success("New flashcards added.");
    } catch (error) {
      toast.error(errorMessage(error, "Could not create flashcards."));
    } finally {
      setBusy(false);
    }
  }

  async function markCard(id: string, status: "known" | "difficult") {
    const card = cards.find((c) => c.id === id);
    await supabase
      .from("flashcards")
      .update({ status, reviewed_count: (card?.reviewed_count ?? 0) + 1 })
      .eq("id", id);
    void queryClient.invalidateQueries({ queryKey: ["flashcards"] });
  }

  return (
    <AppShell title="Flashcards" description="Quick recall practice on the concepts that matter.">
      <Card className="shadow-card mb-6">
        <CardHeader>
          <CardTitle>Create flashcards</CardTitle>
          <CardDescription>Built from your topic and your weak concepts.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-4">
          <div className="min-w-64 flex-1">
            <TopicPicker value={topicId} onChange={setTopicId} />
          </div>
          <Button onClick={handleGenerate} disabled={busy}>
            {busy ? "Creating…" : "Generate 8 flashcards"}
          </Button>
        </CardContent>
      </Card>

      {isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : cards.length === 0 ? (
        <p className="text-muted-foreground text-sm">No flashcards yet — generate your first set.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {cards.map((card) => (
            <Card key={card.id} className="shadow-card flex flex-col">
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-base">{card.front}</CardTitle>
                  <Badge variant={card.status === "difficult" ? "destructive" : "secondary"}>
                    {card.status}
                  </Badge>
                </div>
                {card.concept && <CardDescription>{card.concept}</CardDescription>}
              </CardHeader>
              <CardContent className="flex flex-1 flex-col justify-between gap-3">
                {flipped[card.id] ? (
                  <p className="text-sm">{card.back}</p>
                ) : (
                  <Button
                    variant="outline"
                    onClick={() => setFlipped((prev) => ({ ...prev, [card.id]: true }))}
                  >
                    Show answer
                  </Button>
                )}
                <div className="flex gap-2">
                  <Button size="sm" variant="secondary" onClick={() => markCard(card.id, "known")}>
                    I knew it
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => markCard(card.id, "difficult")}>
                    Still hard
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </AppShell>
  );
}
