import { Link } from "react-router-dom";
import { Zap } from "lucide-react";
import { cn } from "@/lib/utils";

interface AuthShellProps {
  children: React.ReactNode;
  /** Tailwind max-width class for the card column */
  maxWidthClassName?: string;
  className?: string;
}

export function AuthBrandLink() {
  return (
    <Link
      to="/landing"
      className="group inline-flex items-center justify-center gap-2.5 transition-opacity hover:opacity-90"
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-accent shadow-lg shadow-primary/25 transition-transform duration-300 group-hover:scale-105">
        <Zap className="h-5 w-5 text-primary-foreground" />
      </div>
      <span className="bg-gradient-to-r from-foreground to-foreground/80 bg-clip-text text-xl font-bold tracking-tight text-transparent dark:from-white dark:to-white/80">
        ScrumFlow
      </span>
    </Link>
  );
}

export function AuthShell({ children, maxWidthClassName = "max-w-md", className }: AuthShellProps) {
  return (
    <div className={cn("relative min-h-screen w-full overflow-hidden bg-background", className)}>
      {/* Animated mesh / orbs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="auth-blob absolute -left-[20%] -top-[20%] h-[min(80vw,520px)] w-[min(80vw,520px)] rounded-full bg-gradient-to-br from-primary/30 via-accent/20 to-transparent blur-3xl"
          aria-hidden
        />
        <div
          className="auth-blob auth-blob-delay absolute -bottom-[25%] -right-[15%] h-[min(90vw,600px)] w-[min(90vw,600px)] rounded-full bg-gradient-to-tl from-accent/25 via-primary/15 to-transparent blur-3xl"
          aria-hidden
        />
        <div
          className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,hsl(var(--primary)/0.12),transparent)]"
          aria-hidden
        />
        <div
          className="absolute inset-0 opacity-[0.35] dark:opacity-[0.2]"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%239C92AC' fill-opacity='0.08'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          }}
          aria-hidden
        />
      </div>

      <div
        className={cn(
          "relative z-10 mx-auto flex min-h-screen w-full flex-col items-center justify-center px-4 py-10 sm:px-6",
          maxWidthClassName,
        )}
      >
        {children}
      </div>
    </div>
  );
}
