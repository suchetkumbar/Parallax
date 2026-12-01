import { useEffect } from "react";
import type { Socket } from "socket.io-client";
import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001/api";
const SOCKET_URL = API_URL.replace(/\/api\/?$/, "");

function listen(socket: Socket, queryClient: QueryClient) {
  socket.on("timeline-split", () => {
    queryClient.invalidateQueries({ queryKey: ["timelines"] });
  });

  socket.on("new-post", (post: { timelineId?: string }) => {
    queryClient.invalidateQueries({ queryKey: ["posts", post?.timelineId] });
  });

  socket.on("paradox-detected", (paradox: { description?: string }) => {
    queryClient.invalidateQueries({ queryKey: ["paradoxes"] });
    toast.warning("Paradox found", { description: paradox?.description });
  });
}

/**
 * Keeps cached data fresh while signed in: the server pushes splits, new posts
 * and detected paradoxes, and we refetch whatever they affect.
 */
export function useLiveUpdates(token: string | null) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!token) return;

    let socket: Socket | null = null;
    let cancelled = false;

    // Loaded on demand: visitors who aren't signed in never download the socket client
    import("socket.io-client").then(({ io }) => {
      if (cancelled) return;
      socket = io(SOCKET_URL, { auth: { token }, transports: ["websocket"] });
      listen(socket, queryClient);
    });

    return () => {
      cancelled = true;
      socket?.disconnect();
    };
  }, [token, queryClient]);
}
