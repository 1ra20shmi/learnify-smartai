import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/AppShell";
import { useTopics } from "@/components/TopicPicker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { errorMessage } from "@/lib/learnify";

export const Route = createFileRoute("/topics")({
  head: () => ({
    meta: [
      { title: "Topics — Learnify AI" },
      {
        name: "description",
        content: "Browse the starter topic library or add your own subject to study.",
      },
      { property: "og:title", content: "Topics — Learnify AI" },
      { property: "og:description", content: "Pick a topic and start learning at your level." },
    ],
  }),
  component: TopicsPage,
});

function TopicsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data: topics = [], isLoading } = useTopics();
  const [form, setForm] = useState({ title: "", description: "", category: "General" });
  const [saving, setSaving] = useState(false);

  async function addTopic(event: React.FormEvent) {
    event.preventDefault();
    if (!user || form.title.trim().length < 2) {
      toast.error("Give your topic a name.");
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("topics").insert({
      user_id: user.id,
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category.trim() || "General",
    });
    setSaving(false);
    if (error) {
      toast.error(errorMessage(error, "Could not save the topic."));
      return;
    }
    toast.success("Topic added.");
    setForm({ title: "", description: "", category: "General" });
    void queryClient.invalidateQueries({ queryKey: ["topics"] });
  }

  async function removeTopic(id: string) {
    const { error } = await supabase.from("topics").delete().eq("id", id);
    if (error) {
      toast.error(errorMessage(error, "Could not delete the topic."));
      return;
    }
    toast.success("Topic removed.");
    void queryClient.invalidateQueries({ queryKey: ["topics"] });
  }

  return (
    <AppShell title="Topics" description="Choose what to learn next.">
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="shadow-card lg:col-span-1">
          <CardHeader>
            <CardTitle>Add your own topic</CardTitle>
            <CardDescription>Anything you are studying right now.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={addTopic} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Python Functions"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <Input
                  id="category"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  placeholder="Programming"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="What should this topic cover?"
                />
              </div>
              <Button type="submit" className="w-full" disabled={saving}>
                {saving ? "Saving…" : "Add topic"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-4 lg:col-span-2">
          {isLoading ? (
            <>
              <Skeleton className="h-28 w-full" />
              <Skeleton className="h-28 w-full" />
            </>
          ) : topics.length === 0 ? (
            <Card className="shadow-card">
              <CardContent className="text-muted-foreground py-10 text-center text-sm">
                No topics yet — add your first one.
              </CardContent>
            </Card>
          ) : (
            topics.map((topic) => (
              <Card key={topic.id} className="shadow-card">
                <CardContent className="flex flex-wrap items-start justify-between gap-4 py-5">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-lg font-semibold">{topic.title}</h2>
                      <Badge variant="secondary">{topic.category}</Badge>
                      {topic.user_id === null && <Badge variant="outline">Starter library</Badge>}
                    </div>
                    <p className="text-muted-foreground mt-1 text-sm">{topic.description}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button asChild size="sm">
                      <Link to="/study" search={{ topic: topic.id }}>
                        Study
                      </Link>
                    </Button>
                    <Button asChild size="sm" variant="outline">
                      <Link to="/quiz" search={{ topic: topic.id }}>
                        Quiz
                      </Link>
                    </Button>
                    <Button asChild size="sm" variant="outline">
                      <Link to="/flashcards" search={{ topic: topic.id }}>
                        Flashcards
                      </Link>
                    </Button>
                    {topic.user_id && (
                      <Button size="sm" variant="ghost" onClick={() => removeTopic(topic.id)}>
                        Delete
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </AppShell>
  );
}
