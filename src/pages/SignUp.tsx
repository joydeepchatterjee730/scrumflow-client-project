import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Zap, Plus, X } from "lucide-react";
import { useAuth, type AppRole, type ProficiencyLevel, type UserSkill } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { AuthShell, AuthBrandLink } from "@/components/auth/AuthShell";
import { cn } from "@/lib/utils";

const SKILL_OPTIONS = [
  "React", "TypeScript", "Node.js", "Python", "Java", "Go", "Rust",
  "UI/UX Design", "Testing/QA", "DevOps", "AWS", "Docker", "PostgreSQL",
  "MongoDB", "GraphQL", "REST APIs", "Agile/Scrum", "Project Management",
];

const PROFICIENCY_LABELS: Record<ProficiencyLevel, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
  expert: "Expert",
};

const ROLE_OPTIONS: { value: AppRole; label: string; description: string }[] = [
  { value: "scrum_master", label: "Scrum Master", description: "Sprint governance and team oversight" },
  { value: "product_owner", label: "Product Owner", description: "Backlog management and prioritization" },
  { value: "developer", label: "Developer", description: "Task execution and delivery" },
];

export default function SignUp() {
  const [step, setStep] = useState(1);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [countryCode, setCountryCode] = useState("+1");
  const [address, setAddress] = useState("");
  const [role, setRole] = useState<AppRole | "">("");
  const [skills, setSkills] = useState<UserSkill[]>([]);
  const [newSkill, setNewSkill] = useState("");
  const [newProficiency, setNewProficiency] = useState<ProficiencyLevel>("intermediate");
  const [yearsOfExperience, setYearsOfExperience] = useState(0);
  const [githubUrl, setGithubUrl] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [loading, setLoading] = useState(false);

  const { signUp } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const addSkill = () => {
    if (!newSkill.trim()) return;
    if (skills.find((s) => s.name === newSkill)) return;
    setSkills([...skills, { name: newSkill, proficiency: newProficiency }]);
    setNewSkill("");
  };

  const removeSkill = (name: string) => setSkills(skills.filter((s) => s.name !== name));

  const canProceedStep1 = fullName.trim() && email.trim() && password.length >= 6 && phone.trim() && address.trim();
  const canProceedStep2 = role !== "" && skills.length > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 1) {
      if (!canProceedStep1) return;
      setStep(2);
      return;
    }
    if (step === 2) {
      if (!canProceedStep2) {
        if (!role) toast({ title: "Role required", description: "Select your primary role.", variant: "destructive" });
        else if (skills.length === 0) toast({ title: "Skills required", description: "Add at least one skill.", variant: "destructive" });
        return;
      }
      setStep(3);
      return;
    }

    if (role === "developer" && !githubUrl.trim()) {
      toast({ title: "GitHub required", description: "GitHub profile URL is mandatory for developers.", variant: "destructive" });
      return;
    }

    setLoading(true);
    setTimeout(() => {
      const ok = signUp(
        {
          fullName,
          email,
          phone,
          countryCode,
          address,
          role: role as AppRole,
          skills,
          yearsOfExperience,
          githubUrl,
          portfolioUrl,
          availability: "open",
          profilePicture: "",
          isPublic: true,
          hourlyRate: 0,
          bio: "",
          services: [],
        },
        password,
      );
      setLoading(false);
      if (ok) {
        toast({ title: "Account created" });
        navigate("/");
      } else {
        toast({ title: "Sign up failed", description: "Email already registered.", variant: "destructive" });
      }
    }, 300);
  };

  const stepLabels = ["Personal Details", "Role & Skills", "Professional Links"];

  return (
    <AuthShell maxWidthClassName="max-w-lg">
      <Card
        className={cn(
          "w-full animate-slide-in rounded-2xl border border-border/60 bg-card/75 shadow-2xl shadow-primary/5 backdrop-blur-2xl",
          "dark:border-white/10 dark:bg-card/55",
        )}
      >
        <CardHeader className="space-y-4 pb-2 text-center">
          <div className="flex justify-center">
            <AuthBrandLink />
          </div>
          <div>
            <CardTitle className="text-2xl font-semibold tracking-tight">Create your account</CardTitle>
            <CardDescription className="text-base">
              Step {step} of 3 — {stepLabels[step - 1]}
            </CardDescription>
          </div>
          <div className="flex justify-center gap-2 pt-1">
            {[1, 2, 3].map((s) => (
              <div
                key={s}
                className={cn(
                  "h-1.5 rounded-full transition-all duration-500",
                  s <= step ? "w-10 bg-gradient-to-r from-primary to-accent" : "w-8 bg-muted",
                )}
              />
            ))}
          </div>
        </CardHeader>
        <CardContent className="space-y-5 pt-2">
          <form onSubmit={handleSubmit} className="space-y-4">
            {step === 1 && (
              <>
                <div className="space-y-2">
                  <Label>Full name *</Label>
                  <Input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="h-11 rounded-xl border-border/80 bg-background/50"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Email *</Label>
                  <Input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-11 rounded-xl border-border/80 bg-background/50"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Password *</Label>
                  <Input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-11 rounded-xl border-border/80 bg-background/50"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Phone *</Label>
                  <div className="flex gap-2">
                    <Select value={countryCode} onValueChange={setCountryCode}>
                      <SelectTrigger className="h-11 w-24 rounded-xl">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl">
                        {["+1", "+44", "+91", "+49", "+33", "+81", "+86", "+61"].map((c) => (
                          <SelectItem key={c} value={c}>
                            {c}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="h-11 flex-1 rounded-xl border-border/80 bg-background/50"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Residential address *</Label>
                  <Input
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="h-11 rounded-xl border-border/80 bg-background/50"
                  />
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <div className="space-y-3">
                  <Label>Primary role *</Label>
                  <div className="grid gap-2">
                    {ROLE_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setRole(opt.value)}
                        className={cn(
                          "flex flex-col items-start rounded-xl border p-4 text-left transition-all duration-200",
                          role === opt.value
                            ? "border-primary/60 bg-primary/5 shadow-[0_0_0_1px_hsl(var(--primary)/0.25)]"
                            : "border-border/60 bg-background/30 hover:border-primary/25 hover:bg-muted/40",
                        )}
                      >
                        <span className="text-sm font-semibold">{opt.label}</span>
                        <span className="text-xs text-muted-foreground">{opt.description}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Years of experience *</Label>
                  <Input
                    type="number"
                    min={0}
                    max={50}
                    required
                    value={yearsOfExperience}
                    onChange={(e) => setYearsOfExperience(Number(e.target.value))}
                    className="h-11 rounded-xl border-border/80 bg-background/50"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Skills *</Label>
                  <div className="flex flex-wrap gap-2">
                    <Select value={newSkill} onValueChange={setNewSkill}>
                      <SelectTrigger className="h-11 min-w-[140px] flex-1 rounded-xl">
                        <SelectValue placeholder="Select skill" />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl">
                        {SKILL_OPTIONS.filter((s) => !skills.find((sk) => sk.name === s)).map((s) => (
                          <SelectItem key={s} value={s}>
                            {s}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Select value={newProficiency} onValueChange={(v) => setNewProficiency(v as ProficiencyLevel)}>
                      <SelectTrigger className="h-11 w-[9.5rem] rounded-xl">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl">
                        {Object.entries(PROFICIENCY_LABELS).map(([k, v]) => (
                          <SelectItem key={k} value={k}>
                            {v}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button type="button" variant="secondary" size="icon" className="h-11 w-11 shrink-0 rounded-xl" onClick={addSkill}>
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {skills.map((s) => (
                      <Badge key={s.name} variant="secondary" className="gap-1 rounded-lg px-2.5 py-1">
                        {s.name} · {PROFICIENCY_LABELS[s.proficiency]}
                        <button type="button" onClick={() => removeSkill(s.name)} aria-label={`Remove ${s.name}`}>
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <div className="space-y-2">
                  <Label>GitHub profile URL {role === "developer" ? "*" : "(optional)"}</Label>
                  <Input
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                    placeholder="https://github.com/username"
                    required={role === "developer"}
                    className="h-11 rounded-xl border-border/80 bg-background/50"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Portfolio website (optional)</Label>
                  <Input
                    value={portfolioUrl}
                    onChange={(e) => setPortfolioUrl(e.target.value)}
                    placeholder="https://yoursite.com"
                    className="h-11 rounded-xl border-border/80 bg-background/50"
                  />
                </div>
                <div className="space-y-3 rounded-2xl border border-border/60 bg-muted/30 p-4 backdrop-blur-sm">
                  <p className="text-sm font-semibold">Summary</p>
                  <p className="text-sm text-muted-foreground">
                    {fullName} · {ROLE_OPTIONS.find((r) => r.value === role)?.label} · {yearsOfExperience} yrs
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {skills.map((s) => (
                      <Badge key={s.name} variant="outline" className="rounded-md text-xs">
                        {s.name}
                      </Badge>
                    ))}
                  </div>
                </div>
              </>
            )}

            <div className="flex gap-3 pt-1">
              {step > 1 && (
                <Button type="button" variant="outline" className="h-11 flex-1 rounded-xl" onClick={() => setStep(step - 1)}>
                  Back
                </Button>
              )}
              <Button
                type="submit"
                className="h-11 flex-1 rounded-xl bg-gradient-to-r from-primary to-primary/90 font-semibold shadow-lg shadow-primary/20"
                disabled={loading || (step === 1 && !canProceedStep1) || (step === 2 && !canProceedStep2)}
              >
                {loading ? "Creating account…" : step < 3 ? "Continue" : "Create account"}
              </Button>
            </div>
          </form>
          <p className="text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link to="/signin" className="font-semibold text-primary underline-offset-4 hover:underline">
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>

      <p className="mt-8 flex items-center justify-center gap-2 text-xs text-muted-foreground">
        <Zap className="h-3.5 w-3.5 text-primary" />
        Trusted by teams shipping with ScrumFlow
      </p>
    </AuthShell>
  );
}
