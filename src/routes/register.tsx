import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Logo } from "@/components/Logo";
import { GoogleButton } from "@/routes/login";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/register")({
  head: () => ({
    meta: [
      { title: "Create your account — Learnify AI" },
      {
        name: "description",
        content:
          "Sign up for Learnify AI and get quizzes, explanations and video lessons matched to your understanding level.",
      },
      { property: "og:title", content: "Create your account — Learnify AI" },
      {
        property: "og:description",
        content: "Sign up for Learnify AI and learn at your own understanding level.",
      },
    ],
  }),
  component: RegisterPage,
});

export const EDUCATION_LEVELS = [
  "School (grades 6-10)",
  "Higher secondary (11-12)",
  "Undergraduate",
  "Postgraduate",
  "Self-learner",
];

export const LEARNING_STYLES = ["Visual", "Reading & writing", "Examples first", "Step by step"];

function validatePassword(password: string): string | null {
  if (password.length < 8) return "Password must be at least 8 characters.";
  if (!/[A-Za-z]/.test(password)) return "Password must contain a letter.";
  if (!/[0-9]/.test(password)) return "Password must contain a number.";
  return null;
}

function RegisterPage() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    educationLevel: "Undergraduate",
    learningStyle: "Visual",
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) navigate({ to: "/dashboard" });
  }, [user, loading, navigate]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const passwordError = validatePassword(form.password);
    if (passwordError) {
      toast.error(passwordError);
      return;
    }
    if (form.name.trim().length < 2) {
      toast.error("Please enter your name.");
      return;
    }

    setSubmitting(true);
    const { data, error } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: {
        emailRedirectTo: `${window.location.origin}/dashboard`,
        data: {
          name: form.name,
          education_level: form.educationLevel,
          learning_style: form.learningStyle,
        },
      },
    });
    setSubmitting(false);

    if (error) {
      toast.error(error.message);
      return;
    }

    if (data.session) {
      toast.success("Account created. Welcome to Learnify AI!");
      navigate({ to: "/dashboard" });
    } else {
      toast.success("Check your inbox to confirm your email, then sign in.");
      navigate({ to: "/login" });
    }
  }

  return (
    <div className="bg-soft-gradient flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-lg">
        <Link to="/" className="mb-6 flex justify-center">
          <Logo />
        </Link>
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="text-2xl">Create your student account</CardTitle>
            <CardDescription>
              Tell us a little about you so lessons start at the right level.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Full name</Label>
                <Input
                  id="name"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Ada Lovelace"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@college.edu"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  required
                  autoComplete="new-password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="At least 8 characters, with a number"
                />
                <p className="text-muted-foreground text-xs">
                  Minimum 8 characters, including a letter and a number.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Education level</Label>
                  <Select
                    value={form.educationLevel}
                    onValueChange={(value) => setForm({ ...form, educationLevel: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {EDUCATION_LEVELS.map((level) => (
                        <SelectItem key={level} value={level}>
                          {level}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Preferred learning style</Label>
                  <Select
                    value={form.learningStyle}
                    onValueChange={(value) => setForm({ ...form, learningStyle: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {LEARNING_STYLES.map((style) => (
                        <SelectItem key={style} value={style}>
                          {style}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? "Creating account…" : "Create account"}
              </Button>
            </form>

            <GoogleButton label="Continue with Google" />

            <p className="text-muted-foreground mt-6 text-center text-sm">
              Already have an account?{" "}
              <Link to="/login" className="text-primary font-medium hover:underline">
                Login
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
