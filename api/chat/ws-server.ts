import { WebSocketServer, type WebSocket } from "ws";
import type { Server } from "http";
import { matcher } from "./matcher";
import type { WsMessage } from "./matcher";

export function createWSServer(server: Server) {
  const wss = new WebSocketServer({ server, path: "/ws/chat" });

  wss.on("connection", (ws: WebSocket) => {
    const clientId = matcher.addClient(ws);

    ws.on("message", (raw) => {
      try {
        const data = JSON.parse(raw.toString()) as WsMessage;
        matcher.handleMessage(clientId, data);
      } catch {
        // Invalid message, ignore
      }
    });

    ws.on("close", () => {
      matcher.removeClient(clientId);
    });

    ws.on("error", () => {
      matcher.removeClient(clientId);
    });

    // Send initial connection success
    ws.send(JSON.stringify({ type: "match_request" } as WsMessage));
  });

  // Heartbeat to keep connections alive
  setInterval(() => {
    wss.clients.forEach((ws) => {
      if (ws.readyState === 1) {
        ws.send(JSON.stringify({ type: "ping" } as WsMessage));
      }
    });
  }, 30000);

  return wss;
}
