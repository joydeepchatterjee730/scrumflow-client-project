import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Zap, Code, Users, ClipboardList, Briefcase, ShieldCheck } from "lucide-react";
import { useAuth, AppRole } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

interface RoleOption {
  role: AppRole;
  title: string;
  description: string;
  icon: React.ReactNode;
  color: string;
}

const roleOptions: RoleOption[] = [
  {
    role: "developer",
    title: "Developer",
    description: "Build and implement features, manage code repositories",
    icon: <Code className="w-6 h-6" />,
    color: "bg-blue-50 border-blue-200 hover:bg-blue-100",
  },
  {
    role: "product_owner",
    title: "Product Owner",
    description: "Define product vision, manage backlog and priorities",
    icon: <ClipboardList className="w-6 h-6" />,
    color: "bg-purple-50 border-purple-200 hover:bg-purple-100",
  },
  {
    role: "scrum_master",
    title: "Scrum Master",
    description: "Facilitate sprints, remove blockers, coach the team",
    icon: <Users className="w-6 h-6" />,
    color: "bg-green-50 border-green-200 hover:bg-green-100",
  },
  {
    role: "freelancer",
    title: "Freelancer",
    description: "Contribute specialized skills to projects",
    icon: <Briefcase className="w-6 h-6" />,
    color: "bg-amber-50 border-amber-200 hover:bg-amber-100",
  },
  {
    role: "admin",
    title: "Administrator",
    description: "Manage platform, users, and system settings",
    icon: <ShieldCheck className="w-6 h-6" />,
    color: "bg-red-50 border-red-200 hover:bg-red-100",
  },
];

export default function SelectRole() {
  const [selectedRole, setSelectedRole] = useState<AppRole | null>(null);
  const [loading, setLoading] = useState(false);
  const { user, updateProfile } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  if (!user) {
    navigate("/signin", { replace: true });
    return null;
  }

  const handleSelectRole = async () => {
    if (!selectedRole) {
      toast({
        title: "Select a role",
        description: "Please choose a role to continue",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      // Update user profile with selected role
      updateProfile({ role: selectedRole });
      
      toast({
        title: "Role selected",
        description: `Welcome, ${user.fullName}! You're set up as a ${selectedRole.replace("_", " ")}`,
      });

      // Redirect to home (RoleHome will handle role-based routing)
      setTimeout(() => navigate("/", { replace: true }), 500);
    } catch (err) {
      console.error("Failed to select role", err);
      toast({
        title: "Error",
        description: "Failed to save your role selection",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center px-4 py-12">
      <Card className="w-full max-w-2xl">
        <CardHeader className="text-center space-y-2">
          <div className="flex items-center justify-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center">
              <Zap className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-bold text-lg">ScrumFlow</span>
          </div>
          <CardTitle className="text-2xl">Welcome, {user.fullName}! 👋</CardTitle>
          <CardDescription>Select your role to get started</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            {roleOptions.map((option) => (
              <button
                key={option.role}
                onClick={() => setSelectedRole(option.role)}
                className={`p-4 rounded-lg border-2 transition-all text-left ${
                  selectedRole === option.role
                    ? "border-primary bg-primary/5"
                    : "border-slate-200 " + option.color
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="text-slate-600 mt-1">{option.icon}</div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-slate-900">{option.title}</h3>
                    <p className="text-sm text-slate-600">{option.description}</p>
                  </div>
                  {selectedRole === option.role && (
                    <div className="w-5 h-5 rounded-full bg-primary flex items-center justify-center mt-1 flex-shrink-0">
                      <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                  )}
                </div>
              </button>
            ))}
          </div>

          <Button
            onClick={handleSelectRole}
            disabled={!selectedRole || loading}
            className="w-full"
            size="lg"
          >
            {loading ? "Setting up..." : "Continue"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
