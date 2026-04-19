import { useState } from "react";
import { Link } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import { Bell, CheckCheck, Trash2, ChevronLeft, ChevronRight, Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/loading-skeleton";
import { cn } from "@/lib/utils";
import { useNotificationsPage, useNotificationMutations } from "@/hooks/use-notifications";
import type { NotificationItem } from "@/lib/api";

function typeStyles(type: string) {
  switch (type) {
    case "task_assignment":
      return "border-l-amber-500 bg-amber-500/5";
    case "sprint_update":
      return "border-l-violet-500 bg-violet-500/5";
    case "message":
      return "border-l-sky-500 bg-sky-500/5";
    default:
      return "border-l-primary bg-muted/30";
  }
}

function NotificationRow({
  n,
  onRead,
  onDelete,
  busy,
}: {
  n: NotificationItem;
  onRead: (id: number) => void;
  onDelete: (id: number) => void;
  busy: boolean;
}) {
  const when = formatDistanceToNow(new Date(n.created_at), { addSuffix: true });
  return (
    <Card
      className={cn(
        "overflow-hidden border-l-4 transition-opacity",
        typeStyles(n.type),
        !n.is_read && "ring-1 ring-primary/20",
      )}
    >
      <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="text-[10px] uppercase tracking-wide">
              {n.type.replace(/_/g, " ")}
            </Badge>
            {!n.is_read && (
              <Badge variant="default" className="text-[10px]">
                New
              </Badge>
            )}
            <span className="text-xs text-muted-foreground">{when}</span>
          </div>
          <p className="text-sm leading-relaxed text-foreground">{n.message}</p>
        </div>
        <div className="flex shrink-0 gap-2 sm:flex-col">
          {!n.is_read && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-xl"
              disabled={busy}
              onClick={() => onRead(n.id)}
            >
              Mark read
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="rounded-xl text-muted-foreground hover:text-destructive"
            disabled={busy}
            onClick={() => onDelete(n.id)}
            aria-label="Delete notification"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function NotificationsPage() {
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const unreadOnly = filter === "unread";

  const { data, isLoading, isError, error, refetch, isFetching } = useNotificationsPage(page, unreadOnly);
  const { markRead, markAllRead, remove } = useNotificationMutations();

  const busy = markRead.isPending || markAllRead.isPending || remove.isPending;

  const items = data?.items ?? [];
  const totalPages = data?.pages ?? 1;

  return (
    <div className="container mx-auto max-w-3xl px-4 py-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Bell className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>
            <p className="text-sm text-muted-foreground">In-app alerts for tasks, sprints, and team activity.</p>
          </div>
        </div>
        <Button
          type="button"
          variant="secondary"
          className="rounded-xl"
          disabled={busy || (data?.total === 0)}
          onClick={() => markAllRead.mutate()}
        >
          <CheckCheck className="mr-2 h-4 w-4" />
          Mark all read
        </Button>
      </div>

      <Tabs
        value={filter}
        onValueChange={(v) => {
          setFilter(v as "all" | "unread");
          setPage(1);
        }}
        className="mb-6"
      >
        <TabsList className="grid w-full max-w-md grid-cols-2 rounded-2xl">
          <TabsTrigger value="all" className="rounded-xl">
            All
          </TabsTrigger>
          <TabsTrigger value="unread" className="rounded-xl">
            Unread only
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {isLoading && (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-24 w-full rounded-2xl" />
        </div>
      )}

      {isError && (
        <Card className="rounded-2xl border-destructive/40 bg-destructive/5">
          <CardContent className="p-6 text-sm text-destructive">
            {error instanceof Error ? error.message : "Could not load notifications."}
            <Button type="button" variant="outline" size="sm" className="ml-4 rounded-lg" onClick={() => refetch()}>
              Retry
            </Button>
          </CardContent>
        </Card>
      )}

      {!isLoading && !isError && items.length === 0 && (
        <Card className="rounded-2xl border-dashed">
          <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-center">
            <Inbox className="h-12 w-12 text-muted-foreground/50" />
            <p className="font-medium text-muted-foreground">No notifications yet</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Assignments, sprint changes, and mentions will show up here when the backend creates them for your account.
            </p>
          </CardContent>
        </Card>
      )}

      {!isLoading && !isError && items.length > 0 && (
        <div className="space-y-3">
          {isFetching && (
            <p className="text-center text-xs text-muted-foreground">Updating…</p>
          )}
          {items.map((n) => (
            <NotificationRow
              key={n.id}
              n={n}
              busy={busy}
              onRead={(id) => markRead.mutate(id)}
              onDelete={(id) => remove.mutate(id)}
            />
          ))}
        </div>
      )}

      {data && totalPages > 1 && (
        <div className="mt-8 flex items-center justify-between">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-xl"
            disabled={page <= 1 || busy}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <ChevronLeft className="mr-1 h-4 w-4" />
            Previous
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {data.page} of {totalPages}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-xl"
            disabled={!data.has_next || busy}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
            <ChevronRight className="ml-1 h-4 w-4" />
          </Button>
        </div>
      )}

      <p className="mt-10 text-center text-xs text-muted-foreground">
        <Link to="/" className="underline-offset-4 hover:underline">
          Back to dashboard
        </Link>
      </p>
    </div>
  );
}
