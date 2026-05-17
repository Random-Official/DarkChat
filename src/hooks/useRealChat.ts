import { useState, useRef, useCallback, useEffect } from "react";

export type ChatState = "idle" | "matching" | "connected" | "skipped" | "disconnected";

export interface Message {
  id: string;
  text: string;
  sender: "me" | "stranger";
  timestamp: number;
}

interface UseRealChatReturn {
  chatState: ChatState;
  messages: Message[];
  strangerName: string;
  isStrangerTyping: boolean;
  onlineCount: number;
  startMatching: () => void;
  skipStranger: () => void;
  endChat: () => void;
  sendMessage: (text: string) => void;
  setTyping: () => void;
  isConnected: boolean;
}

function makeId(): string {
  return Math.random().toString(36).slice(2, 10);
}

function getWsUrl(): string {
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  const host = window.location.host;
  return `${protocol}//${host}/ws/chat`;
}

export function useRealChat(): UseRealChatReturn {
  const [chatState, setChatState] = useState<ChatState>("idle");
  const [messages, setMessages] = useState<Message[]>([]);
  const [strangerName, setStrangerName] = useState("");
  const [isStrangerTyping, setIsStrangerTyping] = useState(false);
  const [onlineCount, setOnlineCount] = useState(0);
  const [isConnected, setIsConnected] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const chatStateRef = useRef<ChatState>("idle");
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    chatStateRef.current = chatState;
  }, [chatState]);

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    try {
      const ws = new WebSocket(getWsUrl());
      wsRef.current = ws;

      ws.onopen = () => {
        setIsConnected(true);
        // Request match immediately
        ws.send(JSON.stringify({ type: "match_request" }));
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          handleServerMessage(data);
        } catch {
          // ignore invalid messages
        }
      };

      ws.onclose = () => {
        setIsConnected(false);
        setChatState("idle");
        // Auto reconnect after 2s
        reconnectTimerRef.current = setTimeout(() => {
          connect();
        }, 2000);
      };

      ws.onerror = () => {
        setIsConnected(false);
      };
    } catch {
      setIsConnected(false);
    }
  }, []);

  const handleServerMessage = useCallback((data: Record<string, unknown>) => {
    switch (data.type) {
      case "match_found": {
        setStrangerName((data.partnerName as string) || "Stranger");
        setMessages([]);
        setIsStrangerTyping(false);
        setChatState("connected");
        break;
      }
      case "waiting": {
        setChatState("matching");
        break;
      }
      case "partner_message": {
        const msg: Message = {
          id: makeId(),
          text: (data.text as string) || "",
          sender: "stranger",
          timestamp: Date.now(),
        };
        setMessages((prev) => [...prev, msg]);
        setIsStrangerTyping(false);
        break;
      }
      case "partner_typing": {
        setIsStrangerTyping(!!data.isTyping);
        break;
      }
      case "partner_left": {
        setChatState("disconnected");
        setIsStrangerTyping(false);
        break;
      }
      case "pong":
        break;
      default:
        break;
    }
  }, []);

  // Connect on mount
  useEffect(() => {
    connect();
    return () => {
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [connect]);

  // Poll online count
  useEffect(() => {
    const interval = setInterval(() => {
      // In a real app, this would be a tRPC query or WS message
      // For now, simulate with a small variation
      setOnlineCount((c) => {
        const base = 200 + Math.floor(Math.random() * 100);
        return c === 0 ? base : c + Math.floor(Math.random() * 5) - 2;
      });
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const startMatching = useCallback(() => {
    setMessages([]);
    setStrangerName("");
    setIsStrangerTyping(false);
    setChatState("matching");
    wsRef.current?.send(JSON.stringify({ type: "match_request" }));
  }, []);

  const skipStranger = useCallback(() => {
    setChatState("matching");
    setIsStrangerTyping(false);
    wsRef.current?.send(JSON.stringify({ type: "skip" }));
  }, []);

  const endChat = useCallback(() => {
    setChatState("idle");
    setMessages([]);
    setStrangerName("");
    setIsStrangerTyping(false);
    wsRef.current?.send(JSON.stringify({ type: "skip" }));
  }, []);

  const sendMessage = useCallback((text: string) => {
    if (!text.trim() || chatStateRef.current !== "connected") return;
    const msg: Message = {
      id: makeId(),
      text: text.trim(),
      sender: "me",
      timestamp: Date.now(),
    };
    setMessages((prev) => [...prev, msg]);
    wsRef.current?.send(JSON.stringify({ type: "message", text: text.trim() }));
  }, []);

  const setTyping = useCallback((isTyping: boolean) => {
    if (chatStateRef.current !== "connected") return;
    wsRef.current?.send(JSON.stringify({ type: "typing", isTyping }));
  }, []);

  // Debounced typing indicator
  const sendTyping = useCallback(() => {
    setTyping(true);
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      setTyping(false);
    }, 1500);
  }, [setTyping]);

  return {
    chatState,
    messages,
    strangerName,
    isStrangerTyping,
    onlineCount,
    startMatching,
    skipStranger,
    endChat,
    sendMessage,
    setTyping: sendTyping,
    isConnected,
  };
}
