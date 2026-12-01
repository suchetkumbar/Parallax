import { useEffect } from "react";
import { io } from "socket.io-client";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001/api";
const SOCKET_URL = API_URL.replace(/\/api\/?$/, "");

/**
 * Keeps cached data fresh while signed in: the server pushes splits, new posts
 * and detected paradoxes, and we refetch whatever they affect.
 */
export function useLiveUpdates(token: string | null) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!token) return;

    const socket = io(SOCKET_URL, { auth: { token }, transports: ["websocket"] });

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

    return () => {
      socket.disconnect();
    };
  }, [token, queryClient]);
}
