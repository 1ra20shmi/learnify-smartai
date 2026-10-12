import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useSearch } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, XCircle } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { TopicPicker, useTopics } from "@/components/TopicPicker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { analyzePerformance, generateQuiz } from "@/lib/learnify.functions";
import {
  errorMessage,
  levelFromPercentage,
  recordProgress,
  saveWeakConcepts,
  type Level,
} from "@/lib/learnify";

type Question = {
  prompt: string;
  options: string[];
  correct_index: number;
  explanation: string;
  difficulty: string;
  concept: string;
  position: number;
};

type Analysis = {
  understanding_level: Level;
  summary: string;
  strengths: string[];
  weak_concepts: string[];
  next_steps: string[];
};

type Difficulty = "easy" | "medium" | "hard" | "mixed" | "adaptive";

export const Route = createFileRoute("/quiz")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { topic?: string; adaptive?: boolean } => ({
    ...(typeof search["topic"] === "string" ? { topic: search["topic"] as string } : {}),
    ...(search["adaptive"] === true || search["adaptive"] === "true" ? { adaptive: true } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Take a quiz — Learnify AI" },
      {
        name: "description",
        content:
          "Generate an adaptive multiple-choice quiz on any topic and get instant feedback on your weak concepts.",
      },
      { property: "og:title", content: "Take a quiz — Learnify AI" },
      {
        property: "og:description",
        content: "AI-generated quizzes that adapt to your understanding level.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: QuizPage,
});

function QuizPage() {
  const search = useSearch({ from: "/quiz" });
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data: topics = [] } = useTopics();
  const runGenerate = useServerFn(generateQuiz);
  const runAnalyze = useServerFn(analyzePerformance);

  const [topicId, setTopicId] = useState<string | undefined>(search.topic);
  const [count, setCount] = useState("5");
  const [difficulty, setDifficulty] = useState<Difficulty>(search.adaptive ? "adaptive" : "mixed");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [quizId, setQuizId] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [score, setScore] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (search.topic) setTopicId(search.topic);
  }, [search.topic]);

  const topic = topics.find((t) => t.id === topicId);

  const { data: context } = useQuery({
    queryKey: ["quiz-context", user?.id, topicId],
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
  const focusConcepts = context?.weak ?? [];

  async function handleGenerate() {
    if (!topic || !user) {
      toast.error("Pick a topic first.");
      return;
    }
    setGenerating(true);
    setAnalysis(null);
    setScore(null);
    setSubmitted(false);
    setAnswers({});
    setQuestions([]);
    try {
      const result = (await runGenerate({
        data: {
          topic: topic.title,
          count: Number(count),
          difficulty,
          level,
          focusConcepts,
        },
      })) as { questions: Question[] };

      if (!result.questions.length) {
        toast.error("The quiz came back empty. Try again.");
        return;
      }

      const { data: quiz, error } = await supabase
        .from("quizzes")
        .insert({
          user_id: user.id,
          topic_id: topic.id,
          title: `${topic.title} quiz`,
          difficulty,
          question_count: result.questions.length,
          is_adaptive: difficulty === "adaptive",
          focus_concepts: focusConcepts,
        })
        .select("id")
        .single();
      if (error) throw error;

      await supabase.from("questions").insert(
        result.questions.map((q) => ({
          quiz_id: quiz.id,
          user_id: user.id,
          position: q.position,
          prompt: q.prompt,
          options: q.options,
          correct_index: q.correct_index,
          explanation: q.explanation,
          difficulty: q.difficulty,
          concept: q.concept,
        })),
      );

      setQuizId(quiz.id);
      setQuestions(result.questions);
      toast.success("Your quiz is ready.");
    } catch (error) {
      toast.error(errorMessage(error, "Could not generate this quiz."));
    } finally {
      setGenerating(false);
    }
  }

  async function handleSubmit() {
    if (!user || !questions.length) return;
    if (Object.keys(answers).length < questions.length) {
      toast.error("Answer every question first.");
      return;
    }
    setSubmitting(true);
    try {
      const detailed = questions.map((q) => {
        const chosenIndex = answers[q.position] ?? -1;
        return {
          question: q.prompt.slice(0, 600),
          concept: q.concept,
          difficulty: q.difficulty,
          chosen: q.options[chosenIndex] ?? "",
          correct: q.options[q.correct_index] ?? "",
          isCorrect: chosenIndex === q.correct_index,
        };
      });
      const correct = detailed.filter((a) => a.isCorrect).length;
      const percentage = Math.round((correct / questions.length) * 100);
      setScore(correct);
      setSubmitted(true); // reveal per-question feedback immediately

      const result = (await runAnalyze({
        data: {
          topic: topic?.title ?? "this topic",
          score: correct,
          total: questions.length,
          answers: detailed,
        },
      })) as Analysis;
      setAnalysis(result);

      await supabase.from("quiz_attempts").insert({
        user_id: user.id,
        quiz_id: quizId,
        topic_id: topicId ?? null,
        score: correct,
        total: questions.length,
        percentage,
        understanding_level: result.understanding_level ?? levelFromPercentage(percentage),
        answers: detailed,
        analysis: JSON.parse(JSON.stringify(result)),
      });

      if (topicId) {
        await saveWeakConcepts({
          userId: user.id,
          topicId,
          concepts: result.weak_concepts ?? [],
          strengths: result.strengths ?? [],
        });
        await recordProgress({
          userId: user.id,
          topicId,
          level: result.understanding_level ?? levelFromPercentage(percentage),
          mastery: percentage,
          quizzes: 1,
        });
      }

      void queryClient.invalidateQueries({ queryKey: ["quiz-context"] });
      toast.success(`You scored ${correct}/${questions.length}.`);
    } catch (error) {
      toast.error(errorMessage(error, "Could not score this quiz."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell
      title="Take a quiz"
      description="AI questions built around your topic and your weak concepts."
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="shadow-card lg:col-span-1">
          <CardHeader>
            <CardTitle>Quiz setup</CardTitle>
            <CardDescription>
              Current level for this topic: <strong>{level}</strong>
              {focusConcepts.length > 0 && ` · focusing on ${focusConcepts.join(", ")}`}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <TopicPicker value={topicId} onChange={setTopicId} />

            <div className="space-y-2">
              <Label>Number of questions</Label>
              <Select value={count} onValueChange={setCount}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {["3", "5", "8", "10"].map((n) => (
                    <SelectItem key={n} value={n}>
                      {n} questions
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Difficulty</Label>
              <Select
                value={difficulty}
                onValueChange={(value) => setDifficulty(value as Difficulty)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="adaptive">Adaptive (matches your level)</SelectItem>
                  <SelectItem value="easy">Easy</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="hard">Hard</SelectItem>
                  <SelectItem value="mixed">Mixed</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button onClick={handleGenerate} disabled={generating} className="w-full">
              {generating ? "Generating…" : "Generate quiz"}
            </Button>
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-2">
          {generating && <Skeleton className="h-64 w-full" />}

          {!generating && questions.length === 0 && (
            <Card className="shadow-card">
              <CardContent className="text-muted-foreground p-6 text-sm">
                Pick a topic and press “Generate quiz” to start.
              </CardContent>
            </Card>
          )}

          {questions.map((q) => {
            const chosen = answers[q.position];
            return (
              <Card key={q.position} className="shadow-card">
                <CardHeader>
                  <div className="flex items-start justify-between gap-3">
                    <CardTitle className="text-base">
                      {q.position + 1}. {q.prompt}
                    </CardTitle>
                    <Badge variant="secondary">{q.difficulty}</Badge>
                  </div>
                  {q.concept && <CardDescription>Concept: {q.concept}</CardDescription>}
                </CardHeader>
                <CardContent className="space-y-2">
                  {q.options.map((option, i) => {
                    const selected = chosen === i;
                    const reveal = submitted;
                    const isCorrect = i === q.correct_index;
                    const tone = reveal && isCorrect
                      ? "border-2 border-success bg-success/15 text-foreground"
                      : reveal && selected
                        ? "border-2 border-destructive bg-destructive/10 text-foreground"
                        : selected
                          ? "border-primary bg-accent"
                          : reveal
                            ? "opacity-70"
                            : "hover:bg-accent";
                    return (
                      <button
                        key={i}
                        type="button"
                        disabled={reveal}
                        onClick={() => setAnswers((prev) => ({ ...prev, [q.position]: i }))}
                        aria-pressed={selected}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors ${tone}`}
                      >
                        <span>{option}</span>
                        {reveal && isCorrect && <CheckCircle2 className="text-success h-5 w-5 shrink-0" aria-label="Correct option" />}
                        {reveal && selected && !isCorrect && <XCircle className="text-destructive h-5 w-5 shrink-0" aria-label="Your incorrect choice" />}
                      </button>
                    );
                  })}
                  {submitted && (
                    chosen === q.correct_index ? (
                      <p className="text-success flex items-center gap-1 pt-2 text-sm font-semibold"><CheckCircle2 className="h-4 w-4" /> Correct answer!</p>
                    ) : (
                      <p className="text-destructive flex items-center gap-1 pt-2 text-sm font-semibold"><XCircle className="h-4 w-4" /> Incorrect answer.</p>
                    )
                  )}
                  {submitted && q.explanation && (
                    <p className="text-muted-foreground pt-2 text-sm">{q.explanation}</p>
                  )}
                </CardContent>
              </Card>
            );
          })}

          {questions.length > 0 && !submitted && (
            <Button onClick={handleSubmit} disabled={submitting} size="lg">
              {submitting ? "Checking…" : "Submit answers"}
            </Button>
          )}

          {submitted && score !== null && !analysis && (
            <Card className="shadow-card"><CardHeader><CardTitle>Result: {score}/{questions.length}</CardTitle><CardDescription>Analysing your answers…</CardDescription></CardHeader></Card>
          )}

          {analysis && (
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle>
                  Result: {score}/{questions.length}
                </CardTitle>
                <CardDescription>
                  Understanding level: <strong>{analysis.understanding_level}</strong>
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <p>{analysis.summary}</p>
                {analysis.weak_concepts?.length > 0 && (
                  <div>
                    <p className="font-semibold">Work on these</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {analysis.weak_concepts.map((c) => (
                        <Badge key={c} variant="destructive">
                          {c}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
                {analysis.next_steps?.length > 0 && (
                  <ul className="list-disc space-y-1 pl-5">
                    {analysis.next_steps.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </AppShell>
  );
}
