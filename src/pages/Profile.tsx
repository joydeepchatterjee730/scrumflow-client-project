import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useAuth, type ProficiencyLevel, type UserSkill, type AvailabilityStatus } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Github, Globe, MapPin, Phone, Mail, Briefcase, Plus, X, ExternalLink } from "lucide-react";

const SKILL_OPTIONS = [
  "React", "TypeScript", "Node.js", "Python", "Java", "Go", "Rust",
  "UI/UX Design", "Testing/QA", "DevOps", "AWS", "Docker", "PostgreSQL",
  "MongoDB", "GraphQL", "REST APIs", "Agile/Scrum", "Project Management",
];

const PROFICIENCY_LABELS: Record<ProficiencyLevel, string> = {
  beginner: "Beginner", intermediate: "Intermediate", advanced: "Advanced", expert: "Expert",
};

const PROFICIENCY_COLORS: Record<ProficiencyLevel, string> = {
  beginner: "bg-muted text-muted-foreground",
  intermediate: "bg-info/15 text-info",
  advanced: "bg-warning/15 text-warning",
  expert: "bg-success/15 text-success",
};

export default function Profile() {
  const { user, updateProfile } = useAuth();
  const { toast } = useToast();

  const [fullName, setFullName] = useState(user?.fullName || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [address, setAddress] = useState(user?.address || "");
  const [githubUrl, setGithubUrl] = useState(user?.githubUrl || "");
  const [portfolioUrl, setPortfolioUrl] = useState(user?.portfolioUrl || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [hourlyRate, setHourlyRate] = useState(user?.hourlyRate || 0);
  const [availability, setAvailability] = useState<AvailabilityStatus>(user?.availability || "open");
  const [isPublic, setIsPublic] = useState(user?.isPublic ?? true);
  const [skills, setSkills] = useState<UserSkill[]>(user?.skills || []);
  const [newSkill, setNewSkill] = useState("");
  const [newProf, setNewProf] = useState<ProficiencyLevel>("intermediate");

  if (!user) return null;

  const initials = user.fullName.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);

  const addSkill = () => {
    if (!newSkill || skills.find(s => s.name === newSkill)) return;
    setSkills([...skills, { name: newSkill, proficiency: newProf }]);
    setNewSkill("");
  };

  const handleSave = () => {
    updateProfile({ fullName, phone, address, githubUrl, portfolioUrl, bio, hourlyRate, availability, isPublic, skills });
    toast({ title: "Profile updated" });
  };

  return (
    <div className="space-y-6 animate-slide-in max-w-4xl">
      <h1 className="text-2xl font-bold">Profile</h1>

      <Tabs defaultValue="view">
        <TabsList>
          <TabsTrigger value="view">Public Profile</TabsTrigger>
          <TabsTrigger value="edit">Edit Profile</TabsTrigger>
        </TabsList>

        {/* Public Profile View */}
        <TabsContent value="view" className="space-y-6 mt-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-start gap-6 flex-wrap">
                <Avatar className="w-20 h-20">
                  <AvatarFallback className="bg-primary text-primary-foreground text-2xl font-bold">{initials}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-center gap-3 flex-wrap">
                    <h2 className="text-2xl font-bold">{user.fullName}</h2>
                    <Badge variant={user.availability === "open" ? "default" : "secondary"}>
                      {user.availability === "open" ? "Open for work" : "Not available"}
                    </Badge>
                  </div>
                  <p className="text-muted-foreground capitalize">{user.role.replace("_", " ")} · {user.yearsOfExperience} years experience</p>
                  {user.bio && <p className="text-sm">{user.bio}</p>}
                  <div className="flex flex-wrap gap-4 text-sm text-muted-foreground pt-2">
                    <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5" /> {user.email}</span>
                    <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5" /> {user.countryCode} {user.phone}</span>
                    <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {user.address}</span>
                  </div>
                  <div className="flex gap-3 pt-2">
                    {user.githubUrl && (
                      <a href={user.githubUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-sm text-primary hover:underline">
                        <Github className="w-4 h-4" /> GitHub <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {user.portfolioUrl && (
                      <a href={user.portfolioUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-sm text-primary hover:underline">
                        <Globe className="w-4 h-4" /> Portfolio <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
                {user.hourlyRate > 0 && (
                  <div className="text-right">
                    <p className="text-2xl font-bold text-primary">${user.hourlyRate}</p>
                    <p className="text-xs text-muted-foreground">per hour</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base flex items-center gap-2"><Briefcase className="w-4 h-4" /> Skills & Expertise</CardTitle></CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {user.skills.map(s => (
                  <Badge key={s.name} className={PROFICIENCY_COLORS[s.proficiency]}>
                    {s.name} · {PROFICIENCY_LABELS[s.proficiency]}
                  </Badge>
                ))}
                {user.skills.length === 0 && <p className="text-sm text-muted-foreground">No skills added yet.</p>}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Edit Profile */}
        <TabsContent value="edit" className="space-y-6 mt-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Personal Details</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div><Label>Full Name</Label><Input value={fullName} onChange={e => setFullName(e.target.value)} /></div>
                <div><Label>Phone</Label><Input value={phone} onChange={e => setPhone(e.target.value)} /></div>
                <div className="md:col-span-2"><Label>Address</Label><Input value={address} onChange={e => setAddress(e.target.value)} /></div>
              </div>
              <div><Label>Bio</Label><Textarea value={bio} onChange={e => setBio(e.target.value)} placeholder="Brief professional summary..." rows={3} /></div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Professional Links</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div><Label>GitHub URL</Label><Input value={githubUrl} onChange={e => setGithubUrl(e.target.value)} placeholder="https://github.com/username" /></div>
              <div><Label>Portfolio URL</Label><Input value={portfolioUrl} onChange={e => setPortfolioUrl(e.target.value)} placeholder="https://yoursite.com" /></div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Skills</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Select value={newSkill} onValueChange={setNewSkill}>
                  <SelectTrigger className="flex-1"><SelectValue placeholder="Add skill" /></SelectTrigger>
                  <SelectContent>
                    {SKILL_OPTIONS.filter(s => !skills.find(sk => sk.name === s)).map(s => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={newProf} onValueChange={v => setNewProf(v as ProficiencyLevel)}>
                  <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(PROFICIENCY_LABELS).map(([k, v]) => (
                      <SelectItem key={k} value={k}>{v}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button type="button" variant="outline" size="icon" onClick={addSkill}><Plus className="w-4 h-4" /></Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {skills.map(s => (
                  <Badge key={s.name} variant="secondary" className="gap-1">
                    {s.name} · {PROFICIENCY_LABELS[s.proficiency]}
                    <button onClick={() => setSkills(skills.filter(sk => sk.name !== s.name))}><X className="w-3 h-3" /></button>
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Availability & Rates</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Availability Status</p>
                  <p className="text-xs text-muted-foreground">Let others know if you're open for work</p>
                </div>
                <Select value={availability} onValueChange={v => setAvailability(v as AvailabilityStatus)}>
                  <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">Open for work</SelectItem>
                    <SelectItem value="not_available">Not available</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Separator />
              <div><Label>Hourly Rate (USD)</Label><Input type="number" min={0} value={hourlyRate} onChange={e => setHourlyRate(Number(e.target.value))} /></div>
              <Separator />
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Public Profile</p>
                  <p className="text-xs text-muted-foreground">Make your profile visible in the marketplace</p>
                </div>
                <Switch checked={isPublic} onCheckedChange={setIsPublic} />
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button onClick={handleSave}>Save Profile</Button>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
