import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAuth, type UserProfile, type ProficiencyLevel } from "@/contexts/AuthContext";
import { Users, Briefcase } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Search, Filter, Github, ExternalLink, Mail, MapPin, DollarSign, Plus } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";

const PROFICIENCY_LABELS: Record<ProficiencyLevel, string> = {
  beginner: "Beginner", intermediate: "Intermediate", advanced: "Advanced", expert: "Expert",
};

const PROFICIENCY_COLORS: Record<ProficiencyLevel, string> = {
  beginner: "bg-muted text-muted-foreground",
  intermediate: "bg-info/15 text-info",
  advanced: "bg-warning/15 text-warning",
  expert: "bg-success/15 text-success",
};

interface ServiceRequest {
  id: string;
  title: string;
  description: string;
  skills: string[];
  budget: string;
  postedBy: string;
  postedAt: string;
}

const SR_KEY = "scrumflow_service_requests";

function loadRequests(): ServiceRequest[] {
  try { const d = localStorage.getItem(SR_KEY); return d ? JSON.parse(d) : []; } catch { return []; }
}

function FreelancerCard({ user }: { user: UserProfile }) {
  const initials = user.fullName.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
  return (
    <Card className="hover:border-primary/40 transition-colors">
      <CardContent className="pt-6 space-y-4">
        <div className="flex items-start gap-4">
          <Avatar className="w-12 h-12">
            <AvatarFallback className="bg-primary text-primary-foreground font-bold">{initials}</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-semibold">{user.fullName}</h3>
              <Badge variant={user.availability === "open" ? "default" : "secondary"} className="text-xs">
                {user.availability === "open" ? "Available" : "Unavailable"}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground capitalize">{user.role.replace("_", " ")} · {user.yearsOfExperience} yrs</p>
          </div>
          {user.hourlyRate > 0 && (
            <div className="text-right shrink-0">
              <span className="text-lg font-bold text-primary">${user.hourlyRate}</span>
              <span className="text-xs text-muted-foreground">/hr</span>
            </div>
          )}
        </div>
        {user.bio && <p className="text-sm text-muted-foreground line-clamp-2">{user.bio}</p>}
        <div className="flex flex-wrap gap-1.5">
          {user.skills.slice(0, 6).map(s => (
            <Badge key={s.name} variant="outline" className={`text-xs ${PROFICIENCY_COLORS[s.proficiency]}`}>
              {s.name}
            </Badge>
          ))}
          {user.skills.length > 6 && <Badge variant="outline" className="text-xs">+{user.skills.length - 6}</Badge>}
        </div>
        <div className="flex items-center gap-4 text-xs text-muted-foreground pt-1">
          <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {user.address || "Remote"}</span>
          {user.githubUrl && (
            <a href={user.githubUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-primary hover:underline">
              <Github className="w-3 h-3" /> GitHub <ExternalLink className="w-2.5 h-2.5" />
            </a>
          )}
        </div>
        <div className="flex gap-2 pt-1">
          <Button size="sm" variant="outline" className="flex-1">
            <Mail className="w-3.5 h-3.5 mr-1" /> Contact
          </Button>
          <Button size="sm" className="flex-1">View Profile</Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Marketplace() {
  const { allUsers, user } = useAuth();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [skillFilter, setSkillFilter] = useState("all");
  const [availFilter, setAvailFilter] = useState("all");
  const [requests, setRequests] = useState<ServiceRequest[]>(loadRequests);
  const [newReqTitle, setNewReqTitle] = useState("");
  const [newReqDesc, setNewReqDesc] = useState("");
  const [newReqSkills, setNewReqSkills] = useState("");
  const [newReqBudget, setNewReqBudget] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);

  const freelancers = allUsers.filter(u => u.isPublic && u.id !== user?.id);

  const filtered = freelancers.filter(u => {
    const matchSearch = !search || u.fullName.toLowerCase().includes(search.toLowerCase()) || u.skills.some(s => s.name.toLowerCase().includes(search.toLowerCase()));
    const matchSkill = skillFilter === "all" || u.skills.some(s => s.name === skillFilter);
    const matchAvail = availFilter === "all" || u.availability === availFilter;
    return matchSearch && matchSkill && matchAvail;
  });

  const allSkills = [...new Set(freelancers.flatMap(u => u.skills.map(s => s.name)))].sort();

  const postRequest = () => {
    if (!newReqTitle.trim() || !newReqDesc.trim()) return;
    const req: ServiceRequest = {
      id: `sr_${Date.now()}`, title: newReqTitle, description: newReqDesc,
      skills: newReqSkills.split(",").map(s => s.trim()).filter(Boolean),
      budget: newReqBudget, postedBy: user?.fullName || "Anonymous",
      postedAt: new Date().toISOString().split("T")[0],
    };
    const updated = [req, ...requests];
    setRequests(updated);
    localStorage.setItem(SR_KEY, JSON.stringify(updated));
    setNewReqTitle(""); setNewReqDesc(""); setNewReqSkills(""); setNewReqBudget("");
    setDialogOpen(false);
    toast({ title: "Request posted" });
  };

  return (
    <div className="space-y-6 animate-slide-in">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-2xl font-bold">Freelance Marketplace</h1>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="w-4 h-4 mr-2" /> Post Service Request</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Post a Service Request</DialogTitle></DialogHeader>
            <div className="space-y-4 mt-2">
              <div><Label>Title</Label><Input value={newReqTitle} onChange={e => setNewReqTitle(e.target.value)} placeholder="e.g. Need React developer for 2-week sprint" /></div>
              <div><Label>Description</Label><Textarea value={newReqDesc} onChange={e => setNewReqDesc(e.target.value)} placeholder="Describe the work needed..." rows={3} /></div>
              <div><Label>Required Skills (comma-separated)</Label><Input value={newReqSkills} onChange={e => setNewReqSkills(e.target.value)} placeholder="React, TypeScript, Node.js" /></div>
              <div><Label>Budget</Label><Input value={newReqBudget} onChange={e => setNewReqBudget(e.target.value)} placeholder="e.g. $500 - $1000" /></div>
              <Button onClick={postRequest} className="w-full">Post Request</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="browse">
        <TabsList>
          <TabsTrigger value="browse">Browse Freelancers</TabsTrigger>
          <TabsTrigger value="requests">Service Requests ({requests.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="browse" className="space-y-4 mt-4">
          <div className="flex gap-3 flex-wrap">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input className="pl-9" placeholder="Search by name or skill..." value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <Select value={skillFilter} onValueChange={setSkillFilter}>
              <SelectTrigger className="w-40"><Filter className="w-3.5 h-3.5 mr-2" /><SelectValue placeholder="Skill" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Skills</SelectItem>
                {allSkills.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={availFilter} onValueChange={setAvailFilter}>
              <SelectTrigger className="w-40"><SelectValue placeholder="Availability" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="open">Available</SelectItem>
                <SelectItem value="not_available">Unavailable</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {filtered.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filtered.map(u => <FreelancerCard key={u.id} user={u} />)}
            </div>
          ) : (
            <EmptyState icon={Users} title="No freelancers found" description="Adjust your filters or invite team members to join the marketplace." />
          )}
        </TabsContent>

        <TabsContent value="requests" className="space-y-4 mt-4">
          {requests.length > 0 ? requests.map(r => (
            <Card key={r.id}>
              <CardContent className="pt-6 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold">{r.title}</h3>
                    <p className="text-sm text-muted-foreground">{r.description}</p>
                  </div>
                  {r.budget && (
                    <Badge variant="outline" className="shrink-0"><DollarSign className="w-3 h-3 mr-1" />{r.budget}</Badge>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {r.skills.map(s => <Badge key={s} variant="secondary" className="text-xs">{s}</Badge>)}
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Posted by {r.postedBy} · {r.postedAt}</span>
                  <Button size="sm" variant="outline">Apply</Button>
                </div>
              </CardContent>
            </Card>
          )) : (
            <EmptyState icon={Briefcase} title="No service requests" description="Post a service request to find skilled professionals." />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
