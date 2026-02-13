import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Zap, KanbanSquare, Users, BarChart3, ArrowRight } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="h-16 border-b flex items-center justify-between px-6 md:px-12">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center">
            <Zap className="w-4 h-4 text-primary-foreground" />
          </div>
          <span className="font-bold text-lg tracking-tight">ScrumFlow</span>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="ghost" asChild>
            <Link to="/signin">Sign In</Link>
          </Button>
          <Button asChild>
            <Link to="/signup">Get Started</Link>
          </Button>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-6 text-center max-w-4xl mx-auto gap-8 py-20">
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
          Scrum management for teams that ship
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl">
          Plan sprints, manage backlogs, track progress, and collaborate across roles — built for Scrum Masters, Product Owners, and Developers.
        </p>
        <div className="flex gap-3">
          <Button size="lg" asChild>
            <Link to="/signup">
              Create Account <ArrowRight className="ml-2 w-4 h-4" />
            </Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link to="/signin">Sign In</Link>
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-16 w-full text-left">
          {[
            { icon: KanbanSquare, title: "Sprint Boards", desc: "Kanban boards with drag-and-drop task management across sprint cycles." },
            { icon: Users, title: "Role-Based Workspaces", desc: "Dedicated interfaces for Scrum Masters, Product Owners, and Developers." },
            { icon: BarChart3, title: "Progress Analytics", desc: "Burndown charts, velocity tracking, and workload distribution insights." },
          ].map(f => (
            <div key={f.title} className="p-6 rounded-xl border bg-card space-y-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <f.icon className="w-5 h-5 text-primary" />
              </div>
              <h3 className="font-semibold">{f.title}</h3>
              <p className="text-sm text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </div>
      </main>

      <footer className="border-t py-6 text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()} ScrumFlow
      </footer>
    </div>
  );
}
