import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { LucideIcon } from "lucide-react";
import {
  Zap,
  Code2,
  ClipboardList,
  UsersRound,
  Briefcase,
  ShieldCheck,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { useAuth, type AppRole } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { AuthShell, AuthBrandLink } from "@/components/auth/AuthShell";
import { cn } from "@/lib/utils";

interface RoleOption {
  role: AppRole;
  title: string;
  description: string;
  icon: LucideIcon;
  /** gradient accent for icon tile */
  accent: string;
}

const primaryRoles: RoleOption[] = [
  {
    role: "product_owner",
    title: "Product Owner",
    description: "Own the roadmap, prioritize the backlog, and align delivery with customer value.",
    icon: ClipboardList,
    accent: "from-violet-500/90 to-fuchsia-600/90",
  },
  {
    role: "scrum_master",
    title: "Scrum Master",
    description: "Facilitate sprints, clear blockers, and help the team ship with predictable rhythm.",
    icon: UsersRound,
    accent: "from-emerald-500/90 to-teal-600/90",
  },
  {
    role: "developer",
    title: "Developer",
    description: "Build features, review code, and collaborate across tasks, PRs, and the live workspace.",
    icon: Code2,
    accent: "from-sky-500/90 to-blue-600/90",
  },
];

const secondaryRoles: RoleOption[] = [
  {
    role: "freelancer",
    title: "Freelancer",
    description: "Pick up scoped work and collaborate through the marketplace.",
    icon: Briefcase,
    accent: "from-amber-500/90 to-orange-600/90",
  },
  {
    role: "admin",
    title: "Administrator",
    description: "Manage workspace settings, members, and integrations.",
    icon: ShieldCheck,
    accent: "from-rose-500/90 to-red-600/90",
  },
];

export default function SelectRole() {
  const [selectedRole, setSelectedRole] = useState<AppRole | null>(null);
  const [loading, setLoading] = useState(false);
  const { user, updateProfile } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    if (!user) navigate("/signin", { replace: true });
  }, [user, navigate]);

  if (!user) return null;

  const handleContinue = () => {
    if (!selectedRole) {
      toast({
        title: "Choose a role",
        description: "Select the role that best matches how you’ll use ScrumFlow.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      updateProfile({ role: selectedRole });
      const label = [...primaryRoles, ...secondaryRoles].find((r) => r.role === selectedRole)?.title ?? selectedRole;
      toast({
        title: "You’re all set",
        description: `Welcome — ${label}`,
      });
      setLoading(false);
      setTimeout(() => navigate("/", { replace: true }), 400);
    } catch (err) {
      console.error(err);
      toast({
        title: "Something went wrong",
        description: "Couldn’t save your role. Try again.",
        variant: "destructive",
      });
      setLoading(false);
    }
  };

  const RoleCard = ({ option, featured }: { option: RoleOption; featured?: boolean }) => {
    const Icon = option.icon;
    const active = selectedRole === option.role;
    return (
      <button
        type="button"
        onClick={() => setSelectedRole(option.role)}
        className={cn(
          "group relative w-full rounded-2xl border text-left transition-all duration-300",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          featured ? "p-6 md:p-7" : "p-4",
          active
            ? "border-primary/60 bg-primary/5 shadow-[0_0_0_1px_hsl(var(--primary)/0.35),0_18px_50px_-24px_hsl(var(--primary)/0.45)]"
            : "border-border/60 bg-card/40 backdrop-blur-sm hover:-translate-y-0.5 hover:border-primary/25 hover:bg-card/60 hover:shadow-lg dark:border-white/10 dark:bg-card/30",
        )}
      >
        <div className="flex gap-4">
          <div
            className={cn(
              "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg transition-transform duration-300 group-hover:scale-105",
              option.accent,
            )}
          >
            <Icon className="h-6 w-6" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-start justify-between gap-2">
              <h3 className={cn("font-semibold tracking-tight", featured ? "text-lg" : "text-base")}>
                {option.title}
              </h3>
              <span
                className={cn(
                  "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-muted-foreground/30 bg-background/80",
                )}
              >
                {active && (
                  <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </span>
            </div>
            <p className={cn("text-muted-foreground leading-relaxed", featured ? "text-sm" : "text-xs md:text-sm")}>
              {option.description}
            </p>
          </div>
        </div>
      </button>
    );
  };

  return (
    <AuthShell maxWidthClassName="max-w-3xl">
      <Card
        className={cn(
          "w-full animate-slide-in rounded-2xl border border-border/60 bg-card/75 shadow-2xl shadow-primary/5 backdrop-blur-2xl",
          "dark:border-white/10 dark:bg-card/50",
        )}
      >
        <CardHeader className="space-y-3 pb-2 text-center">
          <div className="flex justify-center">
            <AuthBrandLink />
          </div>
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Sparkles className="h-5 w-5" />
          </div>
          <CardTitle className="text-2xl font-semibold tracking-tight">Hi {user.fullName.split(" ")[0]}, choose your role</CardTitle>
          <CardDescription className="text-base">
            We personalize your dashboard, navigation, and permissions based on this choice.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-8 pt-2">
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Primary roles</p>
            <div className="grid gap-4 lg:grid-cols-3">
              {primaryRoles.map((option) => (
                <RoleCard key={option.role} option={option} featured />
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Other</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {secondaryRoles.map((option) => (
                <RoleCard key={option.role} option={option} />
              ))}
            </div>
          </div>

          <Button
            type="button"
            onClick={handleContinue}
            disabled={!selectedRole || loading}
            size="lg"
            className="h-12 w-full rounded-xl bg-gradient-to-r from-primary to-primary/90 text-base font-semibold shadow-lg shadow-primary/25 transition-all hover:shadow-primary/40"
          >
            {loading ? (
              "Saving…"
            ) : (
              <span className="flex items-center justify-center gap-2">
                Continue
                <ArrowRight className="h-4 w-4" />
              </span>
            )}
          </Button>

          <p className="text-center text-xs text-muted-foreground">
            You can update advanced profile details later in{" "}
            <span className="font-medium text-foreground">Settings</span>.
          </p>
        </CardContent>
      </Card>

      <p className="mt-8 flex items-center justify-center gap-2 text-xs text-muted-foreground">
        <Zap className="h-3.5 w-3.5 text-primary" />
        ScrumFlow — engineering intelligence for agile teams
      </p>
    </AuthShell>
  );
}
