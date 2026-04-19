import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createTask, type ProjectMemberBrief } from "@/lib/api";

type Priority = "low" | "medium" | "high" | "critical";

interface CreateTaskDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: number | null;
  members: ProjectMemberBrief[];
  /** When set, new tasks are scheduled on this sprint; otherwise unscheduled (backlog). */
  defaultSprintId?: number | null;
}

export function CreateTaskDialog({
  open,
  onOpenChange,
  projectId,
  members,
  defaultSprintId,
}: CreateTaskDialogProps) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [assigneeId, setAssigneeId] = useState<string>("none");
  const [submitError, setSubmitError] = useState<string | null>(null);

  const createMutation = useMutation({
    mutationFn: async () => {
      if (projectId == null) throw new Error("No project selected");
      const t = title.trim();
      if (t.length < 3) throw new Error("Title must be at least 3 characters");
      const assignee_id =
        assigneeId !== "none" && assigneeId !== "" ? Number(assigneeId) : undefined;
      const res = await createTask({
        project_id: projectId,
        title: t,
        description: description.trim() || undefined,
        priority,
        status: "todo",
        sprint_id: defaultSprintId ?? null,
        assignee_id: Number.isFinite(assignee_id as number) ? assignee_id : undefined,
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        const detail = typeof body?.detail === "string" ? body.detail : "Could not create task";
        throw new Error(detail);
      }
      return body;
    },
    onSuccess: () => {
      if (projectId != null) {
        void queryClient.invalidateQueries({ queryKey: ["tasks", "project", projectId] });
      }
      setTitle("");
      setDescription("");
      setPriority("medium");
      setAssigneeId("none");
      setSubmitError(null);
      onOpenChange(false);
    },
    onError: (e: Error) => {
      setSubmitError(e.message);
    },
  });

  const handleSubmit = () => {
    setSubmitError(null);
    createMutation.mutate();
  };

  const canSubmit = title.trim().length >= 3 && projectId != null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create Task</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {projectId == null && (
            <p className="text-sm text-muted-foreground">Select a project in the header first.</p>
          )}
          {submitError && <p className="text-sm text-destructive">{submitError}</p>}
          <div>
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Task title (min. 3 characters)"
            />
          </div>
          <div>
            <Label htmlFor="desc">Description</Label>
            <Textarea
              id="desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the task"
              rows={3}
            />
          </div>
          <div>
            <Label>Priority</Label>
            <Select value={priority} onValueChange={(v) => setPriority(v as Priority)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="critical">Critical</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {members.length > 0 && (
            <div>
              <Label>Assignee</Label>
              <Select value={assigneeId} onValueChange={setAssigneeId}>
                <SelectTrigger>
                  <SelectValue placeholder="Unassigned" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Unassigned</SelectItem>
                  {members.map((m) => (
                    <SelectItem key={m.id} value={String(m.id)}>
                      {m.full_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!canSubmit || createMutation.isPending}>
            {createMutation.isPending ? "Creating…" : "Create"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
