import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAuth } from "../auth/AuthProvider";
import { chatApi, type Message } from "./chatApi";

type ChatRealtimeContextValue = {
  revision: number;
  unreadCount: number;
  connected: boolean;
  refresh: () => Promise<void>;
  soundEnabled: boolean;
  toggleSound: () => void;
};
const ChatRealtimeContext = createContext<ChatRealtimeContextValue | undefined>(
  undefined,
);
export const CHAT_MESSAGE_EVENT = "tripzon:chat-message";

function wsUrl() {
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${window.location.host}/ws`;
}
function tokenHeader(token: string) {
  return token.startsWith("Bearer ") ? token : `Bearer ${token}`;
}
function sendFrame(
  ws: WebSocket,
  command: string,
  headers: Record<string, string> = {},
  body = "",
) {
  const lines = [
    command,
    ...Object.entries(headers).map(([k, v]) => `${k}:${v}`),
    "",
    body,
  ];
  ws.send(lines.join("\n") + "\0");
}
function parseFrames(raw: string) {
  return raw
    .split("\0")
    .map((x) => x.trim())
    .filter(Boolean)
    .map((frame) => {
      const split = frame.indexOf("\n\n");
      const head = split >= 0 ? frame.slice(0, split) : frame;
      const body = split >= 0 ? frame.slice(split + 2) : "";
      const lines = head.split("\n");
      const command = lines.shift() || "";
      const headers: Record<string, string> = {};
      for (const line of lines) {
        const i = line.indexOf(":");
        if (i > 0) headers[line.slice(0, i)] = line.slice(i + 1);
      }
      return { command, headers, body };
    });
}

export function ChatRealtimeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { token, isAuthenticated, user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [revision, setRevision] = useState(0);
  const refreshVersion = useRef(0);
  const [connected, setConnected] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(
    () => localStorage.getItem("tripzon:notification-sound") !== "off",
  );
  const soundRef = useRef(soundEnabled);
  const audio = useRef<AudioContext | null>(null);
  const played = useRef(new Set<number>());
  const toggleSound = useCallback(() => {
    const next = !soundRef.current;
    soundRef.current = next;
    setSoundEnabled(next);
    localStorage.setItem("tripzon:notification-sound", next ? "on" : "off");
  }, []);
  const playSound = useCallback((ctx: AudioContext) => {
    if (!soundRef.current || ctx !== audio.current || ctx.state !== "running")
      return;
    try {
      const oscillator = ctx.createOscillator(),
        gain = ctx.createGain(),
        now = ctx.currentTime;
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(660, now);
      oscillator.frequency.setValueAtTime(880, now + 0.11);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.09, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.onended = () => {
        oscillator.disconnect();
        gain.disconnect();
      };
      oscillator.start(now);
      oscillator.stop(now + 0.27);
    } catch {
      /* Audio is not available on this device. */
    }
  }, []);
  useEffect(() => {
    if (!isAuthenticated) return;
    const unlock = () => {
      try {
        if (!audio.current || audio.current.state === "closed")
          audio.current = new AudioContext();
        if (audio.current.state !== "running")
          void audio.current.resume().catch(() => undefined);
      } catch {
        /* Browser may require a user gesture or block audio. */
      }
    };
    window.addEventListener("pointerup", unlock);
    window.addEventListener("touchend", unlock);
    window.addEventListener("keydown", unlock);
    window.addEventListener("click", unlock);
    return () => {
      window.removeEventListener("pointerup", unlock);
      window.removeEventListener("touchend", unlock);
      window.removeEventListener("keydown", unlock);
      window.removeEventListener("click", unlock);
      const ctx = audio.current;
      audio.current = null;
      if (ctx && ctx.state !== "closed")
        void ctx.close().catch(() => undefined);
    };
  }, [isAuthenticated, user?.personId]);
  useEffect(() => {
    played.current.clear();
  }, [user?.personId]);
  const notify = useCallback(
    (message: Message) => {
      if (message.senderId === user?.personId || played.current.has(message.id))
        return;
      played.current.add(message.id);
      if (played.current.size > 500) {
        const oldest = played.current.values().next().value;
        if (oldest !== undefined) played.current.delete(oldest);
      }
      const ctx = audio.current;
      if (!soundRef.current || !ctx || ctx.state === "closed") return;
      if (ctx.state === "running") {
        playSound(ctx);
      } else {
        const receivedAt = Date.now();
        void ctx
          .resume()
          .then(() => {
            if (Date.now() - receivedAt < 2000) playSound(ctx);
          })
          .catch(() => undefined);
      }
    },
    [user?.personId, playSound],
  );
  const refresh = useCallback(async () => {
    const request = ++refreshVersion.current;
    if (!isAuthenticated) {
      setUnreadCount(0);
      setRevision((n) => n + 1);
      return;
    }
    try {
      const result = await chatApi.unread();
      if (request === refreshVersion.current) {
        setUnreadCount(result.count);
        setRevision((n) => n + 1);
      }
    } catch {
      if (request === refreshVersion.current) setRevision((n) => n + 1);
    }
  }, [isAuthenticated, token]);
  useEffect(() => {
    void refresh();
    if (!isAuthenticated) return;
    const timer = window.setInterval(refresh, 30000);
    return () => window.clearInterval(timer);
  }, [refresh, isAuthenticated]);
  useEffect(() => {
    if (!token || !isAuthenticated) return;
    let stopped = false;
    let socket: WebSocket | undefined;
    let retry: number | undefined;
    let heartbeat: number | undefined;
    const stopHeartbeat = () => {
      if (heartbeat !== undefined) window.clearInterval(heartbeat);
      heartbeat = undefined;
    };
    const connect = () => {
      if (stopped || socket) return;
      const ws = new WebSocket(wsUrl());
      socket = ws;
      const isCurrent = () => !stopped && socket === ws;
      ws.onopen = () => {
        if (!isCurrent()) {
          ws.close(1000);
          return;
        }
        sendFrame(ws, "CONNECT", {
          Authorization: tokenHeader(token),
          "accept-version": "1.2",
          "heart-beat": "10000,10000",
        });
      };
      ws.onmessage = (event) => {
        if (!isCurrent() || ws.readyState !== WebSocket.OPEN) return;
        for (const frame of parseFrames(String(event.data))) {
          if (frame.command === "CONNECTED") {
            stopHeartbeat();
            const serverIncoming = Number(
              frame.headers["heart-beat"]?.split(",")[1] || 0,
            );
            if (serverIncoming > 0) {
              heartbeat = window.setInterval(
                () => {
                  if (isCurrent() && ws.readyState === WebSocket.OPEN)
                    ws.send("\n");
                },
                Math.max(10000, serverIncoming),
              );
            }
            sendFrame(ws, "SUBSCRIBE", {
              id: "tripzon-user-messages",
              destination: "/user/queue/messages",
              ack: "auto",
            });
            setConnected(true);
            void refresh();
          } else if (frame.command === "MESSAGE") {
            try {
              const message = JSON.parse(frame.body) as Message;
              notify(message);
              window.dispatchEvent(
                new CustomEvent<Message>(CHAT_MESSAGE_EVENT, {
                  detail: message,
                }),
              );
            } catch {
              /* Refresh from the API if the payload cannot be parsed. */
            }
            void refresh();
          }
        }
      };
      ws.onclose = () => {
        if (socket !== ws) return;
        socket = undefined;
        stopHeartbeat();
        if (stopped) return;
        setConnected(false);
        retry = window.setTimeout(connect, 3000);
      };
      ws.onerror = () => {
        if (isCurrent() && ws.readyState === WebSocket.OPEN) ws.close();
      };
    };
    // Defer opening until React's development-only effect probe has completed.
    retry = window.setTimeout(connect, 0);
    return () => {
      stopped = true;
      if (retry !== undefined) window.clearTimeout(retry);
      stopHeartbeat();
      setConnected(false);
      const ws = socket;
      socket = undefined;
      if (!ws) return;
      ws.onmessage = null;
      ws.onerror = null;
      ws.onclose = null;
      if (ws.readyState === WebSocket.CONNECTING) {
        // Let the pending handshake finish before initiating the close handshake.
        ws.onopen = () => ws.close(1000);
      } else if (ws.readyState === WebSocket.OPEN) {
        ws.onopen = null;
        ws.close(1000);
      }
    };
  }, [token, isAuthenticated, refresh, notify]);
  return (
    <ChatRealtimeContext.Provider
      value={{
        revision,
        unreadCount,
        connected,
        refresh,
        soundEnabled,
        toggleSound,
      }}
    >
      {children}
    </ChatRealtimeContext.Provider>
  );
}
export function useChatRealtime() {
  const c = useContext(ChatRealtimeContext);
  if (!c)
    throw new Error("useChatRealtime must be used within ChatRealtimeProvider");
  return c;
}
