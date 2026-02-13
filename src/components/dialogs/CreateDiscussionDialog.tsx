import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { type User } from "@/data/mock-data";

interface CreateDiscussionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: { title: string; content: string; author: User; projectId: string }) => void;
  currentUser: User;
}

export function CreateDiscussionDialog({ open, onOpenChange, onSubmit, currentUser }: CreateDiscussionDialogProps) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

  const handleSubmit = () => {
    if (!title.trim() || !content.trim()) return;
    onSubmit({ title: title.trim(), content: content.trim(), author: currentUser, projectId: "p1" });
    setTitle("");
    setContent("");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New Discussion</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label htmlFor="thread-title">Title</Label>
            <Input id="thread-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Discussion topic" />
          </div>
          <div>
            <Label htmlFor="thread-content">Content</Label>
            <Textarea id="thread-content" value={content} onChange={(e) => setContent(e.target.value)} placeholder="Share your thoughts..." rows={4} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={!title.trim() || !content.trim()}>Post</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
