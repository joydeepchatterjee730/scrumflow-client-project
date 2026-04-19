import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { AuthShell, AuthBrandLink } from "@/components/auth/AuthShell";
import { useAuth } from "@/contexts/AuthContext";
import { jwtDecode } from "jwt-decode";
import { useToast } from "@/hooks/use-toast";
import { GoogleLogin } from "@react-oauth/google";
import { cn } from "@/lib/utils";

const REMEMBER_EMAIL_KEY = "scrumflow_remember_email";

export default function SignIn() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const { signIn, signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    try {
      const saved = localStorage.getItem(REMEMBER_EMAIL_KEY);
      if (saved) {
        setEmail(saved);
        setRememberMe(true);
      }
    } catch {
      /* ignore */
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      const ok = signIn(email, password);
      setLoading(false);
      if (ok) {
        try {
          if (rememberMe) localStorage.setItem(REMEMBER_EMAIL_KEY, email);
          else localStorage.removeItem(REMEMBER_EMAIL_KEY);
        } catch {
          /* ignore */
        }
        navigate("/");
      } else {
        toast({ title: "Sign in failed", description: "Invalid email or password.", variant: "destructive" });
      }
    }, 300);
  };

  return (
    <AuthShell maxWidthClassName="max-w-[440px]">
      <Card
        className={cn(
          "w-full animate-slide-in rounded-2xl border border-border/60 bg-card/75 shadow-2xl shadow-primary/5 backdrop-blur-2xl",
          "dark:border-white/10 dark:bg-card/55",
        )}
      >
        <CardHeader className="space-y-1 pb-2 text-center">
          <div className="mb-4">
            <AuthBrandLink />
          </div>
          <CardTitle className="text-2xl font-semibold tracking-tight">Welcome back</CardTitle>
          <CardDescription className="text-base">Sign in to continue to your workspace</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6 pt-2">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm font-medium">
                Email
              </Label>
              <Input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="h-11 rounded-xl border-border/80 bg-background/50 transition-colors focus-visible:ring-primary/30"
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="password" className="text-sm font-medium">
                  Password
                </Label>
              </div>
              <Input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="h-11 rounded-xl border-border/80 bg-background/50 transition-colors focus-visible:ring-primary/30"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Checkbox
                  id="remember"
                  checked={rememberMe}
                  onCheckedChange={(v) => setRememberMe(v === true)}
                  className="rounded-md"
                />
                <Label htmlFor="remember" className="cursor-pointer text-sm font-normal text-muted-foreground">
                  Remember me
                </Label>
              </div>
              <button
                type="button"
                onClick={() => setForgotOpen(true)}
                className="text-sm font-medium text-primary underline-offset-4 transition-colors hover:underline"
              >
                Forgot password?
              </button>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="h-11 w-full rounded-xl bg-gradient-to-r from-primary to-primary/90 text-base font-semibold shadow-lg shadow-primary/25 transition-all hover:shadow-primary/35"
            >
              {loading ? "Signing in…" : "Sign in"}
            </Button>
          </form>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border/60" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-card/90 px-3 text-muted-foreground backdrop-blur-sm">Or continue with</span>
            </div>
          </div>

          <div className="flex justify-center [&>div]:w-full [&_iframe]:rounded-xl [&_iframe]:shadow-md">
            <GoogleLogin
              onSuccess={(credentialResponse) => {
                try {
                  const decoded: { name?: string; email?: string; picture?: string } = jwtDecode(
                    credentialResponse.credential!,
                  );

                  const res = signInWithGoogle({
                    fullName: decoded.name ?? "User",
                    email: decoded.email ?? "",
                    profilePicture: decoded.picture,
                    role: "developer",
                    google: true,
                  });

                  if (res.created) navigate("/select-role");
                  else navigate("/");
                } catch (err) {
                  console.error("Failed to handle Google login", err);
                  toast({
                    title: "Google sign-in failed",
                    description: "Could not complete sign-in. Try again.",
                    variant: "destructive",
                  });
                }
              }}
              onError={() => {
                toast({ title: "Google sign-in cancelled", variant: "destructive" });
              }}
            />
          </div>

          <p className="text-center text-sm text-muted-foreground">
            Don&apos;t have an account?{" "}
            <Link to="/signup" className="font-semibold text-primary underline-offset-4 hover:underline">
              Create one
            </Link>
          </p>
        </CardContent>
      </Card>

      <AlertDialog open={forgotOpen} onOpenChange={setForgotOpen}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Reset password</AlertDialogTitle>
            <AlertDialogDescription className="text-left leading-relaxed">
              Self-service password reset isn&apos;t enabled in this build. Contact your workspace administrator or use
              Google sign-in if your organization allows it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction className="rounded-xl" onClick={() => setForgotOpen(false)}>
              Got it
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AuthShell>
  );
}
