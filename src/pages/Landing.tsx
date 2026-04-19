import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Zap, KanbanSquare, Users, BarChart3, ArrowRight, Sparkles, Github, MessageSquare } from "lucide-react";
import { cn } from "@/lib/utils";

const features = [
  {
    icon: KanbanSquare,
    title: "Sprint boards",
    desc: "Kanban with drag-and-drop, swimlanes, and role-aware views that match how your team works.",
  },
  {
    icon: Users,
    title: "Role-based workspaces",
    desc: "Dedicated surfaces for Product Owners, Scrum Masters, and Developers — plus live engineering tools.",
  },
  {
    icon: BarChart3,
    title: "Delivery intelligence",
    desc: "Velocity, burndown, GitHub activity, and AI-assisted insights in one premium dashboard.",
  },
  {
    icon: Github,
    title: "GitHub in context",
    desc: "Repos, PRs, and code health tied to sprints and tasks — not another disconnected tab.",
  },
  {
    icon: MessageSquare,
    title: "Discussions & team",
    desc: "Threads, mentions, and team coordination without leaving the product.",
  },
  {
    icon: Sparkles,
    title: "AI-assisted planning",
    desc: "Summaries, risk signals, and backlog suggestions when you connect your workspace.",
  },
];

export default function Landing() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-background">
      <div className="pointer-events-none absolute inset-0">
        <div className="auth-blob absolute -left-[30%] -top-[20%] h-[min(100vw,720px)] w-[min(100vw,720px)] rounded-full bg-gradient-to-br from-primary/25 via-accent/15 to-transparent blur-3xl" />
        <div className="auth-blob auth-blob-delay absolute -bottom-[35%] -right-[20%] h-[min(110vw,780px)] w-[min(110vw,780px)] rounded-full bg-gradient-to-tl from-accent/20 via-primary/10 to-transparent blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_90%_60%_at_50%_-10%,hsl(var(--primary)/0.12),transparent)]" />
      </div>

      <header className="relative z-10 border-b border-border/40 bg-card/40 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/landing" className="group flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-accent shadow-lg shadow-primary/25 transition-transform group-hover:scale-105">
              <Zap className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="text-lg font-bold tracking-tight">ScrumFlow</span>
          </Link>
          <div className="flex items-center gap-2">
            <Button variant="ghost" className="rounded-xl" asChild>
              <Link to="/signin">Sign in</Link>
            </Button>
            <Button className="rounded-xl bg-gradient-to-r from-primary to-primary/90 shadow-md shadow-primary/25" asChild>
              <Link to="/signup">Get started</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-4 pb-24 pt-16 sm:px-6 sm:pt-20">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-border/60 bg-card/60 px-4 py-1.5 text-xs font-medium text-muted-foreground backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            Jira · Linear · Notion — reimagined as one calm workspace
          </div>
          <h1 className="text-balance text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl">
            <span className="text-gradient">Ship faster</span>
            <span className="text-foreground"> with clarity your whole team can feel</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-pretty text-lg text-muted-foreground sm:text-xl">
            Plan sprints, align on priorities, monitor GitHub activity, and run discussions — in a premium, responsive
            experience built for modern agile teams.
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button
              size="lg"
              className="h-12 rounded-2xl bg-gradient-to-r from-primary to-primary/90 px-8 text-base shadow-xl shadow-primary/25"
              asChild
            >
              <Link to="/signup">
                Create free account
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" className="h-12 rounded-2xl border-border/80 bg-card/50 px-8 text-base backdrop-blur-sm" asChild>
              <Link to="/signin">Sign in</Link>
            </Button>
          </div>
        </div>

        <div className="mt-20 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div
              key={f.title}
              className={cn(
                "group rounded-2xl border border-border/50 bg-card/50 p-6 shadow-sm backdrop-blur-xl transition-all duration-300",
                "hover:-translate-y-1 hover:border-primary/25 hover:shadow-lg hover:shadow-primary/5",
              )}
            >
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary/15 to-accent/10 text-primary transition-transform group-hover:scale-105">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="font-semibold tracking-tight">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </div>
      </main>

      <footer className="relative z-10 border-t border-border/40 bg-card/30 py-8 text-center text-sm text-muted-foreground backdrop-blur-sm">
        © {new Date().getFullYear()} ScrumFlow · Built for agile engineering teams
      </footer>
    </div>
  );
}
