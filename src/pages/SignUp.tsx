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
    if (skills.find(s => s.name === newSkill)) return;
    setSkills([...skills, { name: newSkill, proficiency: newProficiency }]);
    setNewSkill("");
  };

  const removeSkill = (name: string) => setSkills(skills.filter(s => s.name !== name));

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
      const ok = signUp({
        fullName, email, phone, countryCode, address, role: role as AppRole, skills,
        yearsOfExperience, githubUrl, portfolioUrl,
        availability: "open", profilePicture: "", isPublic: true,
        hourlyRate: 0, bio: "", services: [],
      }, password);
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
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-8">
      <Card className="w-full max-w-lg">
        <CardHeader className="text-center space-y-2">
          <Link to="/landing" className="flex items-center justify-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center">
              <Zap className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-bold text-lg">ScrumFlow</span>
          </Link>
          <CardTitle className="text-xl">Create your account</CardTitle>
          <CardDescription>Step {step} of 3 — {stepLabels[step - 1]}</CardDescription>
          <div className="flex gap-2 justify-center pt-2">
            {[1, 2, 3].map(s => (
              <div key={s} className={`h-1.5 w-16 rounded-full ${s <= step ? "bg-primary" : "bg-muted"}`} />
            ))}
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {step === 1 && (
              <>
                <div className="space-y-2">
                  <Label>Full Name *</Label>
                  <Input required value={fullName} onChange={e => setFullName(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Email *</Label>
                  <Input type="email" required value={email} onChange={e => setEmail(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Password *</Label>
                  <Input type="password" required minLength={6} value={password} onChange={e => setPassword(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Phone *</Label>
                  <div className="flex gap-2">
                    <Select value={countryCode} onValueChange={setCountryCode}>
                      <SelectTrigger className="w-24"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {["+1", "+44", "+91", "+49", "+33", "+81", "+86", "+61"].map(c => (
                          <SelectItem key={c} value={c}>{c}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input required value={phone} onChange={e => setPhone(e.target.value)} className="flex-1" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Residential Address *</Label>
                  <Input required value={address} onChange={e => setAddress(e.target.value)} />
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <div className="space-y-3">
                  <Label>Primary Role *</Label>
                  <div className="grid gap-2">
                    {ROLE_OPTIONS.map(opt => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setRole(opt.value)}
                        className={`flex flex-col items-start p-3 rounded-lg border text-left transition-colors ${
                          role === opt.value
                            ? "border-primary bg-primary/5"
                            : "border-border hover:border-muted-foreground/40"
                        }`}
                      >
                        <span className="text-sm font-medium">{opt.label}</span>
                        <span className="text-xs text-muted-foreground">{opt.description}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Years of Experience *</Label>
                  <Input type="number" min={0} max={50} required value={yearsOfExperience} onChange={e => setYearsOfExperience(Number(e.target.value))} />
                </div>
                <div className="space-y-2">
                  <Label>Skills *</Label>
                  <div className="flex gap-2">
                    <Select value={newSkill} onValueChange={setNewSkill}>
                      <SelectTrigger className="flex-1"><SelectValue placeholder="Select skill" /></SelectTrigger>
                      <SelectContent>
                        {SKILL_OPTIONS.filter(s => !skills.find(sk => sk.name === s)).map(s => (
                          <SelectItem key={s} value={s}>{s}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Select value={newProficiency} onValueChange={v => setNewProficiency(v as ProficiencyLevel)}>
                      <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {Object.entries(PROFICIENCY_LABELS).map(([k, v]) => (
                          <SelectItem key={k} value={k}>{v}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button type="button" variant="outline" size="icon" onClick={addSkill}><Plus className="w-4 h-4" /></Button>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {skills.map(s => (
                      <Badge key={s.name} variant="secondary" className="gap-1">
                        {s.name} · {PROFICIENCY_LABELS[s.proficiency]}
                        <button type="button" onClick={() => removeSkill(s.name)}><X className="w-3 h-3" /></button>
                      </Badge>
                    ))}
                  </div>
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <div className="space-y-2">
                  <Label>GitHub Profile URL {role === "developer" ? "*" : "(optional)"}</Label>
                  <Input value={githubUrl} onChange={e => setGithubUrl(e.target.value)}
                    placeholder="https://github.com/username"
                    required={role === "developer"} />
                </div>
                <div className="space-y-2">
                  <Label>Portfolio Website (optional)</Label>
                  <Input value={portfolioUrl} onChange={e => setPortfolioUrl(e.target.value)} placeholder="https://yoursite.com" />
                </div>
                <div className="rounded-lg border p-4 bg-muted/50 space-y-2">
                  <p className="text-sm font-medium">Account Summary</p>
                  <p className="text-sm text-muted-foreground">
                    {fullName} · {ROLE_OPTIONS.find(r => r.value === role)?.label} · {yearsOfExperience} yrs
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {skills.map(s => <Badge key={s.name} variant="outline" className="text-xs">{s.name}</Badge>)}
                  </div>
                </div>
              </>
            )}

            <div className="flex gap-3">
              {step > 1 && (
                <Button type="button" variant="outline" className="flex-1" onClick={() => setStep(step - 1)}>Back</Button>
              )}
              <Button type="submit" className="flex-1" disabled={loading || (step === 1 && !canProceedStep1) || (step === 2 && !canProceedStep2)}>
                {loading ? "Creating account..." : step < 3 ? "Continue" : "Create Account"}
              </Button>
            </div>
          </form>
          <p className="text-center text-sm text-muted-foreground mt-4">
            Already have an account?{" "}
            <Link to="/signin" className="text-primary hover:underline font-medium">Sign In</Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
