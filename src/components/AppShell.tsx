import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  BookOpen,
  GraduationCap,
  Layers,
  LayoutDashboard,
  Lightbulb,
  ListChecks,
  LogOut,
  TrendingUp,
  UserRound,
  Video,
} from "lucide-react";
import { useEffect, type ReactNode } from "react";

import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { touchStreak } from "@/lib/learnify";
import { cn } from "@/lib/utils";

export const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/topics", label: "Topics", icon: BookOpen },
  { to: "/study", label: "Study", icon: GraduationCap },
  { to: "/quiz", label: "Quiz", icon: ListChecks },
  { to: "/flashcards", label: "Flashcards", icon: Layers },
  { to: "/videos", label: "Videos", icon: Video },
  { to: "/progress", label: "Progress", icon: TrendingUp },
  { to: "/recommendations", label: "Next steps", icon: Lightbulb },
  { to: "/profile", label: "Profile", icon: UserRound },
] as const;

export function AppShell({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, loading } = useAuth();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/login" });
  }, [user, loading, navigate]);

  useEffect(() => {
    if (!user) return;
    void (async () => {
      const { data } = await supabase.from("profiles").select("id").eq("id", user.id).maybeSingle();
      if (!data) {
        const meta = (user.user_metadata ?? {}) as Record<string, string>;
        await supabase.from("profiles").insert({
          id: user.id,
          name: meta["name"] ?? user.email?.split("@")[0] ?? "Student",
          email: user.email ?? "",
          education_level: meta["education_level"] ?? "Undergraduate",
          learning_style: meta["learning_style"] ?? "Visual",
        });
      }
      await touchStreak(user.id);
    })();
  }, [user]);

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/login", replace: true });
  }

  if (loading || !user) {
    return (
      <div className="bg-soft-gradient min-h-screen p-8">
        <div className="mx-auto max-w-5xl space-y-4">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-soft-gradient min-h-screen">
      <div className="flex">
        <aside className="bg-card/80 sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r p-4 backdrop-blur lg:flex">
          <Link to="/" className="mb-6 px-2">
            <Logo />
          </Link>
          <nav className="flex-1 space-y-1">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  pathname === item.to
                    ? "bg-primary text-primary-foreground shadow-glow"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                )}
              >
                <item.icon className="size-4" />
                {item.label}
              </Link>
            ))}
          </nav>
          <Button variant="outline" className="mt-4 w-full" onClick={handleSignOut}>
            <LogOut className="size-4" /> Logout
          </Button>
        </aside>

        <div className="min-w-0 flex-1 pb-24 lg:pb-0">
          <header className="bg-card/70 sticky top-0 z-20 flex items-center justify-between gap-3 border-b px-4 py-3 backdrop-blur lg:px-8">
            <Link to="/" className="lg:hidden">
              <Logo compact />
            </Link>
            <div className="min-w-0">
              <h1 className="font-display truncate text-lg font-bold lg:text-2xl">{title}</h1>
              {description && (
                <p className="text-muted-foreground hidden truncate text-sm sm:block">
                  {description}
                </p>
              )}
            </div>
            <Button variant="ghost" size="sm" className="lg:hidden" onClick={handleSignOut}>
              <LogOut className="size-4" />
            </Button>
          </header>
          <main className="mx-auto w-full max-w-6xl px-4 py-6 lg:px-8">{children}</main>
        </div>
      </div>

      <nav className="bg-card/95 fixed inset-x-0 bottom-0 z-30 flex overflow-x-auto border-t px-1 py-1 backdrop-blur lg:hidden">
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className={cn(
              "flex min-w-16 flex-1 flex-col items-center gap-1 rounded-md px-1 py-2 text-[10px] font-medium",
              pathname === item.to ? "text-primary" : "text-muted-foreground",
            )}
          >
            <item.icon className="size-4" />
            {item.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
