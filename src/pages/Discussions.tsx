import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { MessageSquare, Plus, Clock } from "lucide-react";
import { useProject } from "@/contexts/ProjectContext";
import { EmptyState } from "@/components/EmptyState";
import { CreateDiscussionDialog } from "@/components/dialogs/CreateDiscussionDialog";
import { useAuth } from "@/contexts/AuthContext";

export default function Discussions() {
  const { discussions, addDiscussion } = useProject();
  const { user } = useAuth();
  const [showCreate, setShowCreate] = useState(false);

  const currentUser = user ? {
    id: user.id,
    name: user.fullName,
    email: user.email,
    avatar: user.fullName.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2),
    role: user.role as any,
  } : { id: "anon", name: "Anonymous", email: "", avatar: "??", role: "developer" as const };

  if (discussions.length === 0) {
    return (
      <div className="space-y-6 animate-slide-in">
        <h1 className="text-2xl font-bold">Discussions</h1>
        <EmptyState
          icon={MessageSquare}
          title="No discussions yet"
          description="Start a conversation with your team."
          actionLabel="New Thread"
          onAction={() => setShowCreate(true)}
        />
        <CreateDiscussionDialog open={showCreate} onOpenChange={setShowCreate} onSubmit={addDiscussion} currentUser={currentUser} />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-slide-in">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Discussions</h1>
        <button onClick={() => setShowCreate(true)} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity">
          <Plus className="w-4 h-4" /> New Thread
        </button>
      </div>

      <div className="space-y-3">
        {discussions.map((d) => (
          <Card key={d.id} className="hover:shadow-sm transition-shadow">
            <CardContent className="p-4 flex items-start gap-4">
              <Avatar className="w-10 h-10 shrink-0 mt-0.5">
                <AvatarFallback className="bg-secondary text-secondary-foreground text-sm font-semibold">{d.author.avatar}</AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-semibold">{d.title}</h3>
                <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{d.content}</p>
                <div className="flex items-center gap-3 mt-2">
                  <span className="text-xs text-muted-foreground">{d.author.name}</span>
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="w-3 h-3" /> {d.createdAt}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1 text-muted-foreground shrink-0">
                <MessageSquare className="w-4 h-4" />
                <span className="text-xs font-medium">{d.replies}</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <CreateDiscussionDialog open={showCreate} onOpenChange={setShowCreate} onSubmit={addDiscussion} currentUser={currentUser} />
    </div>
  );
}
