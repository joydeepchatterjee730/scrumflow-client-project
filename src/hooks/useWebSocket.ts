import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

interface WebSocketMessage {
  type: string;
  data: any;
  timestamp: string;
}

export function useWebSocket(projectId?: string | number) {
  const [isConnected, setIsConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState<WebSocketMessage | null>(null);
  const ws = useRef<WebSocket | null>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!projectId) return;

    // Use ws:// for http, wss:// for https
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const baseUrl = import.meta.env.VITE_API_URL?.replace('http://', '').replace('https://', '').replace('/api', '') || 'localhost:8000';
    
    const token = localStorage.getItem("access_token") || "";
    const wsUrl = `${protocol}//${baseUrl}/ws/projects/${projectId}?token=${encodeURIComponent(token)}`;
    console.log("Connecting to WebSocket:", wsUrl.replace(token, "[token]"));

    // Normally you'd pass auth token. Since we can't easily pass it via headers in native WebSocket API, 
    // it can be verified initially or via connection params, but the backend accepts it openly for the room right now.
    ws.current = new WebSocket(wsUrl);

    ws.current.onopen = () => {
      setIsConnected(true);
      console.log('WebSocket Connected for project:', projectId);
    };

    ws.current.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        console.log("WebSocket message received:", message);

        if (message.event === 'task_updated') {
          // Invalidate tasks query to trigger a refetch
          queryClient.invalidateQueries({ queryKey: ['tasks', projectId] });
          toast("Task Updated", { description: message.data.title });
        }
        
        if (message.event === 'discussion_created') {
          // Invalidate discussions
          queryClient.invalidateQueries({ queryKey: ['discussions', projectId] });
          toast("New Discussion", { description: message.data.title });
        }

      } catch (e) {
        console.error("Error parsing WS message:", e);
      }
    };

    ws.current.onclose = () => {
      setIsConnected(false);
      console.log('WebSocket Disconnected');
    };

    return () => {
      if (ws.current) {
        ws.current.close();
      }
    };
  }, [projectId, queryClient]);

  return { isConnected };
}
