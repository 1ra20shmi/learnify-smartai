import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BarChart3,
  Brain,
  ClipboardCheck,
  Flame,
  Layers,
  PlayCircle,
  Sparkles,
  Target,
  Video,
} from "lucide-react";

import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import heroImage from "@/assets/hero-learnify.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Learnify AI — Learn Smarter. Learn Your Way." },
      {
        name: "description",
        content:
          "Learnify AI measures your understanding from quizzes, pinpoints weak concepts and generates personalized explanations, adaptive quizzes, flashcards and AI video lessons.",
      },
      { property: "og:title", content: "Learnify AI — Learn Smarter. Learn Your Way." },
      {
        property: "og:description",
        content:
          "An AI learning platform that adapts to your understanding level and teaches your weak concepts with personalized video lessons.",
      },
    ],
  }),
  component: Landing,
});

const features = [
  {
    icon: Brain,
    title: "Understanding level analysis",
    text: "Every quiz answer is analysed to place you at beginner, basic, intermediate or advanced.",
  },
  {
    icon: Target,
    title: "Weak concept detection",
    text: "Learnify names the exact ideas you are missing — not just a score out of five.",
  },
  {
    icon: ClipboardCheck,
    title: "Adaptive quizzes",
    text: "The next quiz gets easier or harder automatically and retests your weak spots.",
  },
  {
    icon: Video,
    title: "Personalized AI videos",
    text: "A narrated lesson is written and generated for your weak concepts only.",
  },
  {
    icon: Layers,
    title: "Smart flashcards",
    text: "Flip, mark as known or difficult and review the hard ones again later.",
  },
  {
    icon: BarChart3,
    title: "Progress tracking",
    text: "Scores over time, topic mastery, streaks and overall improvement in one place.",
  },
];

const steps = [
  { title: "Pick a topic", text: "Type a topic, paste notes or choose from the topic library." },
  { title: "Take a quiz", text: "AI writes questions at the right difficulty for you." },
  { title: "Get analysed", text: "Learnify finds your level and your weak concepts." },
  { title: "Learn your way", text: "Personalized explanation, video lesson and adaptive retest." },
];

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Logo />
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link to="/login">Login</Link>
            </Button>
            <Button asChild size="sm">
              <Link to="/register">Get Started</Link>
            </Button>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="bg-soft-gradient">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:py-24 lg:grid-cols-2">
            <div>
              <span className="border-accent/40 bg-accent/10 text-accent-foreground inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium">
                <Sparkles className="size-3.5" /> AI tutor that adapts to you
              </span>
              <h1 className="mt-5 text-4xl leading-tight font-bold md:text-6xl">
                Learn Smarter.
                <br />
                <span className="text-gradient">Learn Your Way.</span>
              </h1>
              <p className="text-muted-foreground mt-5 max-w-xl text-base md:text-lg">
                Learnify AI understands how much you already know. It analyses your quiz
                performance, finds the concepts holding you back, and rebuilds the lesson —
                explanations, flashcards, adaptive quizzes and a personalized video — around exactly
                those gaps.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button asChild size="lg">
                  <Link to="/register">
                    Get Started <ArrowRight className="size-4" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link to="/login">Login</Link>
                </Button>
              </div>
            </div>
            <div className="relative">
              <img
                src={heroImage}
                alt="Student learning with AI-generated quizzes, progress charts and video lessons"
                className="shadow-card w-full rounded-3xl"
                loading="eager"
              />
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="mx-auto max-w-6xl px-4 py-16 md:py-20">
          <h2 className="text-center text-3xl font-bold md:text-4xl">Everything a student needs</h2>
          <p className="text-muted-foreground mx-auto mt-3 max-w-2xl text-center">
            One platform that measures understanding and then teaches to it.
          </p>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <Card key={feature.title} className="shadow-card border-border/60">
                <CardContent className="pt-6">
                  <span className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-xl">
                    <feature.icon className="size-5" />
                  </span>
                  <h3 className="mt-4 text-lg font-semibold">{feature.title}</h3>
                  <p className="text-muted-foreground mt-2 text-sm">{feature.text}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section className="bg-muted/40 border-y border-border/60">
          <div className="mx-auto max-w-6xl px-4 py-16 md:py-20">
            <h2 className="text-center text-3xl font-bold md:text-4xl">How it works</h2>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((step, index) => (
                <Card key={step.title} className="border-border/60 bg-card">
                  <CardContent className="pt-6">
                    <span className="bg-hero-gradient text-primary-foreground font-display flex size-9 items-center justify-center rounded-full text-sm font-bold">
                      {index + 1}
                    </span>
                    <h3 className="mt-4 font-semibold">{step.title}</h3>
                    <p className="text-muted-foreground mt-2 text-sm">{step.text}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Personalized learning */}
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:py-20 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl font-bold md:text-4xl">AI that teaches at your level</h2>
            <p className="text-muted-foreground mt-4">
              Score 2 out of 5 on Python Functions? Learnify does not just show a red cross. It
              reports what you already understand, names the weak concepts — parameters, return
              values — and rewrites the explanation in beginner language with tiny examples.
            </p>
            <ul className="mt-6 space-y-3 text-sm">
              {[
                "Beginner: very simple words, small examples, no jargon",
                "Intermediate: deeper reasoning and practical examples",
                "Advanced: edge cases and challenging problems",
              ].map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <Target className="text-accent mt-0.5 size-4 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <Card className="shadow-card border-border/60">
            <CardContent className="space-y-3 pt-6 text-sm">
              <p className="text-muted-foreground font-medium">Example analysis</p>
              <p>
                <strong>Topic:</strong> Python Functions · <strong>Quiz:</strong> 2/5
              </p>
              <p className="text-muted-foreground">
                You understand what a function is and how to call it. Parameters and return values
                are unclear, so the next lesson starts there with very small examples.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                {["Parameters", "Return values"].map((tag) => (
                  <span
                    key={tag}
                    className="bg-destructive/10 text-destructive rounded-full px-3 py-1 text-xs font-medium"
                  >
                    Weak: {tag}
                  </span>
                ))}
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Video learning */}
        <section className="bg-muted/40 border-y border-border/60">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:py-20 lg:grid-cols-2">
            <Card className="shadow-card order-2 border-border/60 lg:order-1">
              <CardContent className="pt-6">
                <div className="bg-hero-gradient text-primary-foreground flex aspect-video items-center justify-center rounded-2xl">
                  <PlayCircle className="size-14 opacity-90" />
                </div>
                <p className="mt-4 text-sm font-semibold">
                  Understanding Python parameters and return values
                </p>
                <p className="text-muted-foreground mt-1 text-xs">
                  Generated for you · beginner level · 3 minutes
                </p>
              </CardContent>
            </Card>
            <div className="order-1 lg:order-2">
              <h2 className="text-3xl font-bold md:text-4xl">Personalized AI video lessons</h2>
              <p className="text-muted-foreground mt-4">
                Learnify writes a narration script that covers only your weak concepts at your
                level, then sends it to the video engine. Each lesson is short, uses examples, and
                ends with a practice question. If video rendering is not configured, the same lesson
                is delivered as a readable script — nothing breaks.
              </p>
              <Button asChild className="mt-6" size="lg">
                <Link to="/register">
                  Generate my first lesson <ArrowRight className="size-4" />
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Progress */}
        <section className="mx-auto max-w-6xl px-4 py-16 md:py-20">
          <div className="grid gap-10 lg:grid-cols-2">
            <div>
              <h2 className="text-3xl font-bold md:text-4xl">See yourself improving</h2>
              <p className="text-muted-foreground mt-4">
                Quiz scores over time, topic-wise mastery, strong and weak concepts, videos watched,
                flashcards reviewed and a daily streak that keeps you coming back.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[
                { icon: BarChart3, label: "Score trend", value: "40% → 80%" },
                { icon: Flame, label: "Learning streak", value: "7 days" },
                { icon: Layers, label: "Flashcards", value: "48 reviewed" },
                { icon: Video, label: "AI lessons", value: "5 generated" },
              ].map((stat) => (
                <Card key={stat.label} className="border-border/60">
                  <CardContent className="pt-6">
                    <stat.icon className="text-primary size-5" />
                    <p className="mt-3 text-xl font-bold">{stat.value}</p>
                    <p className="text-muted-foreground text-xs">{stat.label}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/60 bg-card">
        <div className="text-muted-foreground mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm md:flex-row">
          <Logo />
          <p>Learnify AI — personalized learning powered by AI.</p>
          <div className="flex gap-4">
            <Link to="/login" className="hover:text-foreground">
              Login
            </Link>
            <Link to="/register" className="hover:text-foreground">
              Sign up
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
