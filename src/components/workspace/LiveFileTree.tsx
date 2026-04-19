import { Folder, FolderOpen, FileCode } from "lucide-react";
import { useState } from "react";
import type { TreeNode } from "@/lib/live-workspace-data";
import { cn } from "@/lib/utils";

interface LiveFileTreeProps {
  nodes: TreeNode[];
  selectedPath: string | null;
  onSelect: (path: string) => void;
  className?: string;
}

function Row({
  node,
  depth,
  selectedPath,
  onSelect,
}: {
  node: TreeNode;
  depth: number;
  selectedPath: string | null;
  onSelect: (path: string) => void;
}) {
  const [open, setOpen] = useState(true);

  if (node.type === "folder") {
    return (
      <div>
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className={cn(
            "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm transition-colors",
            "hover:bg-muted/80",
          )}
          style={{ paddingLeft: 8 + depth * 14 }}
        >
          {open ? <FolderOpen className="h-4 w-4 shrink-0 text-amber-500" /> : <Folder className="h-4 w-4 shrink-0 text-amber-600/80" />}
          <span className="truncate font-medium">{node.name}</span>
        </button>
        {open && node.children && (
          <div>
            {node.children.map((child, i) => (
              <Row key={child.name + i} node={child} depth={depth + 1} selectedPath={selectedPath} onSelect={onSelect} />
            ))}
          </div>
        )}
      </div>
    );
  }

  const active = node.path === selectedPath;
  return (
    <button
      type="button"
      onClick={() => node.path && onSelect(node.path)}
      className={cn(
        "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm transition-colors",
        "hover:bg-muted/80",
        active && "bg-primary/15 text-primary ring-1 ring-primary/25",
      )}
      style={{ paddingLeft: 8 + depth * 14 }}
    >
      <FileCode className="h-4 w-4 shrink-0 opacity-80" />
      <span className="truncate font-mono text-xs">{node.name}</span>
    </button>
  );
}

export function LiveFileTree({ nodes, selectedPath, onSelect, className }: LiveFileTreeProps) {
  return (
    <div className={cn("space-y-0.5 text-foreground", className)}>
      {nodes.map((node, i) => (
        <Row key={node.name + i} node={node} depth={0} selectedPath={selectedPath} onSelect={onSelect} />
      ))}
    </div>
  );
}
