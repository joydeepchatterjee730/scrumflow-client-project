import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Plus, Users } from "lucide-react";
import { useProject } from "@/contexts/ProjectContext";
import { EmptyState } from "@/components/EmptyState";
import { AddMemberDialog } from "@/components/dialogs/AddMemberDialog";

const roleStyles: Record<string, string> = {
  admin: "bg-destructive/10 text-destructive border-destructive/20",
  scrum_master: "bg-primary/10 text-primary border-primary/20",
  product_owner: "bg-accent/10 text-accent border-accent/20",
  developer: "bg-info/10 text-info border-info/20",
};

export default function Team() {
  const { teamMembers, tasks, addTeamMember } = useProject();
  const [showAdd, setShowAdd] = useState(false);

  if (teamMembers.length === 0) {
    return (
      <div className="space-y-6 animate-slide-in">
        <h1 className="text-2xl font-bold">Team</h1>
        <EmptyState
          icon={Users}
          title="No team members"
          description="Add team members to assign tasks and collaborate on sprints."
          actionLabel="Add Member"
          onAction={() => setShowAdd(true)}
        />
        <AddMemberDialog open={showAdd} onOpenChange={setShowAdd} onSubmit={addTeamMember} />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-slide-in">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Team</h1>
        <button onClick={() => setShowAdd(true)} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity">
          <Plus className="w-4 h-4" /> Add Member
        </button>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {teamMembers.map((member) => {
          const memberTasks = tasks.filter((t) => t.assignee?.id === member.id);
          const completedTasks = memberTasks.filter((t) => t.status === "completed").length;
          return (
            <Card key={member.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-5 text-center">
                <Avatar className="w-14 h-14 mx-auto">
                  <AvatarFallback className="bg-secondary text-secondary-foreground text-lg font-bold">{member.avatar}</AvatarFallback>
                </Avatar>
                <h3 className="text-sm font-semibold mt-3">{member.name}</h3>
                <p className="text-xs text-muted-foreground">{member.email}</p>
                <Badge variant="outline" className={`text-[10px] capitalize mt-2 ${roleStyles[member.role]}`}>{member.role.replace("_", " ")}</Badge>
                <div className="flex justify-center gap-4 mt-3 text-xs text-muted-foreground">
                  <span>{memberTasks.length} tasks</span>
                  <span>{completedTasks} done</span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <AddMemberDialog open={showAdd} onOpenChange={setShowAdd} onSubmit={addTeamMember} />
    </div>
  );
}
