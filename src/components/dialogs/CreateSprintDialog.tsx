import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface CreateSprintDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: { name: string; goal: string; startDate: string; endDate: string; projectId: string; status: "planning" }) => void;
}

export function CreateSprintDialog({ open, onOpenChange, onSubmit }: CreateSprintDialogProps) {
  const [name, setName] = useState("");
  const [goal, setGoal] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const handleSubmit = () => {
    if (!name.trim() || !startDate || !endDate) return;
    onSubmit({ name: name.trim(), goal: goal.trim(), startDate, endDate, projectId: "p1", status: "planning" });
    setName("");
    setGoal("");
    setStartDate("");
    setEndDate("");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create Sprint</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label htmlFor="sprint-name">Sprint Name</Label>
            <Input id="sprint-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Sprint 1" />
          </div>
          <div>
            <Label htmlFor="sprint-goal">Goal</Label>
            <Input id="sprint-goal" value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="Sprint goal" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="start">Start Date</Label>
              <Input id="start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="end">End Date</Label>
              <Input id="end" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={!name.trim() || !startDate || !endDate}>Create</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
